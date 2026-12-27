import { getPosts } from "@/lib/api";
import { SITE_URL } from "@/lib/site";

const escape = (text: string) =>
  text.replace(/[<>&"']/g, (ch) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" })[ch]!);

export async function GET() {
  const { items } = await getPosts({ perPage: 30 });
  const entries = items.map((post) => {
    const link = `${SITE_URL}/news/${post.slug}`;
    return `<item><title>${escape(post.title)}</title><link>${link}</link><guid>${link}</guid><pubDate>${new Date(post.published_at).toUTCString()}</pubDate><description>${escape(post.summary)}</description></item>`;
  });
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>Новости Zyron</title><link>${SITE_URL}/news</link><description>Новости языка Zyron и новые версии терминала</description><language>ru</language>${entries.join("")}</channel></rss>`,
    { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } },
  );
}
