"""Устанавливает собранный терминал, как это сделал бы человек, и проверяет его.

    python3 terminal/check.py папка_со_сборкой

Работает на GitHub Actions: меняет PATH пользователя, на своём компьютере лучше не запускать.
"""

import ctypes
import os
import subprocess
import sys
import tarfile
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
WIN = os.name == "nt"
WORK = Path("проверка zyron").resolve()
report, failed = [], []


def note(name, good, text=""):
    line = f"{'OK' if good else 'ОШИБКА'} {name}: {str(text).strip()}"
    print(line, flush=True)
    report.append(line)
    if not good:
        failed.append(name)


def finish():
    # GitHub показывает не больше десяти заметок на шаг, поэтому весь отчёт в одной.
    text = "\n".join(report).replace("%", "%25").replace("\r", "").replace("\n", "%0A")
    print(f"::{'error' if failed else 'notice'} title=Проверка терминала::{text}", flush=True)
    sys.exit(bool(failed))


def exe():
    return Path(os.environ["LOCALAPPDATA"], "Programs", "zyron", "zyron.exe") if WIN else Path.home() / ".local/bin/zyron"


def windows_setup(file, *arguments):
    """Запускает установщик и нажимает в его окнах «Да» и «ОК». Возвращает тексты окон."""
    u = ctypes.windll.user32
    proto = ctypes.WINFUNCTYPE(ctypes.c_bool, ctypes.c_void_p, ctypes.c_void_p)
    process = subprocess.Popen([str(file), *arguments])
    seen = []

    def text(window):
        buffer = ctypes.create_unicode_buffer(2000)
        u.GetWindowTextW(ctypes.c_void_p(window), buffer, 2000)
        return buffer.value

    def visit(window, _):
        owner = ctypes.c_ulong()
        u.GetWindowThreadProcessId(ctypes.c_void_p(window), ctypes.byref(owner))
        if owner.value == process.pid and u.IsWindowVisible(ctypes.c_void_p(window)):
            parts = []
            u.EnumChildWindows(ctypes.c_void_p(window), proto(lambda c, _: parts.append(text(c)) or True), None)
            message = max(parts, key=len, default="")
            if message not in seen:
                seen.append(message)
            for button in (6, 1, 2):
                if u.GetDlgItem(ctypes.c_void_p(window), button):
                    u.PostMessageW(ctypes.c_void_p(window), 0x111, ctypes.c_void_p(button), None)
                    break
        return True

    for _ in range(60):
        time.sleep(0.5)
        if process.poll() is not None:
            return process.returncode, seen
        u.EnumWindows(proto(visit), None)
    process.kill()
    return None, seen


def user_path():
    import winreg

    with winreg.OpenKey(winreg.HKEY_CURRENT_USER, "Environment") as key:
        return winreg.QueryValueEx(key, "Path")


def items(path):
    return [item for item in path[0].split(";") if item], path[1]


def shell():
    """Команда и окружение нового терминала."""
    if WIN:
        env = dict(os.environ, PATH=os.path.expandvars(user_path()[0]) + ";" + os.environ["SYSTEMROOT"] + "\\System32")
        return lambda line: ["cmd", "/c", line], env
    program = "zsh" if sys.platform == "darwin" else "bash"
    return lambda line: [program, "-ic", line], dict(os.environ, PATH="/usr/bin:/bin:/usr/sbin:/sbin")


CONSOLE = r"""
import ctypes, subprocess, sys
from ctypes import wintypes as w
k = ctypes.windll.kernel32
k.GetStdHandle.restype = ctypes.c_void_p
page = int(sys.argv[1]); k.SetConsoleOutputCP(page); k.SetConsoleCP(page)

class Key(ctypes.Structure):
    _fields_ = [("type", w.WORD), ("down", w.BOOL), ("repeat", w.WORD), ("vk", w.WORD), ("scan", w.WORD), ("char", w.WCHAR), ("state", w.DWORD)]

typed = "Али\r"
keys = (Key * (2 * len(typed)))(*[Key(1, down, 1, 13 if c == "\r" else 0, 0, c, 0) for c in typed for down in (1, 0)])
n = w.DWORD()
k.WriteConsoleInputW(ctypes.c_void_p(k.GetStdHandle(-10)), keys, len(keys), ctypes.byref(n))
subprocess.run(["cmd", "/c", "zyron run hello.zy"])
b = ctypes.create_unicode_buffer(400)
k.ReadConsoleOutputCharacterW(ctypes.c_void_p(k.GetStdHandle(-11)), b, 390, w.DWORD(0), ctypes.byref(n))
open(sys.argv[2], "w", encoding="utf-8").write(" ".join(b.value.split()) + " | " + str(k.GetConsoleOutputCP()))
"""


