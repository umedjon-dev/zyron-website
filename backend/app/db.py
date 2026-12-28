from datetime import datetime, timezone

from sqlalchemy import DateTime, create_engine, event, inspect, text
from sqlalchemy.orm import DeclarativeBase, sessionmaker
from sqlalchemy.types import TypeDecorator

from . import config


class Base(DeclarativeBase):
    pass


class UtcDateTime(TypeDecorator):
    """SQLite не хранит часовой пояс, поэтому всегда пишем и читаем UTC."""

    impl = DateTime
    cache_ok = True

    def process_bind_param(self, value, dialect):
        if value is None:
            return None
        if value.tzinfo is None:
            raise ValueError("Ожидается дата с часовым поясом")
        return value.astimezone(timezone.utc).replace(tzinfo=None)

    def process_result_value(self, value, dialect):
        return None if value is None else value.replace(tzinfo=timezone.utc)


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


for folder in (config.DATA_DIR, config.BUILDS_DIR, config.MEDIA_DIR, config.UPLOADS_DIR):
    folder.mkdir(parents=True, exist_ok=True)

engine = create_engine(config.DATABASE_URL)
SessionLocal = sessionmaker(engine, expire_on_commit=False)


@event.listens_for(engine, "connect")
def _prepare_sqlite(connection, _record):
    if engine.dialect.name != "sqlite":
        return
    connection.execute("PRAGMA foreign_keys=ON")
    connection.execute("PRAGMA journal_mode=WAL")
    connection.execute("PRAGMA busy_timeout=5000")


def init_db() -> None:
    from . import models  # noqa: F401

    Base.metadata.create_all(engine)
    # База, созданная до появления главного администратора.
    if "is_super" not in {column["name"] for column in inspect(engine).get_columns("users")}:
        with engine.begin() as connection:
            connection.execute(text("ALTER TABLE users ADD COLUMN is_super BOOLEAN NOT NULL DEFAULT 0"))


def get_db():
    with SessionLocal() as db:
        yield db
