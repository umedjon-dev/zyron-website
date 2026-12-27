"""Первое наполнение сайта: python -m app.seed. Если на сайте уже что-то есть, ничего не меняет."""

import hashlib
import json
import secrets
import shutil
from datetime import datetime

from sqlalchemy import select

from . import config
from .db import SessionLocal, init_db
from .files import check_filename
from .models import Build, Post, Release

SEED = config.BASE_DIR / "seed"


def main() -> None:
    init_db()
    content = json.loads((SEED / "content.json").read_text(encoding="utf-8"))
    with SessionLocal() as db:
        if db.scalar(select(Release.id).limit(1)) or db.scalar(select(Post.id).limit(1)):
            print("На сайте уже есть данные, наполнение пропущено")
            return
        info = content["release"]
        release = Release(
            version=info["version"], channel=info["channel"], summary=info["summary"],
            notes=(SEED / info["notes"]).read_text(encoding="utf-8"),
            published=True, published_at=datetime.fromisoformat(info["date"]),
        )
        for item in info["builds"]:
            source = SEED / "files" / item["file"]
            stored = secrets.token_hex(16)
            shutil.copyfile(source, config.BUILDS_DIR / stored)
            release.builds.append(Build(
                os=item["os"], arch=item["arch"], package=check_filename(item["os"], source.name),
                filename=source.name, stored_name=stored, size=source.stat().st_size,
                sha256=hashlib.sha256(source.read_bytes()).hexdigest(), downloads=0,
            ))
        db.add(release)
        for item in content["posts"]:
            post = Post(
                slug=item["slug"], title=item["title"], summary=item["summary"], category=item["category"],
                body=(SEED / "posts" / f"{item['slug']}.md").read_text(encoding="utf-8"),
                published=True, published_at=datetime.fromisoformat(item["date"]),
            )
            if item["category"] == "release":
                post.release = release
            db.add(post)
        db.commit()
    print("Готово: добавлена версия", info["version"], "и новости:", len(content["posts"]))


if __name__ == "__main__":
    main()
