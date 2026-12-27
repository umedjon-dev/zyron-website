"""Настройки читаются из переменных окружения с префиксом ZYRON_."""

import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = Path(os.getenv("ZYRON_DATA_DIR", BASE_DIR / "data")).resolve()
BUILDS_DIR = DATA_DIR / "builds"
MEDIA_DIR = DATA_DIR / "media"
UPLOADS_DIR = DATA_DIR / "uploads"
DATABASE_URL = os.getenv("ZYRON_DATABASE_URL", f"sqlite:///{DATA_DIR / 'zyron.db'}")

# На боевом сервере с HTTPS поставьте ZYRON_COOKIE_SECURE=1.
COOKIE_SECURE = os.getenv("ZYRON_COOKIE_SECURE", "0") == "1"
SESSION_DAYS = int(os.getenv("ZYRON_SESSION_DAYS", "14"))

MAX_BUILD_BYTES = int(os.getenv("ZYRON_MAX_BUILD_MB", "500")) * 1024 * 1024
# Файлы приходят частями: nginx или Cloudflare перед сайтом могут не пропускать большие запросы.
MAX_PART_BYTES = 1024 * 1024
MAX_IMAGE_BYTES = 8 * 1024 * 1024
