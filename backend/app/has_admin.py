"""Код возврата 0, если администратор уже создан. Нужен для start.sh."""

import sys

from sqlalchemy import select

from .db import SessionLocal, init_db
from .models import User

init_db()
with SessionLocal() as db:
    sys.exit(0 if db.scalar(select(User.id).limit(1)) else 1)
