import type { MetadataRoute } from "next";
import { getPosts, getReleases } from "@/lib/api";
import { DOCS } from "@/lib/docs";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [posts, releases] = await Promise.all([getPosts({ perPage: 100 }), getReleases()]);
  return [
    ...["", "/about", "/download", "/docs", "/examples", "/news"].map((path) => ({ url: SITE_URL + path })),
    ...DOCS.map((doc) => ({ url: `${SITE_URL}/docs/${doc.slug}` })),
    ...releases.map((r) => ({ url: `${SITE_URL}/download/${r.version}`, lastModified: r.published_at })),
    ...posts.items.map((p) => ({ url: `${SITE_URL}/news/${p.slug}`, lastModified: p.published_at })),
  ];
}
