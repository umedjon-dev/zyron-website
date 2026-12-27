import Link from "next/link";
import { ViewTransition } from "react";
import { CATEGORY, formatDate } from "@/lib/format";
import type { PostCard as Post } from "@/lib/types";
import { NewsArt } from "./news-art";

export function PostCover({ post, className = "" }: { post: Pick<Post, "cover" | "category">; className?: string }) {
  return post.cover ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={`/api/media/${post.cover}`} alt="" className={`w-full object-cover ${className}`} />
  ) : (
    <NewsArt category={post.category} className={className} />
  );
}

/** Обложка карточки при переходе вырастает в обложку статьи: у них одно имя. */
export const MorphCover = ({ post, className }: { post: Post; className?: string }) => (
  <ViewTransition name={`cover-${post.slug}`} share="morph" default="none">
    <div className={`overflow-hidden ${className}`}>
      <PostCover post={post} className="cover size-full" />
    </div>
  </ViewTransition>
);

export function PostCard({ post, large = false }: { post: Post; large?: boolean }) {
  return (
    <article className={`card card-link group relative flex h-full flex-col p-2.5 ${large ? "lg:flex-row" : ""}`}>
      <MorphCover post={post} className={`rounded-[1.25rem] ${large ? "aspect-[16/9] lg:aspect-auto lg:min-h-80 lg:flex-1" : "aspect-[16/9]"}`} />
      <div className={`p-4 sm:p-5 ${large ? "lg:flex lg:flex-1 lg:flex-col lg:justify-center lg:p-10" : ""}`}>
        <p className="text-sm text-soft">
          {CATEGORY[post.category].one}, <time dateTime={post.published_at}>{formatDate(post.published_at)}</time>
        </p>
        <h3 className={`mt-2 ${large ? "text-2xl sm:text-4xl" : "text-xl"}`}>
          <Link href={`/news/${post.slug}`} className="after:absolute after:inset-0 after:rounded-tile">
            {post.title}
          </Link>
        </h3>
        {post.summary && <p className={`mt-3 text-soft ${large ? "text-lg" : ""}`}>{post.summary}</p>}
      </div>
    </article>
  );
}
