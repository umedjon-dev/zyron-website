"""Создаёт первого администратора из ZYRON_ADMIN_LOGIN и ZYRON_ADMIN_PASSWORD.

Если администратор уже есть, ничего не меняет: пароль, заданный в админке, переживёт перезапуск.
"""

import os
import sys

from pydantic import ValidationError
from sqlalchemy import select

from .db import SessionLocal, init_db
from .models import User
from .schemas import UserIn
from .security import hash_password


def main() -> None:
    init_db()
    username = os.getenv("ZYRON_ADMIN_LOGIN", "")
    password = os.getenv("ZYRON_ADMIN_PASSWORD", "")
    with SessionLocal() as db:
        if db.scalar(select(User.id).limit(1)):
            return
        if not username and not password:
            print("Администратора нет. Задайте ZYRON_ADMIN_LOGIN и ZYRON_ADMIN_PASSWORD в файле .env")
            return
        try:
            data = UserIn(username=username, password=password)
        except ValidationError:
            sys.exit(
                "Администратор не создан. ZYRON_ADMIN_LOGIN: 3–40 латинских букв, цифр и знаков . _ -, "
                "ZYRON_ADMIN_PASSWORD: от 10 символов"
            )
        db.add(User(username=data.username, password_hash=hash_password(data.password)))
        db.commit()
    print(f"Администратор {data.username} создан")


if __name__ == "__main__":
    main()
