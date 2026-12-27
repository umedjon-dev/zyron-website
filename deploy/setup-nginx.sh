#!/bin/bash
# Подключает zyron.core.tj к nginx и выпускает сертификат HTTPS. Другие сайты не меняет.
#   sudo bash deploy/setup-nginx.sh
set -euo pipefail
site=zyron.core.tj
here=$(cd "$(dirname "$0")" && pwd)
target=/etc/nginx/sites-available/$site
link=/etc/nginx/sites-enabled/$site

[ "$(id -u)" = 0 ] || { echo "Запустите через sudo"; exit 1; }
nginx -t -q || { echo "В настройках nginx уже есть ошибка, ничего не меняю"; exit 1; }

if [ ! -e "$target" ]; then
    cp "$here/nginx.conf" "$target"
    ln -s "$target" "$link"
    if ! nginx -t; then
        rm -f "$link" "$target"
        echo "nginx не принял настройки, вернул всё как было"
        exit 1
    fi
    systemctl reload nginx
fi

certbot --nginx -d "$site" --redirect --non-interactive --keep-until-expiring
nginx -t -q && systemctl reload nginx
echo "Готово: https://$site"
