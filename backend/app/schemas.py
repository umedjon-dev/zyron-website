import re
from datetime import datetime
from typing import Annotated, Literal

from pydantic import AwareDatetime, BaseModel, ConfigDict, Field, StringConstraints, field_validator

from .versions import parse_version

Os = Literal["windows", "macos", "linux"]
Arch = Literal["x64", "arm64", "universal"]
Channel = Literal["stable", "beta"]
Category = Literal["news", "update", "release"]
Trimmed = Annotated[str, StringConstraints(strip_whitespace=True)]


class Model(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class BuildOut(Model):
    id: int
    os: Os
    arch: Arch
    package: str
    filename: str
    size: int
    sha256: str


class AdminBuildOut(BuildOut):
    downloads: int
    created_at: datetime


class ReleaseOut(Model):
    version: str
    channel: Channel
    summary: str
    notes: str
    published_at: datetime
    builds: list[BuildOut]


class AdminReleaseOut(Model):
    id: int
    version: str
    channel: Channel
    summary: str
    notes: str
    published: bool
    published_at: datetime | None
    updated_at: datetime
    builds: list[AdminBuildOut]


class ReleaseIn(BaseModel):
    version: Trimmed
    channel: Channel = "stable"
    summary: Trimmed = Field("", max_length=300)
    notes: str = Field("", max_length=100_000)

    @field_validator("version")
    @classmethod
    def _version(cls, value: str) -> str:
        value = value.removeprefix("v")
        parse_version(value)
        return value


class PublishIn(BaseModel):
    announce: bool = False


class PostCard(Model):
    slug: str
    title: str
    summary: str
    category: Category
    cover: str | None
    pinned: bool
    published_at: datetime


class PostOut(PostCard):
    body: str
    updated_at: datetime
    release_version: str | None = None


class PostPage(BaseModel):
    items: list[PostCard]
    total: int


class AdminPostOut(Model):
    id: int
    slug: str
    title: str
    summary: str
    body: str
    category: Category
    cover: str | None
    pinned: bool
    published: bool
    published_at: datetime | None
    updated_at: datetime
    release_id: int | None


class PostIn(BaseModel):
    title: Annotated[Trimmed, Field(min_length=1, max_length=160)]
    slug: Trimmed = Field("", max_length=120)
    summary: Trimmed = Field("", max_length=300)
    body: str = Field("", max_length=200_000)
    category: Category = "news"
    cover: str | None = Field(None, pattern=r"^[0-9a-f]{32}\.(png|jpg|webp|gif)$")
    pinned: bool = False
    published: bool = False
    published_at: AwareDatetime | None = None
    release_id: int | None = None

    @field_validator("slug")
    @classmethod
    def _slug(cls, value: str) -> str:
        if value and not re.fullmatch(r"[a-z0-9]+(-[a-z0-9]+)*", value):
            raise ValueError("Адрес: только латинские буквы, цифры и дефис")
        return value


class LoginIn(BaseModel):
    username: Trimmed
    password: str = Field(max_length=200)


class UserIn(BaseModel):
    username: Annotated[Trimmed, Field(pattern=r"^[a-zA-Z0-9_.-]{3,40}$")]
    password: str = Field(min_length=10, max_length=200)


class PasswordIn(BaseModel):
    current: str = Field(max_length=200)
    new: str = Field(min_length=10, max_length=200)


class UserOut(Model):
    id: int
    username: str
    is_super: bool
    created_at: datetime


class SearchHit(BaseModel):
    kind: Literal["post", "release"]
    title: str
    summary: str
    href: str


class Stats(BaseModel):
    posts_published: int
    posts_scheduled: int
    posts_draft: int
    releases_published: int
    releases_draft: int
    downloads: dict[Os, int]
