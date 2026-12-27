import "server-only";
import { BACKEND_URL } from "./backend";
import type { Post, PostPage, Release, SearchHit } from "./types";


/** Данные всегда свежие: публикация в админке видна на сайте сразу. */
async function get<T>(path: string): Promise<T | null> {
  const res = await fetch(`${BACKEND_URL}/api${path}`, { cache: "no-store" });
  if (res.status === 404 || res.status === 422) return null;
  if (!res.ok) throw new Error(`API ${path}: ${res.status}`);
  return res.json();
}

export const getPosts = async (params: { category?: string; page?: number; perPage?: number } = {}) => {
  const query = new URLSearchParams({ page: String(params.page ?? 1), per_page: String(params.perPage ?? 12) });
  if (params.category) query.set("category", params.category);
  return (await get<PostPage>(`/posts?${query}`)) ?? { items: [], total: 0 };
};

export const getPost = (slug: string) => get<Post>(`/posts/${encodeURIComponent(slug)}`);
export const getReleases = async () => (await get<Release[]>("/releases")) ?? [];
export const getLatestRelease = () => get<Release>("/releases/latest");
export const getRelease = (version: string) => get<Release>(`/releases/${encodeURIComponent(version)}`);
export const searchSite = async (q: string) =>
  (await get<SearchHit[]>(`/search?q=${encodeURIComponent(q)}`)) ?? [];
