"""Запускает каждый пример с сайта настоящим Zyron и сравнивает вывод с написанным.

    python3 scripts/check-examples.py путь/к/zyron
"""

import json
import re
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BLOCK = re.compile(r"^```(\w+)([^\n]*)\n(.*?)^```$", re.M | re.S)


def run(command, folder, stdin=""):
    done = subprocess.run(command, cwd=folder, input=stdin, capture_output=True, text=True, timeout=10)
    return done.returncode, (done.stdout + done.stderr).strip()


def main():
    zyron = str(Path(sys.argv[1]).resolve())
    checked, failed = 0, []

    def expect(name, command, folder, output, stdin="", code=0):
        nonlocal checked
        checked += 1
        actual = run(command, folder, stdin)
        if actual != (code, output.strip()):
            failed.append(f"{name}\n  ожидали: {(code, output.strip())}\n  получили: {actual}")

    pages = sorted((ROOT / "content/docs").glob("*.md")) + sorted((ROOT.parent / "backend/seed/posts").glob("*.md"))
    for page in pages:
        blocks = [m.groups() for m in BLOCK.finditer(page.read_text(encoding="utf-8"))]
        with tempfile.TemporaryDirectory() as folder:
            for i, (lang, meta, code) in enumerate(blocks):
                if lang != "zyron":
                    continue
                file = re.search(r"file=(\S+)", meta)
                if file:
                    Path(folder, file[1]).write_text(code, encoding="utf-8")
                    continue
                name = f"{page.name}, блок {i + 1}"
                if i + 1 == len(blocks) or blocks[i + 1][0] != "output":
                    failed.append(f"{name}: после примера нет блока output")
                    continue
                stdin = re.search(r'stdin="([^"]*)"', meta)
                Path(folder, "main.zy").write_text(code, encoding="utf-8")
                expect(name, [zyron, "run", "main.zy"], folder, blocks[i + 1][2],
                       stdin[1].replace("\\n", "\n") if stdin else "", int("error" in meta))

    with tempfile.TemporaryDirectory() as folder:
        for item in json.loads((ROOT / "content/home-examples.json").read_text(encoding="utf-8")):
            Path(folder, "main.zy").write_text(item["code"] + "\n", encoding="utf-8")
            expect(f"главная, {item['title']}", [zyron, "run", "main.zy"], folder, item["output"])
        examples = ROOT / "content/examples"
        for item in json.loads((examples / "index.json").read_text(encoding="utf-8")):
            expect(item["file"], [zyron, "run", str(examples / item["file"])], folder, item["output"], item.get("stdin", ""))

    print(f"Проверено примеров: {checked}, с ошибками: {len(failed)}")
    print("\n".join(failed))
    sys.exit(bool(failed))


if __name__ == "__main__":
    main()
