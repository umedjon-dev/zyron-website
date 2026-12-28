import os
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from . import admin, public
from .db import SessionLocal, init_db
from .security import ensure_super


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    with SessionLocal() as db:
        ensure_super(db, os.getenv("ZYRON_ADMIN_LOGIN", ""))
    yield


app = FastAPI(title="Zyron API", docs_url="/api/docs", openapi_url="/api/openapi.json", lifespan=lifespan)
app.include_router(public.router)
app.include_router(admin.auth)
app.include_router(admin.router)

FIELDS = {
    "title": "Заголовок", "slug": "Адрес", "summary": "Краткое описание", "body": "Текст",
    "version": "Версия", "notes": "Описание изменений", "username": "Логин", "password": "Пароль",
    "new": "Новый пароль", "cover": "Обложка", "published_at": "Дата публикации",
}


def _explain(error: dict) -> str:
    context = error.get("ctx", {})
    match error["type"]:
        case "string_too_short" if context["min_length"] == 1:
            return "заполните поле"
        case "string_too_short":
            return f"не короче {context['min_length']} символов"
        case "string_too_long":
            return f"не длиннее {context['max_length']} символов"
        case "value_error":
            return str(context["error"])
        case "missing":
            return "заполните поле"
        case _:
            return "недопустимое значение"


@app.exception_handler(RequestValidationError)
async def validation_error(_request: Request, exc: RequestValidationError):
    """Один понятный текст вместо технического списка ошибок."""
    parts = []
    for error in exc.errors():
        field = str(error["loc"][-1])
        parts.append(f"{FIELDS.get(field, field)}: {_explain(error)}")
    return JSONResponse({"detail": ". ".join(parts)}, status_code=422)
