"""Создаёт администратора или меняет ему пароль: python -m app.create_admin"""

import getpass
import sys

from pydantic import ValidationError

from .db import SessionLocal, init_db
from .models import AuthSession, User
from .schemas import UserIn
from .security import hash_password


def main() -> None:
    init_db()
    username = input("Логин: ").strip()
    password = getpass.getpass("Пароль (от 10 символов): ")
    if password != getpass.getpass("Повторите пароль: "):
        sys.exit("Пароли не совпали")
    try:
        data = UserIn(username=username, password=password)
    except ValidationError:
        sys.exit("Логин: 3–40 латинских букв, цифр и знаков . _ -\nПароль: от 10 символов")
    with SessionLocal() as db:
        user = db.query(User).filter_by(username=data.username).one_or_none()
        if user:
            user.password_hash = hash_password(data.password)
            db.query(AuthSession).filter_by(user_id=user.id).delete()
            print("Пароль обновлён")
        else:
            db.add(User(username=data.username, password_hash=hash_password(data.password)))
            print("Администратор создан")
        db.commit()


if __name__ == "__main__":
    main()
