import re

from sqlalchemy import select
from sqlalchemy.orm import Session

from .models import Post

_LETTERS = dict(zip(
    "абвгдеёжзийклмнопрстуфхцчшщъыьэюяғӣқӯҳҷ",
    ("a b v g d e e zh z i y k l m n o p r s t u f kh ts ch sh shch  y  e yu ya "
     "gh i q u h j").split(" "),
))


def slugify(title: str) -> str:
    text = "".join(_LETTERS.get(ch, ch) for ch in title.lower())
    return re.sub(r"[^a-z0-9]+", "-", text).strip("-")[:100].strip("-") or "post"


def free_slug(db: Session, base: str) -> str:
    slug, number = base, 2
    while db.scalar(select(Post.id).where(Post.slug == slug)):
        slug, number = f"{base}-{number}", number + 1
    return slug
