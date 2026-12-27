"""Приём и хранение файлов. Имя на диске всегда случайное, исходное имя хранится в базе."""

import hashlib
import re
import secrets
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


async def save_build(request: Request, package: str) -> tuple[str, int, str]:
    """Пишет тело запроса на диск по частям, чтобы большой файл не занимал память."""
    stored = secrets.token_hex(16)
    target = config.BUILDS_DIR / stored
    digest, size, head = hashlib.sha256(), 0, b""
    try:
        with target.open("xb") as out:
            async for chunk in request.stream():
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


async def save_image(request: Request) -> str:
    data = bytearray()
    async for chunk in request.stream():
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
