import type { Metadata } from "next";
import Link from "next/link";
import { Status } from "@/components/admin/ui";
import { adminGet } from "@/lib/admin-server";
import { CATEGORY, formatDate } from "@/lib/format";
import type { AdminPost } from "@/lib/types";

export const metadata: Metadata = { title: "Новости" };

export default async function AdminNews() {
  const posts = await adminGet<AdminPost[]>("/posts");
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-4xl">Новости</h1>
        <Link href="/admin/news/new" className="btn btn-brand">
          Написать новость
        </Link>
      </div>
      {posts.length === 0 && <p className="mt-7 rounded-tile bg-tile p-8">Новостей пока нет. Напишите первую.</p>}
      <ul className="mt-6 divide-y divide-line">
        {posts.map((post) => (
          <li key={post.id} className="relative flex flex-wrap items-center gap-x-5 gap-y-1 py-4">
            <div className="min-w-0 flex-1 basis-72">
              <Link href={`/admin/news/${post.id}`} className="text-lg font-semibold after:absolute after:inset-0 hover:underline">
                {post.title}
              </Link>
              <p className="text-soft">
                {CATEGORY[post.category].one}, {formatDate(post.published_at ?? post.updated_at)}
                {post.pinned && ", закреплена"}
              </p>
            </div>
            <Status published={post.published} publishedAt={post.published_at} />
          </li>
        ))}
      </ul>
    </>
  );
}
