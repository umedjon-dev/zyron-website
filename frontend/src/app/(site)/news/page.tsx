import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHead } from "@/components/page-head";
import { PostCard } from "@/components/post-card";
import { Reveal } from "@/components/reveal";
import { getPosts } from "@/lib/api";
import { CATEGORY } from "@/lib/format";
import type { Category } from "@/lib/types";

export const metadata: Metadata = { title: "Новости", description: "Новости языка Zyron, обновления и новые версии терминала." };

const PER_PAGE = 12;

export default async function NewsPage({ searchParams }: PageProps<"/news">) {
  const query = await searchParams;
  const category = typeof query.category === "string" && query.category in CATEGORY ? (query.category as Category) : undefined;
  const page = Math.max(1, Math.trunc(Number(query.page)) || 1);
  const { items, total } = await getPosts({ category, page, perPage: PER_PAGE });
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));
  if (page > pages) notFound();

  const url = (params: { category?: string; page?: number }) => {
    const next = new URLSearchParams();
    if (params.category) next.set("category", params.category);
    if (params.page && params.page > 1) next.set("page", String(params.page));
    return next.size ? `/news?${next}` : "/news";
  };

  return (
    <>
      <PageHead title="Новости" />
      <nav aria-label="Рубрики" className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 py-1">
        <Link href="/news" aria-current={category ? undefined : "page"} className="chip">
          Все
        </Link>
        {(Object.keys(CATEGORY) as Category[]).map((key) => (
          <Link key={key} href={url({ category: key })} aria-current={category === key ? "page" : undefined} className="chip">
            {CATEGORY[key].many}
          </Link>
        ))}
        <a href="/news/rss.xml" className="chip ml-auto">
          RSS
        </a>
      </nav>
      {items.length ? (
        <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((post, i) => (
            <Reveal key={post.slug} order={i % 3} className={`h-full ${i ? "" : "sm:col-span-2 lg:col-span-3"}`}>
              <PostCard post={post} large={!i} />
            </Reveal>
          ))}
        </div>
      ) : (
        <p className="mt-8 card p-8">В этой рубрике пока нет записей.</p>
      )}
      {pages > 1 && (
        <nav aria-label="Страницы" className="mt-12 flex items-center gap-4">
          {page > 1 && (
            <Link href={url({ category, page: page - 1 })} className="btn btn-plain">
              Новее
            </Link>
          )}
          <span className="text-soft">
            Страница {page} из {pages}
          </span>
          {page < pages && (
            <Link href={url({ category, page: page + 1 })} className="btn btn-plain">
              Старше
            </Link>
          )}
        </nav>
      )}
    </>
  );
}
