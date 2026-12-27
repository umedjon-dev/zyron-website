#!/bin/sh
# Запускает сайт и сервер с данными. Первый запуск сам всё установит.
#   ./start.sh       готовый сайт
#   ./start.sh dev   режим разработки: изменения в коде видны сразу
set -eu
cd "$(dirname "$0")"
MODE="${1:-start}"

for port in 3100 8100; do
    if lsof -tiTCP:$port -sTCP:LISTEN >/dev/null 2>&1; then
        echo "Порт $port уже занят. Возможно, сайт запущен в другом окне."
        exit 1
    fi
done

cd backend
[ -x .venv/bin/python ] || python3 -m venv .venv
.venv/bin/python -m pip install -q --disable-pip-version-check -r requirements.txt
.venv/bin/python -m app.seed
if ! .venv/bin/python -m app.has_admin; then
    echo "Создайте администратора для входа в админку."
    .venv/bin/python -m app.create_admin
fi

cd ../frontend
[ -d node_modules ] || npm ci
[ "$MODE" = dev ] || npm run build

cd ../backend
if [ "$MODE" = dev ]; then
    .venv/bin/python -m uvicorn app.main:app --port 8100 --reload --reload-dir app &
else
    .venv/bin/python -m uvicorn app.main:app --port 8100 &
fi
API=$!
trap 'kill $API 2>/dev/null' EXIT
trap 'exit 0' INT TERM

echo "Сайт:    http://localhost:3100"
echo "Админка: http://localhost:3100/admin"
echo "Остановить: Ctrl+C"
cd ../frontend
if [ "$MODE" = dev ]; then npm run dev; else npm start; fi
