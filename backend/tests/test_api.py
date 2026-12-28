import hashlib
from datetime import datetime, timedelta, timezone

import pytest
from sqlalchemy import text

from app import config
from app.db import Base, SessionLocal, engine, init_db
from app.main import app
from app.models import User
from app.security import ensure_super
from app.slugs import slugify
from app.versions import parse_version

from .conftest import ADMIN

ZIP = b"PK\x03\x04" + b"windows build"
TGZ = b"\x1f\x8b" + b"linux build"
PNG = b"\x89PNG\r\n\x1a\n" + b"0" * 20


def new_release(admin, version="0.2.0", **extra):
    res = admin.post("/api/admin/releases", json={"version": version, **extra})
    assert res.status_code == 201, res.text
    return res.json()["id"]


def upload(admin, release, os="windows", arch="x64", filename="zyron.zip", data=ZIP):
    return admin.put(
        f"/api/admin/releases/{release}/builds",
        params={"os": os, "arch": arch, "filename": filename}, content=data,
    )


def publish(admin, release, announce=False):
    return admin.post(f"/api/admin/releases/{release}/publish", json={"announce": announce})


def stored_files():
    return sorted(p.name for p in config.BUILDS_DIR.iterdir())


@pytest.fixture(autouse=True)
def clean_files():
    yield
    for path in config.BUILDS_DIR.iterdir():
        path.unlink()


# Доступ


def test_every_admin_route_needs_login(client):
    client.headers["X-Zyron-Admin"] = "1"
    checked = 0
    for path, methods in app.openapi()["paths"].items():
        if not path.startswith("/api/admin") or path.endswith(("/login", "/logout")):
            continue
        for method in methods:
            url = path.replace("{post_id}", "1").replace("{release_id}", "1")
            url = url.replace("{build_id}", "1").replace("{user_id}", "1")
            assert client.request(method, url).status_code == 401, (method, path)
            checked += 1
    assert checked >= 20


def test_requests_without_admin_header_are_rejected(admin):
    del admin.headers["X-Zyron-Admin"]
    assert admin.post("/api/admin/posts", json={"title": "x"}).status_code == 403


def test_login_locks_after_five_failures(client):
    client.headers["X-Zyron-Admin"] = "1"
    bad = {**ADMIN, "password": "wrong"}
    assert [client.post("/api/admin/login", json=bad).status_code for _ in range(6)] == [401] * 5 + [429]
    assert client.post("/api/admin/login", json=ADMIN).status_code == 429


def test_logout_and_cookie_flags(client):
    client.headers["X-Zyron-Admin"] = "1"
    cookie = client.post("/api/admin/login", json=ADMIN).headers["set-cookie"].lower()
    assert "httponly" in cookie and "samesite=lax" in cookie
    token = client.cookies["zyron_admin"]
    assert client.post("/api/admin/logout").status_code == 204
    client.cookies.set("zyron_admin", token)
    assert client.get("/api/admin/me").status_code == 401


def test_password_change_ends_other_sessions(admin):
    old = admin.cookies["zyron_admin"]
    new = "another-password-2"
    assert admin.post("/api/admin/password", json={"current": "nope", "new": new}).status_code == 422
    assert admin.post("/api/admin/password", json={"current": ADMIN["password"], "new": new}).status_code == 204
    assert admin.get("/api/admin/me").status_code == 200
    admin.cookies.clear()
    admin.cookies.set("zyron_admin", old)
    assert admin.get("/api/admin/me").status_code == 401


def test_users(admin):
    res = admin.post("/api/admin/users", json={"username": "second", "password": "long-enough-1"})
    assert res.status_code == 201 and "password" not in res.text
    assert admin.post("/api/admin/users", json={"username": "second", "password": "long-enough-1"}).status_code == 409
    assert admin.post("/api/admin/users", json={"username": "third", "password": "short"}).status_code == 422
    assert admin.delete(f"/api/admin/users/{res.json()['id']}").status_code == 204


def test_only_super_admin_manages_users(admin):
    chief = admin.get("/api/admin/me").json()
    assert chief["is_super"]
    second = {"username": "second", "password": "long-enough-1"}
    # Назначить себя главным через запрос нельзя.
    created = admin.post("/api/admin/users", json={**second, "is_super": True}).json()
    third = admin.post("/api/admin/users", json={**second, "username": "third"}).json()
    assert not created["is_super"]
    assert admin.delete(f"/api/admin/users/{chief['id']}").status_code == 409

    assert admin.post("/api/admin/login", json=second).status_code == 200
    assert admin.post("/api/admin/users", json={**second, "username": "fourth"}).status_code == 403
    for user in (chief, third, created):
        assert admin.delete(f"/api/admin/users/{user['id']}").status_code == 403
    assert len(admin.get("/api/admin/users").json()) == 3
    assert admin.post("/api/admin/posts", json={"title": "t", "body": "b"}).status_code == 201


