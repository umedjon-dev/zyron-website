"""Приём и хранение файлов. Имя на диске всегда случайное, исходное имя хранится в базе."""

import hashlib
import re
import secrets
import time
from collections.abc import AsyncIterator
from pathlib import Path

from fastapi import HTTPException, Request
from starlette.concurrency import run_in_threadpool

from . import config

PACKAGES = {
    "windows": ("zip", "exe", "msi"),
    "macos": ("tar.gz", "zip", "dmg", "pkg"),
    "linux": ("tar.gz", "deb", "rpm", "appimage"),
}

# Первые байты файла. Для dmg надёжной подписи в начале нет.
MAGIC = {
    "zip": b"PK\x03\x04",
    "exe": b"MZ",
    "msi": b"\xd0\xcf\x11\xe0",
    "tar.gz": b"\x1f\x8b",
    "pkg": b"xar!",
    "deb": b"!<arch>",
    "rpm": b"\xed\xab\xee\xdb",
    "appimage": b"\x7fELF",
}

OS_NAMES = {"windows": "Windows", "macos": "macOS", "linux": "Linux"}


def check_filename(os: str, filename: str) -> str:
    """Возвращает вид пакета, если расширение подходит выбранной ОС."""
    if not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9._+-]{0,199}", filename):
        raise HTTPException(422, "В имени файла допустимы латинские буквы, цифры и знаки . _ + -")
    for package in PACKAGES[os]:
        if filename.lower().endswith("." + package):
            return package
    allowed = ", ".join("." + p for p in PACKAGES[os])
    raise HTTPException(422, f"Для {OS_NAMES[os]} подходят файлы: {allowed}")


def new_upload() -> str:
    """Начинает загрузку по частям и убирает загрузки, брошенные больше суток назад."""
    for path in config.UPLOADS_DIR.iterdir():
        if time.time() - path.stat().st_mtime > 86400:
            path.unlink(missing_ok=True)
    name = secrets.token_hex(16)
    (config.UPLOADS_DIR / name).touch()
    return name


def _upload_path(name: str) -> Path:
    path = config.UPLOADS_DIR / name
    if not re.fullmatch(r"[0-9a-f]{32}", name) or not path.is_file():
        raise HTTPException(404, "Загрузка не найдена. Выберите файл ещё раз.")
    return path


async def add_part(request: Request, name: str, offset: int) -> int:
    """Дописывает часть файла. Повтор уже принятой части безопасен: связь могла оборваться после записи."""
    part = bytearray()
    async for chunk in request.stream():
        part += chunk
        if len(part) > config.MAX_PART_BYTES:
            raise HTTPException(413, "Слишком большая часть файла")
    # Дальше нет await, поэтому две части не запишутся одновременно.
    path = _upload_path(name)
    size, end = path.stat().st_size, offset + len(part)
    if part and end <= size:
        return size
    if not part or offset != size:
        raise HTTPException(409, "Части файла пришли не по порядку. Загрузите файл ещё раз.")
    if end > config.MAX_BUILD_BYTES:
        path.unlink()
        raise HTTPException(413, f"Файл больше {config.MAX_BUILD_BYTES // 1024 // 1024} МБ")
    with path.open("ab") as out:
        out.write(part)
    return end


async def body(request: Request, upload: str | None) -> AsyncIterator[bytes]:
    """Содержимое файла: тело запроса или то, что раньше загрузили частями."""
    if upload is None:
        async for chunk in request.stream():
            yield chunk
        return
    path = _upload_path(upload)
    try:
        with path.open("rb") as source:
            while chunk := await run_in_threadpool(source.read, 1024 * 1024):
                yield chunk
    finally:
        path.unlink(missing_ok=True)


async def save_build(content: AsyncIterator[bytes], package: str) -> tuple[str, int, str]:
    """Пишет файл на диск по частям, чтобы большая сборка не занимала память."""
    stored = secrets.token_hex(16)
    target = config.BUILDS_DIR / stored
    digest, size, head = hashlib.sha256(), 0, b""
    try:
        with target.open("xb") as out:
            async for chunk in content:
                size += len(chunk)
                if size > config.MAX_BUILD_BYTES:
                    raise HTTPException(413, f"Файл больше {config.MAX_BUILD_BYTES // 1024 // 1024} МБ")
                if len(head) < 8:
                    head = (head + chunk)[:8]
                digest.update(chunk)
                await run_in_threadpool(out.write, chunk)
        if size == 0:
            raise HTTPException(422, "Файл пустой")
        if package in MAGIC and not head.startswith(MAGIC[package]):
            raise HTTPException(422, f"Содержимое файла не похоже на .{package}")
    except BaseException:
        target.unlink(missing_ok=True)
        raise
    return stored, size, digest.hexdigest()


def delete_build_file(stored: str) -> None:
    (config.BUILDS_DIR / stored).unlink(missing_ok=True)


def _image_type(data: bytes) -> str | None:
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return "png"
    if data.startswith(b"\xff\xd8\xff"):
        return "jpg"
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "webp"
    if data[:6] in (b"GIF87a", b"GIF89a"):
        return "gif"
    return None


async def save_image(content: AsyncIterator[bytes]) -> str:
    data = bytearray()
    async for chunk in content:
        data += chunk
        if len(data) > config.MAX_IMAGE_BYTES:
            raise HTTPException(413, "Картинка больше 8 МБ")
    kind = _image_type(bytes(data[:16]))
    if kind is None:
        raise HTTPException(422, "Подходят картинки PNG, JPEG, WebP и GIF")
    name = f"{secrets.token_hex(16)}.{kind}"
    (config.MEDIA_DIR / name).write_bytes(data)
    return name


def media_path(name: str) -> Path | None:
    if not re.fullmatch(r"[0-9a-f]{32}\.(png|jpg|webp|gif)", name):
        return None
    path = config.MEDIA_DIR / name
    return path if path.is_file() else None
