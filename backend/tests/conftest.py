import os
import tempfile

# Тесты работают в отдельной папке и не трогают настоящие данные.
os.environ["ZYRON_DATA_DIR"] = tempfile.mkdtemp(prefix="zyron-tests-")
os.environ.pop("ZYRON_DATABASE_URL", None)

import pytest
from fastapi.testclient import TestClient

from app import security
from app.db import Base, SessionLocal, engine
from app.main import app
from app.models import User

ADMIN = {"username": "tester", "password": "test-password-1"}


@pytest.fixture
def client():
    Base.metadata.drop_all(engine)
    with TestClient(app) as c:
        with SessionLocal() as db:
            db.add(User(username=ADMIN["username"], password_hash=security.hash_password(ADMIN["password"]), is_super=True))
            db.commit()
        security.login_guard._fails.clear()
        yield c


@pytest.fixture
def admin(client):
    client.headers["X-Zyron-Admin"] = "1"
    assert client.post("/api/admin/login", json=ADMIN).status_code == 200
    return client