def test_old_database_gets_a_super_admin():
    Base.metadata.drop_all(engine)
    with engine.begin() as connection:
        connection.execute(text(
            "CREATE TABLE users (id INTEGER PRIMARY KEY, username VARCHAR(40) NOT NULL UNIQUE, "
            "password_hash VARCHAR(255) NOT NULL, created_at DATETIME NOT NULL)"
        ))
        connection.execute(text(
            "INSERT INTO users VALUES (1, 'old', 'x', '2026-01-01 00:00:00'), (2, 'main', 'x', '2026-01-02 00:00:00')"
        ))
    init_db()
    init_db()
    with SessionLocal() as db:
        ensure_super(db, "main")
        ensure_super(db, "old")
        assert [(u.username, u.is_super) for u in db.query(User).order_by(User.id)] == [("old", False), ("main", True)]


# Новости


def test_post_visibility(admin):
    draft = admin.post("/api/admin/posts", json={"title": "Черновик", "body": "текст"}).json()
    assert draft["slug"] == "chernovik"
    assert admin.get("/api/posts").json()["total"] == 0
    assert admin.get("/api/posts/chernovik").status_code == 404

    later = (datetime.now(timezone.utc) + timedelta(days=1)).isoformat()
    body = {"title": "Черновик", "body": "текст", "published": True}
    url = f"/api/admin/posts/{draft['id']}"
    admin.put(url, json={**body, "published_at": later})
    assert admin.get("/api/posts/chernovik").status_code == 404
    assert admin.get("/api/admin/stats").json()["posts_scheduled"] == 1

    now = datetime.now(timezone.utc).isoformat()
    assert admin.put(url, json={**body, "published_at": now}).status_code == 200
    assert admin.get("/api/posts/chernovik").json()["title"] == "Черновик"
    assert admin.delete(url).status_code == 204
    assert admin.get("/api/posts").json()["total"] == 0


def test_post_validation_and_slugs(admin):
    create = lambda **data: admin.post("/api/admin/posts", json=data)
    assert create(title="Пусто", published=True).status_code == 422
    assert create(title="  ").json()["detail"] == "Заголовок: заполните поле"
    assert create(title="a", slug="Плохой адрес").status_code == 422
    assert create(title="a", cover="../../etc/passwd").status_code == 422
    assert create(title="Одно").json()["slug"] == "odno"
    assert create(title="Одно").json()["slug"] == "odno-2"
    assert create(title="Другое", slug="odno").status_code == 409


def test_post_filter_pin_and_pages(admin):
    for i, category in enumerate(["news", "update", "news"]):
        admin.post("/api/admin/posts", json={
            "title": f"n{i}", "body": "b", "category": category, "published": True, "pinned": i == 0,
        })
    assert [p["title"] for p in admin.get("/api/posts").json()["items"]] == ["n0", "n2", "n1"]
    assert admin.get("/api/posts?category=update").json()["total"] == 1
    page = admin.get("/api/posts?per_page=2&page=2").json()
    assert page["total"] == 3 and len(page["items"]) == 1


def test_images(admin):
    name = admin.post("/api/admin/media", content=PNG).json()["name"]
    res = admin.get(f"/api/media/{name}")
    assert res.content == PNG and res.headers["content-type"] == "image/png"
    assert admin.post("/api/admin/media", content=b"<svg onload=alert(1)>").status_code == 422
    assert admin.get("/api/media/..%2Fzyron.db").status_code == 404


# Версии


def test_release_flow(admin):
    release = new_release(admin, "v0.2.0", summary="Кратко", notes="Подробно")
    assert publish(admin, release).status_code == 409
    build = upload(admin, release).json()
    assert build["sha256"] == hashlib.sha256(ZIP).hexdigest() and build["size"] == len(ZIP)
    assert admin.get(f"/api/downloads/{build['id']}").status_code == 404

    assert publish(admin, release, announce=True).status_code == 200
    assert publish(admin, release, announce=True).status_code == 200
    posts = admin.get("/api/posts?category=release").json()
    assert posts["total"] == 1 and posts["items"][0]["title"] == "Вышел Zyron 0.2.0"
    assert admin.get(f"/api/posts/{posts['items'][0]['slug']}").json()["release_version"] == "0.2.0"

    res = admin.get(f"/api/downloads/{build['id']}")
    assert res.content == ZIP and 'filename="zyron.zip"' in res.headers["content-disposition"]
    admin.get(f"/api/downloads/{build['id']}", headers={"Range": "bytes=2-"})
    assert admin.get("/api/admin/stats").json()["downloads"] == {"windows": 1, "macos": 0, "linux": 0}

    assert admin.delete(f"/api/admin/builds/{build['id']}").status_code == 409
    admin.post(f"/api/admin/releases/{release}/unpublish")
    assert admin.get("/api/releases/latest").json() is None
    assert admin.get(f"/api/downloads/{build['id']}").status_code == 404
    assert admin.delete(f"/api/admin/releases/{release}").status_code == 204
    assert stored_files() == []


