import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { Markdown } from "@/components/markdown";
import { MorphCover, PostCard } from "@/components/post-card";
import { Reveal } from "@/components/reveal";
import { getPost, getPosts } from "@/lib/api";
import { CATEGORY, formatDate } from "@/lib/format";

const load = cache(getPost);

export async function generateMetadata({ params }: PageProps<"/news/[slug]">): Promise<Metadata> {
  const post = await load((await params).slug);
  if (!post) return { title: "Новость не найдена" };
  return {
    title: post.title,
    description: post.summary,
    openGraph: {
      type: "article",
      title: post.title,
      description: post.summary,
      publishedTime: post.published_at,
      images: post.cover ? [`/api/media/${post.cover}`] : undefined,
    },
  };
}

export default async function NewsPost({ params }: PageProps<"/news/[slug]">) {
  const { slug } = await params;
  const [post, recent] = await Promise.all([load(slug), getPosts({ perPage: 4 })]);
  if (!post) notFound();
  const others = recent.items.filter((item) => item.slug !== slug).slice(0, 3);

  return (
    <div>
      <article className="mx-auto max-w-[50rem] pt-8">
        <MorphCover post={post} className="mb-9 aspect-[2/1] rounded-tile" />
        <p className="text-soft">
          <Link href={`/news?category=${post.category}`} className="underline underline-offset-4 hover:text-ink">
            {CATEGORY[post.category].many}
          </Link>
          , <time dateTime={post.published_at}>{formatDate(post.published_at)}</time>
        </p>
        <h1 className="mt-3 text-4xl sm:text-6xl">{post.title}</h1>
        {post.summary && <p className="mt-5 text-xl text-soft">{post.summary}</p>}
        <div className="mt-8">
          <Markdown>{post.body}</Markdown>
        </div>
        {post.release_version && (
          <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-tile art-brand text-white p-6 sm:p-8">
            <p className="text-2xl font-bold tracking-tight">Zyron {post.release_version}</p>
            <Link href={`/download/${post.release_version}`} className="btn btn-coral">
              Скачать эту версию
            </Link>
          </div>
        )}
      </article>
      {others.length > 0 && (
        <section className="mt-20">
          <h2 className="text-3xl sm:text-4xl">Ещё новости</h2>
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {others.map((item, i) => (
              <Reveal key={item.slug} order={i} className="h-full">
                <PostCard post={item} />
              </Reveal>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
