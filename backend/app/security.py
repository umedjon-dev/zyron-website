import base64
import hashlib
import hmac
import secrets
import time
from datetime import timedelta

from fastapi import Cookie, Depends, Header, HTTPException, Response
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from . import config
from .db import get_db, utcnow
from .models import AuthSession, User

COOKIE_NAME = "zyron_admin"
SCRYPT = {"n": 2**15, "r": 8, "p": 1, "maxmem": 64 * 1024 * 1024}


def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    digest = hashlib.scrypt(password.encode(), salt=salt, **SCRYPT)
    return f"{base64.b64encode(salt).decode()}${base64.b64encode(digest).decode()}"


def verify_password(password: str, stored: str) -> bool:
    salt, digest = (base64.b64decode(part) for part in stored.split("$"))
    return hmac.compare_digest(digest, hashlib.scrypt(password.encode(), salt=salt, **SCRYPT))


# Несуществующий логин проверяется так же долго, как существующий.
_DUMMY_HASH = hash_password(secrets.token_hex(16))


def check_credentials(db: Session, username: str, password: str) -> User | None:
    user = db.query(User).filter_by(username=username).one_or_none()
    valid = verify_password(password, user.password_hash if user else _DUMMY_HASH)
    return user if user and valid else None


def ensure_super(db: Session, login: str = "") -> None:
    """Назначает главного администратора, если его ещё нет: указанный логин или самый первый аккаунт."""
    if db.scalar(select(User.id).where(User.is_super).limit(1)):
        return
    user = db.scalar(select(User).order_by(User.username != login, User.id).limit(1))
    if user:
        user.is_super = True
        db.commit()


class LoginGuard:
    """После пяти неверных паролей подряд логин блокируется на минуту."""

    LIMIT, PAUSE = 5, 60

    def __init__(self) -> None:
        self._fails: dict[str, tuple[int, float]] = {}

    def check(self, username: str) -> None:
        count, last = self._fails.get(username, (0, 0.0))
        left = self.PAUSE - (time.monotonic() - last)
        if count >= self.LIMIT and left > 0:
            raise HTTPException(429, f"Слишком много попыток. Подождите {int(left) + 1} с.")

    def fail(self, username: str) -> None:
        now = time.monotonic()
        self._fails = {k: v for k, v in self._fails.items() if now - v[1] < self.PAUSE}
        self._fails[username] = (self._fails.get(username, (0, 0.0))[0] + 1, now)

    def reset(self, username: str) -> None:
        self._fails.pop(username, None)


login_guard = LoginGuard()


def _token_hash(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def start_session(db: Session, user: User, response: Response) -> None:
    token = secrets.token_urlsafe(32)
    lifetime = timedelta(days=config.SESSION_DAYS)
    db.execute(delete(AuthSession).where(AuthSession.expires_at < utcnow()))
    db.add(AuthSession(token_hash=_token_hash(token), user_id=user.id, expires_at=utcnow() + lifetime))
    db.commit()
    response.set_cookie(
        COOKIE_NAME, token, max_age=int(lifetime.total_seconds()),
        httponly=True, samesite="lax", secure=config.COOKIE_SECURE, path="/",
    )


def end_session(db: Session, token: str | None, response: Response) -> None:
    if token:
        db.execute(delete(AuthSession).where(AuthSession.token_hash == _token_hash(token)))
        db.commit()
    response.delete_cookie(COOKIE_NAME, path="/")


def require_header(x_zyron_admin: str | None = Header(None)) -> None:
    """Защита от CSRF: чужой сайт не может добавить свой заголовок без разрешения CORS."""
    if x_zyron_admin != "1":
        raise HTTPException(403, "Запрос отправлен не из админки")


def current_user(
    zyron_admin: str | None = Cookie(None), db: Session = Depends(get_db)
) -> User:
    session = db.get(AuthSession, _token_hash(zyron_admin)) if zyron_admin else None
    if session is None or session.expires_at < utcnow():
        raise HTTPException(401, "Войдите в админку")
    return session.user


def super_user(user: User = Depends(current_user)) -> User:
    if not user.is_super:
        raise HTTPException(403, "Добавлять и удалять администраторов может только главный администратор")
    return user
