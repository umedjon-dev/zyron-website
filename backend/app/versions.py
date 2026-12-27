import re

_VERSION = re.compile(r"(\d{1,6})\.(\d{1,6})(?:\.(\d{1,6}))?(?:-([0-9A-Za-z]+(?:\.[0-9A-Za-z]+)*))?")


def parse_version(value: str):
    """Ключ сортировки по правилам SemVer: 0.10.0 новее 0.9.0, а 1.0.0 новее 1.0.0-beta."""
    match = _VERSION.fullmatch(value)
    if not match:
        raise ValueError("Версия должна выглядеть как 0.2.0 или 0.2.0-beta.1")
    major, minor, patch, pre = match.groups()
    # Числовые части сравниваются как числа и стоят раньше буквенных.
    tail = tuple((0, int(p), "") if p.isdecimal() else (1, 0, p) for p in pre.split(".")) if pre else ()
    return int(major), int(minor), int(patch or 0), pre is None, tail


def latest(releases):
    """Последняя версия — старшая стабильная. Пока стабильных нет, берём старшую бету."""
    ordered = sorted(releases, key=lambda r: parse_version(r.version), reverse=True)
    return next((r for r in ordered if r.channel == "stable"), ordered[0] if ordered else None)
