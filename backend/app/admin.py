from fastapi import APIRouter, Cookie, Depends, HTTPException, Query, Request, Response
from sqlalchemy import delete, func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, selectinload

from . import files, security
from .db import get_db, utcnow
from .models import AuthSession, Build, Post, Release, User
from .schemas import (
    AdminBuildOut, AdminPostOut, AdminReleaseOut, Arch, LoginIn, Os, PasswordIn,
    PostIn, PublishIn, ReleaseIn, Stats, UserIn, UserOut,
)
from .slugs import free_slug, slugify
from .versions import parse_version

auth = APIRouter(prefix="/api/admin", dependencies=[Depends(security.require_header)])
router = APIRouter(
    prefix="/api/admin",
    dependencies=[Depends(security.require_header), Depends(security.current_user)],
)


def _get(db: Session, model, key: int, message: str):
    item = db.get(model, key)
    if item is None:
        raise HTTPException(404, message)
    return item


def _commit(db: Session, conflict: str) -> None:
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, conflict) from None


# Вход и администраторы


@auth.post("/login", response_model=UserOut)
def login(data: LoginIn, response: Response, db: Session = Depends(get_db)):
    security.login_guard.check(data.username)
    user = security.check_credentials(db, data.username, data.password)
    if user is None:
        security.login_guard.fail(data.username)
        raise HTTPException(401, "Неверный логин или пароль")
    security.login_guard.reset(data.username)
    security.start_session(db, user, response)
    return user


@auth.post("/logout", status_code=204)
def logout(response: Response, zyron_admin: str | None = Cookie(None), db: Session = Depends(get_db)):
    security.end_session(db, zyron_admin, response)


@router.get("/me", response_model=UserOut)
def me(user: User = Depends(security.current_user)):
    return user


@router.post("/password", status_code=204)
def change_password(
    data: PasswordIn, response: Response,
    user: User = Depends(security.current_user), db: Session = Depends(get_db),
):
    if not security.verify_password(data.current, user.password_hash):
        raise HTTPException(422, "Текущий пароль указан неверно")
    user.password_hash = security.hash_password(data.new)
    # Смена пароля завершает все сеансы, а текущему выдаёт новый.
    db.execute(delete(AuthSession).where(AuthSession.user_id == user.id))
    security.start_session(db, user, response)


@router.get("/users", response_model=list[UserOut])
def list_users(db: Session = Depends(get_db)):
    return db.scalars(select(User).order_by(User.id)).all()


@router.post("/users", response_model=UserOut, status_code=201, dependencies=[Depends(security.super_user)])
def create_user(data: UserIn, db: Session = Depends(get_db)):
    user = User(username=data.username, password_hash=security.hash_password(data.password))
    db.add(user)
    _commit(db, "Такой логин уже занят")
    return user


@router.delete("/users/{user_id}", status_code=204, dependencies=[Depends(security.super_user)])
def delete_user(user_id: int, db: Session = Depends(get_db)):
    user = _get(db, User, user_id, "Администратор не найден")
    if user.is_super:
        raise HTTPException(409, "Главного администратора удалить нельзя")
    db.delete(user)
    db.commit()


@router.get("/stats", response_model=Stats)
def stats(db: Session = Depends(get_db)):
    def count(model, *where):
        return db.scalar(select(func.count()).select_from(model).where(*where))

    downloads = {"windows": 0, "macos": 0, "linux": 0}
    downloads.update(db.execute(select(Build.os, func.sum(Build.downloads)).group_by(Build.os)).all())
    now = utcnow()
    return Stats(
        posts_published=count(Post, Post.published, Post.published_at <= now),
        posts_scheduled=count(Post, Post.published, Post.published_at > now),
        posts_draft=count(Post, ~Post.published),
        releases_published=count(Release, Release.published),
        releases_draft=count(Release, ~Release.published),
        downloads=downloads,
    )


# Новости


@router.get("/posts", response_model=list[AdminPostOut])
def list_posts(db: Session = Depends(get_db)):
    return db.scalars(select(Post).order_by(func.coalesce(Post.published_at, Post.updated_at).desc())).all()


@router.get("/posts/{post_id}", response_model=AdminPostOut)
def get_post(post_id: int, db: Session = Depends(get_db)):
    return _get(db, Post, post_id, "Новость не найдена")


def _fill_post(db: Session, post: Post, data: PostIn) -> None:
    if data.published and not data.body.strip():
        raise HTTPException(422, "Нельзя опубликовать новость без текста")
    if data.release_id is not None:
        _get(db, Release, data.release_id, "Версия не найдена")
    fields = data.model_dump(exclude={"slug"})
    if data.published and data.published_at is None:
        fields["published_at"] = post.published_at or utcnow()
    if data.slug and data.slug != post.slug:
        post.slug = data.slug
    elif not post.slug:
        post.slug = free_slug(db, slugify(data.title))
    for name, value in fields.items():
        setattr(post, name, value)


@router.post("/posts", response_model=AdminPostOut, status_code=201)
def create_post(data: PostIn, db: Session = Depends(get_db)):
    post = Post()
    _fill_post(db, post, data)
    db.add(post)
    _commit(db, "Новость с таким адресом уже есть")
    return post