def main():
    build = next(Path(sys.argv[1]).resolve().iterdir())
    WORK.mkdir()
    if WIN:
        before = user_path()
        code, seen = windows_setup(build)
        note("установка", code == 0 and exe().is_file(), f"{code} {seen}")
        once = user_path()
        code, _ = windows_setup(build)
        note("повторная установка", code == 0 and user_path() == once and once[0].count("zyron") == 1, once)
    else:
        with tarfile.open(build) as archive:
            archive.extractall(WORK, filter="data")
        folder = next(WORK.iterdir())
        env = dict(os.environ, SHELL="/bin/zsh" if sys.platform == "darwin" else "/bin/bash", PATH="/usr/bin:/bin:/usr/sbin:/sbin")
        done = subprocess.run(["sh", "install.sh"], cwd=folder, env=env, capture_output=True, text=True)
        note("установка", done.returncode == 0, done.stdout + done.stderr)

    line, env = shell()

    def zyron(name, arguments, expected, code=0, stdin=b""):
        done = subprocess.run(line("zyron " + arguments), cwd=WORK, env=env, input=stdin, capture_output=True, timeout=60)
        out = done.stdout.decode("utf-8", "replace").replace("\r", "")
        err = done.stderr.decode("utf-8", "replace").replace("\r", "")
        note(name, done.returncode == code and (out if code == 0 else err).strip() == expected, f"код {done.returncode}\n{out}{err}")

    def write(name, text):
        path = WORK / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text, encoding="utf-8")

    write("main.zy", 'show("Привет, Zyron!")\nshow(2 + 3)\n')
    write("hello.zy", 'show("Привет, " + input("Имя: "))\n')
    write("mod.zy", "use lib.a\nuse b\nshow(b.f(21))\n".replace("use lib.a\n", ""))
    write("b.zy", "func f(x):\n    give x * 2\n")
    write("папка/c.zy", 'word = "из папки"\n')
    write("dirs.zy", "use c\nshow(c.word)\n")
    write("new.zy", 'xs = [1, 2]\nxs.append(3)\nxs.remove(0)\nm = {"a": 1}\nm.set("b", 2)\n'
                    "s = {1}\ns.add(5)\nscores: vector[whole] = [90, 85]\nshow(xs, m.get(\"b\"), s.has(5), type(scores))\n")
    write("bad.zy", "show(1 / 0)\n")
    zyron("zyron run main.zy", "run main.zy", "Привет, Zyron!\n5")
    zyron("ввод", "run hello.zy", "Имя: Привет, Али", stdin="Али\r\n".encode())
    zyron("свой модуль", "run mod.zy", "42")
    zyron("модуль из другой папки", "run dirs.zy -I папка", "из папки")
    zyron("новые методы и vector", "run new.zy", "[2, 3] 2 true vector")
    for attempt in (1, 2):
        zyron(f"compile, раз {attempt}", "compile mod.zy -o app.zybc", "")
    zyron("exec", "exec app.zybc", "42")
    done = subprocess.run([str(exe()), "compile", "mod.zy", "-o", "mod.zy"], cwd=WORK, capture_output=True, text=True)
    note("compile не портит исходник", done.returncode == 1 and "Refusing" in done.stderr, done.stderr)
    done = subprocess.run([str(exe()), "run", "bad.zy"], cwd=WORK, capture_output=True, text=True, encoding="utf-8")
    note("ошибка в программе", done.returncode == 1 and "zero" in done.stderr, done.stderr)

    done = subprocess.run([sys.executable, str(ROOT / "frontend/scripts/check-examples.py"), str(exe())], capture_output=True, text=True)
    note("примеры с сайта", done.returncode == 0, (done.stdout + done.stderr)[-3000:])

    if WIN:
        write("console.py", CONSOLE)
        for page in (866, 437, 65001):
            subprocess.run([sys.executable, "console.py", str(page), f"{page}.txt"], cwd=WORK, env=env, timeout=60,
                           creationflags=subprocess.CREATE_NEW_CONSOLE)
            text = (WORK / f"{page}.txt").read_text(encoding="utf-8")
            note(f"русский текст и ввод в консоли {page}", "Привет, Али" in text and text.endswith(f"| {page}"), text)
        code, seen = windows_setup(build, "/uninstall")
        note("удаление", code == 0 and not exe().exists() and items(user_path()) == items(before), f"{seen}\nбыло {before}\nстало {user_path()}")
    finish()


main()
