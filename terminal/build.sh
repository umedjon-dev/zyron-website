#!/bin/sh
# Собирает терминал Zyron для одной системы: windows-x64, macos-universal, linux-x64 или linux-arm64.
#   sh terminal/build.sh ПАПКА_С_КОДОМ_ЯЗЫКА ВЕРСИЯ КУДА_СЛОЖИТЬ СИСТЕМА
# Для macOS нужен Mac, для остальных Docker. Все системы сразу собирает GitHub: .github/workflows/terminal.yml
set -eu
here=$(CDPATH= cd "$(dirname "$0")" && pwd)
src=$(CDPATH= cd "$1" && pwd)
version=$2
target=$4
mkdir -p "$3"
out=$(CDPATH= cd "$3" && pwd)
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
mkdir "$work/src"
# Только файлы из git: старые объектные файлы в сборку не попадут.
git -C "$src" archive HEAD | tar -x -C "$work/src"
cp -R "$here/windows" "$work/windows"

pack() {
    folder=$work/pack/zyron-$version
    mkdir -p "$folder"
    cp "$1" "$folder/zyron"
    cp "$here/install.sh" "$folder/"
    cp -R "$here/../frontend/content/examples" "$folder/examples"
    rm -f "$folder/examples/index.json"
    sed "s/@VERSION@/$version/" "$here/README.txt" > "$folder/README.txt"
    COPYFILE_DISABLE=1 tar --no-xattrs -czf "$out/zyron-$version-$target.tar.gz" -C "$work/pack" "zyron-$version"
}

case $target in
macos-universal)
    make -s -C "$work/src" -j4 CFLAGS="-O2 -arch arm64 -arch x86_64 -mmacosx-version-min=11.0" build/zyron
    strip "$work/src/build/zyron"
    codesign -s - -f "$work/src/build/zyron"
    pack "$work/src/build/zyron"
    ;;
linux-x64 | linux-arm64)
    arch=${target#linux-}
    [ "$arch" = arm64 ] || arch=amd64
    # Статическая сборка с musl не зависит от библиотек системы.
    docker run --rm --platform "linux/$arch" -v "$work/src:/src" -w /src alpine:3 sh -ec "
        umask 0
        apk add -q --no-cache gcc musl-dev make
        make -s -j4 LDFLAGS=-static-pie CFLAGS='-O2 -fPIE' build/zyron
        strip build/zyron
        chmod -R a+rwX build"
    pack "$work/src/build/zyron"
    ;;
windows-x64)
    docker run --rm -v "$work:/w" -w /w/windows debian:stable-slim sh -ec "
        apt-get update -qq
        DEBIAN_FRONTEND=noninteractive apt-get install -qq -y --no-install-recommends gcc-mingw-w64-ucrt64 make >/dev/null
        cross=x86_64-w64-mingw32ucrt
        \$cross-gcc -O2 -Wall -Wextra -c compat.c -o compat.o
        \$cross-windres --codepage=65001 zyron.rc zyron-res.o
        make -s -C /w/src -j4 CC=\$cross-gcc WARNINGS='-std=gnu17 -w -include /w/windows/compat.h' \
            LDFLAGS='-static -s -Wl,--stack,8388608 /w/windows/compat.o /w/windows/zyron-res.o' build/zyron
        cp /w/src/build/zyron.exe .
        \$cross-windres --codepage=65001 setup.rc setup-res.o
        \$cross-gcc -O2 -Wall -Wextra -municode -mwindows -static -s -DZYRON_VERSION='L\"$version\"' setup.c setup-res.o -o setup.exe
        chmod -R a+rwX /w"
    cp "$work/windows/setup.exe" "$out/zyron-$version-$target.exe"
    ;;
*)
    echo "Неизвестная система: $target" >&2
    exit 1
    ;;
esac
ls -l "$out"
