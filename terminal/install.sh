#!/bin/sh
# Установка ZYRON для текущего пользователя (Linux и macOS), без sudo.
#   sh install.sh              установить
#   sh install.sh uninstall    удалить
set -eu
here=$(CDPATH= cd "$(dirname "$0")" && pwd)
bin=$HOME/.local/bin
line='export PATH="$HOME/.local/bin:$PATH" # ZYRON'

if [ "${1:-}" = uninstall ]; then
    rm -f "$bin/zyron"
    echo "ZYRON удалён."
    exit 0
fi

mkdir -p "$bin"
cp "$here/zyron" "$bin/zyron"
chmod +x "$bin/zyron"

case ":$PATH:" in
    *":$bin:"*) ;;
    *)
        case "${SHELL:-}" in
            */zsh) rc=$HOME/.zshrc ;;
            *) rc=$HOME/.bashrc ;;
        esac
        grep -qxF "$line" "$rc" 2>/dev/null || printf '\n%s\n' "$line" >> "$rc"
        echo "Добавил папку в PATH (файл $rc)."
        ;;
esac
echo "Готово. Откройте новый терминал и напишите: zyron run main.zy"
