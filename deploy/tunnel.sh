#!/bin/bash
# Открывает сайт через Cloudflare Tunnel, права администратора не нужны.
#   bash deploy/tunnel.sh
set -euo pipefail
cd "$(dirname "$0")/.."
touch .env && chmod 600 .env

read -rsp "Вставьте токен туннеля и нажмите Enter (на экране он не появится): " input
echo
# Подойдёт и сам токен, и вся команда, которую показывает Cloudflare.
token=$(grep -oE 'eyJ[A-Za-z0-9+/=_-]{60,}' <<<"$input" | head -1 || true)
[ -n "$token" ] || { echo "Это не похоже на токен туннеля: он начинается с eyJ. Запустите команду ещё раз."; exit 1; }

next=$(mktemp .env.XXXXXX)
trap 'rm -f "$next"' EXIT
grep -v '^CLOUDFLARE_TUNNEL_TOKEN=' .env > "$next" || true
[ ! -s "$next" ] || [ -z "$(tail -c1 "$next")" ] || echo >> "$next"
printf 'CLOUDFLARE_TUNNEL_TOKEN=%s\n' "$token" >> "$next"
mv "$next" .env

docker compose --profile tunnel up -d --no-build tunnel
for _ in $(seq 20); do
    if docker compose --profile tunnel logs tunnel 2>&1 | grep -q "Registered tunnel connection"; then
        echo "Готово: туннель подключён"
        exit 0
    fi
    sleep 2
done
echo "Туннель не подключился. Проверьте токен и запустите команду ещё раз."
exit 1
