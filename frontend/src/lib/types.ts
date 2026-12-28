export type Os = "windows" | "macos" | "linux";
export type Arch = "x64" | "arm64" | "universal";
export type Category = "news" | "update" | "release";
export type Channel = "stable" | "beta";

export type Build = {
  id: number;
  os: Os;
  arch: Arch;
  package: string;
  filename: string;
  size: number;
  sha256: string;
};

export type Release = {
  version: string;
  channel: Channel;
  summary: string;
  notes: string;
  published_at: string;
  builds: Build[];
};

export type PostCard = {
  slug: string;
  title: string;
  summary: string;
  category: Category;
  cover: string | null;
  pinned: boolean;
  published_at: string;
};

export type Post = PostCard & { body: string; updated_at: string; release_version: string | null };
export type PostPage = { items: PostCard[]; total: number };
export type SearchHit = { kind: "post" | "release"; title: string; summary: string; href: string };

export type AdminBuild = Build & { downloads: number; created_at: string };

export type AdminRelease = Omit<Release, "published_at" | "builds"> & {
  id: number;
  published: boolean;
  published_at: string | null;
  updated_at: string;
  builds: AdminBuild[];
};

export type AdminPost = Omit<PostCard, "published_at"> & {
  id: number;
  body: string;
  published: boolean;
  published_at: string | null;
  updated_at: string;
  release_id: number | null;
};

export type AdminUser = { id: number; username: string; is_super: boolean; created_at: string };

export type Stats = {
  posts_published: number;
  posts_scheduled: number;
  posts_draft: number;
  releases_published: number;
  releases_draft: number;
  downloads: Record<Os, number>;
};
