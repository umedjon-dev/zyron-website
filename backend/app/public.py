from fastapi import APIRouter, Depends, HTTPException, Query, Request
from fastapi.responses import FileResponse
from sqlalchemy import func, select, update
from sqlalchemy.orm import Session, selectinload

from . import config, files
from .db import get_db, utcnow
from .models import Build, Post, Release
from .schemas import Category, PostOut, PostPage, ReleaseOut, SearchHit
from .versions import latest, parse_version

router = APIRouter(prefix="/api")


def visible_posts():
    """Запись с датой в будущем считается запланированной и на сайте не видна."""
    return select(Post).where(Post.published, Post.published_at <= utcnow())


def visible_releases(db: Session) -> list[Release]:
    query = select(Release).where(Release.published).options(selectinload(Release.builds))
    return sorted(db.scalars(query), key=lambda r: parse_version(r.version), reverse=True)


@router.get("/health")
def health():
    return {"ok": True}


@router.get("/posts", response_model=PostPage)
def list_posts(
    category: Category | None = None,
    page: int = Query(1, ge=1, le=10_000),
    per_page: int = Query(12, ge=1, le=100),
    db: Session = Depends(get_db),
):
    query = visible_posts()
    if category:
        query = query.where(Post.category == category)
    total = db.scalar(select(func.count()).select_from(query.subquery()))
    query = query.order_by(Post.pinned.desc(), Post.published_at.desc(), Post.id.desc())
    return {"items": db.scalars(query.offset((page - 1) * per_page).limit(per_page)).all(), "total": total}


@router.get("/posts/{slug}", response_model=PostOut)
def get_post(slug: str, db: Session = Depends(get_db)):
    post = db.scalar(visible_posts().where(Post.slug == slug))
    if post is None:
        raise HTTPException(404, "Новость не найдена")
    out = PostOut.model_validate(post)
    if post.release and post.release.published:
        out.release_version = post.release.version
    return out


@router.get("/releases", response_model=list[ReleaseOut])
def list_releases(db: Session = Depends(get_db)):
    return visible_releases(db)


@router.get("/releases/latest", response_model=ReleaseOut | None)
def latest_release(db: Session = Depends(get_db)):
    return latest(visible_releases(db))


@router.get("/releases/{version}", response_model=ReleaseOut)
def get_release(version: str, db: Session = Depends(get_db)):
    release = db.scalar(select(Release).where(Release.version == version, Release.published))
    if release is None:
        raise HTTPException(404, "Версия не найдена")
    return release


@router.get("/downloads/{build_id}")
def download(build_id: int, request: Request, db: Session = Depends(get_db)):
    build = db.get(Build, build_id)
    path = config.BUILDS_DIR / build.stored_name if build else None
    if build is None or not build.release.published or not path.is_file():
        raise HTTPException(404, "Файл не найден")
    # Докачка приходит с заголовком Range и не должна считаться новой загрузкой.
    if "range" not in request.headers:
        db.execute(update(Build).where(Build.id == build_id).values(downloads=Build.downloads + 1))
        db.commit()
    return FileResponse(path, filename=build.filename, media_type="application/octet-stream")


@router.get("/media/{name}")
def media(name: str):
    path = files.media_path(name)
    if path is None:
        raise HTTPException(404, "Картинка не найдена")
    return FileResponse(path, headers={"Cache-Control": "public, max-age=31536000, immutable"})


@router.get("/search", response_model=list[SearchHit])
def search(q: str = Query(min_length=2, max_length=100), db: Session = Depends(get_db)):
    # LIKE в SQLite не умеет сравнивать кириллицу без учёта регистра, поэтому ищем в Python.
    words = q.casefold().split()

    def matches(*parts: str) -> bool:
        text = " ".join(parts).casefold()
        return all(word in text for word in words)

    hits = [
        SearchHit(kind="release", title=f"Zyron {r.version}", summary=r.summary, href=f"/download/{r.version}")
        for r in visible_releases(db) if matches("zyron", r.version, r.summary, r.notes)
    ]
    posts = db.scalars(visible_posts().order_by(Post.published_at.desc()))
    hits += [
        SearchHit(kind="post", title=p.title, summary=p.summary, href=f"/news/{p.slug}")
        for p in posts if matches(p.title, p.summary, p.body)
    ]
    return hits[:30]
