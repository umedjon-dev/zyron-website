import pytest

from app import ensure_admin
from app.db import Base, SessionLocal, engine
from app.models import User
from app.security import verify_password


@pytest.fixture
def run(monkeypatch):
    Base.metadata.drop_all(engine)

    def start(login, password):
        monkeypatch.setenv("ZYRON_ADMIN_LOGIN", login)
        monkeypatch.setenv("ZYRON_ADMIN_PASSWORD", password)
        ensure_admin.main()
        with SessionLocal() as db:
            return db.query(User).all()

    return start


def test_first_start_creates_admin(run):
    (user,) = run("first.admin", "first-password")
    assert user.username == "first.admin"
    assert verify_password("first-password", user.password_hash)


def test_restart_keeps_existing_password(run):
    run("first.admin", "first-password")
    (user,) = run("first.admin", "other-password")
    assert verify_password("first-password", user.password_hash)


def test_without_settings_nothing_is_created(run):
    assert run("", "") == []


def test_bad_settings_stop_the_start(run):
    with pytest.raises(SystemExit, match="Администратор не создан"):
        run("first.admin", "short")