@router.put("/posts/{post_id}", response_model=AdminPostOut)
def update_post(post_id: int, data: PostIn, db: Session = Depends(get_db)):
    post = _get(db, Post, post_id, "Новость не найдена")
    with db.no_autoflush:
        _fill_post(db, post, data)
    _commit(db, "Новость с таким адресом уже есть")
    return post


@router.delete("/posts/{post_id}", status_code=204)
def delete_post(post_id: int, db: Session = Depends(get_db)):
    db.delete(_get(db, Post, post_id, "Новость не найдена"))
    db.commit()


# Файлы. Большой файл сначала приходит частями в /uploads, потом его номер передают в upload.


@router.post("/uploads", status_code=201)
def start_upload():
    return {"id": files.new_upload()}


@router.put("/uploads/{upload_id}")
async def upload_part(upload_id: str, request: Request, offset: int = Query(ge=0)):
    return {"size": await files.add_part(request, upload_id, offset)}


@router.post("/media", status_code=201)
async def upload_image(request: Request, upload: str | None = None):
    return {"name": await files.save_image(files.body(request, upload))}


# Версии терминала


@router.get("/releases", response_model=list[AdminReleaseOut])
def list_releases(db: Session = Depends(get_db)):
    releases = db.scalars(select(Release).options(selectinload(Release.builds)))
    return sorted(releases, key=lambda r: parse_version(r.version), reverse=True)


@router.get("/releases/{release_id}", response_model=AdminReleaseOut)
def get_release(release_id: int, db: Session = Depends(get_db)):
    return _get(db, Release, release_id, "Версия не найдена")


@router.post("/releases", response_model=AdminReleaseOut, status_code=201)
def create_release(data: ReleaseIn, db: Session = Depends(get_db)):
    release = Release(**data.model_dump())
    db.add(release)
    _commit(db, f"Версия {data.version} уже есть")
    return release


@router.put("/releases/{release_id}", response_model=AdminReleaseOut)
def update_release(release_id: int, data: ReleaseIn, db: Session = Depends(get_db)):
    release = _get(db, Release, release_id, "Версия не найдена")
    for name, value in data.model_dump().items():
        setattr(release, name, value)
    _commit(db, f"Версия {data.version} уже есть")
    return release


@router.delete("/releases/{release_id}", status_code=204)
def delete_release(release_id: int, db: Session = Depends(get_db)):
    release = _get(db, Release, release_id, "Версия не найдена")
    stored = [build.stored_name for build in release.builds]
    db.delete(release)
    db.commit()
    for name in stored:
        files.delete_build_file(name)


@router.post("/releases/{release_id}/publish", response_model=AdminReleaseOut)
def publish_release(release_id: int, data: PublishIn, db: Session = Depends(get_db)):
    release = _get(db, Release, release_id, "Версия не найдена")
    if not release.builds:
        raise HTTPException(409, "Добавьте хотя бы одну сборку")
    release.published = True
    release.published_at = release.published_at or utcnow()
    if data.announce and not db.scalar(select(Post.id).where(Post.release_id == release.id)):
        title = f"Вышел Zyron {release.version}"
        db.add(Post(
            slug=free_slug(db, slugify(title)), title=title, summary=release.summary,
            body=release.notes.strip() or release.summary or f"Версия {release.version} доступна для скачивания.",
            category="release", published=True, published_at=utcnow(), release_id=release.id,
        ))
    db.commit()
    return release


@router.post("/releases/{release_id}/unpublish", response_model=AdminReleaseOut)
def unpublish_release(release_id: int, db: Session = Depends(get_db)):
    release = _get(db, Release, release_id, "Версия не найдена")
    release.published = False
    db.commit()
    return release


@router.put("/releases/{release_id}/builds", response_model=AdminBuildOut)
async def upload_build(
    release_id: int, request: Request, os: Os, arch: Arch,
    filename: str = Query(max_length=200), upload: str | None = None, db: Session = Depends(get_db),
):
    """Файл приходит в теле запроса или заранее частями. Та же ОС, архитектура и формат заменяют прежнюю сборку."""
    _get(db, Release, release_id, "Версия не найдена")
    if arch == "universal" and os != "macos":
        raise HTTPException(422, "Универсальная сборка бывает только для macOS")
    package = files.check_filename(os, filename)
    # Загрузка может идти долго: не держим открытую транзакцию.
    db.rollback()
    stored, size, sha256 = await files.save_build(files.body(request, upload), package)
    try:
        same = select(Build).where(
            Build.release_id == release_id, Build.os == os, Build.arch == arch, Build.package == package
        )
        old = db.scalar(same)
        old_file = old.stored_name if old else None
        build = old or Build(release_id=release_id, os=os, arch=arch, package=package, downloads=0)
        build.filename, build.stored_name, build.size, build.sha256 = filename, stored, size, sha256
        build.created_at = utcnow()
        db.add(build)
        _commit(db, "Эту сборку уже загружает кто-то другой или версия удалена")
    except BaseException:
        files.delete_build_file(stored)
        raise
    if old_file:
        files.delete_build_file(old_file)
    return build


@router.delete("/builds/{build_id}", status_code=204)
def delete_build(build_id: int, db: Session = Depends(get_db)):
    build = _get(db, Build, build_id, "Сборка не найдена")
    if build.release.published and len(build.release.builds) == 1:
        raise HTTPException(409, "Это последняя сборка опубликованной версии. Сначала снимите версию с публикации.")
    stored = build.stored_name
    db.delete(build)
    db.commit()
    files.delete_build_file(stored)