def test_replacing_a_build_keeps_one_file(admin):
    release = new_release(admin)
    first = upload(admin, release).json()
    second = upload(admin, release, data=ZIP + b"!").json()
    assert first["id"] == second["id"] and first["sha256"] != second["sha256"]
    upload(admin, release, os="linux", filename="zyron.tar.gz", data=TGZ)
    assert len(stored_files()) == 2


@pytest.mark.parametrize("case", [
    {"os": "linux"},
    {"os": "windows", "filename": "zyron.tar.gz"},
    {"filename": "../zyron.zip"},
    {"filename": "zyron.exe"},
    {"arch": "universal"},
    {"data": b""},
    {"os": "amiga"},
])
def test_wrong_builds_are_rejected(admin, case):
    assert upload(admin, new_release(admin), **case).status_code == 422
    assert stored_files() == []


def pending_uploads():
    return list(config.UPLOADS_DIR.iterdir())


def test_upload_in_parts(admin):
    release = new_release(admin)
    url = f"/api/admin/uploads/{admin.post('/api/admin/uploads').json()['id']}"
    assert admin.put(f"{url}?offset=0", content=ZIP[:6]).json() == {"size": 6}
    # Повтор принятой части ничего не портит, пропуск части виден сразу.
    assert admin.put(f"{url}?offset=0", content=ZIP[:6]).json() == {"size": 6}
    assert admin.put(f"{url}?offset=9", content=ZIP[9:]).status_code == 409
    assert admin.put(f"{url}?offset=6", content=ZIP[6:]).json() == {"size": len(ZIP)}
    build = f"/api/admin/releases/{release}/builds?os=windows&arch=x64&filename=zyron.zip&upload={url.rsplit('/', 1)[1]}"
    assert admin.put(build).json()["sha256"] == hashlib.sha256(ZIP).hexdigest()
    assert pending_uploads() == [] and len(stored_files()) == 1
    assert admin.put(build).status_code == 404
    assert admin.put("/api/admin/uploads/..%2Fzyron.db?offset=0", content=b"x").status_code == 404


def test_image_in_parts(admin):
    upload = admin.post("/api/admin/uploads").json()["id"]
    admin.put(f"/api/admin/uploads/{upload}?offset=0", content=PNG)
    name = admin.post(f"/api/admin/media?upload={upload}").json()["name"]
    assert admin.get(f"/api/media/{name}").content == PNG


def test_parts_respect_limits(admin, monkeypatch):
    monkeypatch.setattr(config, "MAX_BUILD_BYTES", 10)
    url = f"/api/admin/uploads/{admin.post('/api/admin/uploads').json()['id']}"
    admin.put(f"{url}?offset=0", content=b"x" * 8)
    assert admin.put(f"{url}?offset=8", content=b"x" * 8).status_code == 413
    assert pending_uploads() == []


def test_parts_need_login(client):
    assert client.post("/api/admin/uploads", headers={"X-Zyron-Admin": "1"}).status_code == 401


def test_size_limit(admin, monkeypatch):
    monkeypatch.setattr(config, "MAX_BUILD_BYTES", 10)
    assert upload(admin, new_release(admin)).status_code == 413
    assert stored_files() == []


def test_latest_is_highest_stable(admin):
    for version, channel in [("0.9.0", "stable"), ("0.10.0", "stable"), ("1.0.0-beta.1", "beta"), ("0.3.0", "stable")]:
        release = new_release(admin, version, channel=channel)
        upload(admin, release)
        publish(admin, release)
    assert admin.get("/api/releases/latest").json()["version"] == "0.10.0"
    assert [r["version"] for r in admin.get("/api/releases").json()] == ["1.0.0-beta.1", "0.10.0", "0.9.0", "0.3.0"]
    assert admin.post("/api/admin/releases", json={"version": "0.9.0"}).status_code == 409
    assert admin.post("/api/admin/releases", json={"version": "новая"}).status_code == 422


def test_version_order():
    order = ["0.1", "0.2.0-alpha", "0.2.0-beta.2", "0.2.0-beta.10", "0.2.0", "0.10.0"]
    assert sorted(reversed(order), key=parse_version) == order


# Поиск и адреса


def test_search_ignores_cyrillic_case(admin):
    admin.post("/api/admin/posts", json={"title": "Сборщик МУСОРА", "body": "Память", "published": True})
    admin.post("/api/admin/posts", json={"title": "Скрытый мусор", "body": "x"})
    assert [h["title"] for h in admin.get("/api/search?q=мусора память").json()] == ["Сборщик МУСОРА"]
    assert admin.get("/api/search?q=%25%25").json() == []


def test_slugify():
    assert slugify("Щука, съешь ёжика!") == "shchuka-sesh-ezhika"
    assert slugify("Ҷаҳони нав") == "jahoni-nav"
    assert slugify("Вышел Zyron 0.2.0") == "vyshel-zyron-0-2-0"
    assert slugify("!!!") == "post"
