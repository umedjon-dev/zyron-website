import type { Metadata } from "next";
import { PostEditor } from "@/components/admin/post-editor";
import { adminGet } from "@/lib/admin-server";
import type { AdminPost, AdminRelease } from "@/lib/types";

export const metadata: Metadata = { title: "Новость" };

export default async function EditPost({ params }: PageProps<"/admin/news/[id]">) {
  const { id } = await params;
  const [post, releases] = await Promise.all([
    adminGet<AdminPost>(`/posts/${encodeURIComponent(id)}`),
    adminGet<AdminRelease[]>("/releases"),
  ]);
  return (
    <>
      <h1 className="mb-7 text-4xl">Новость</h1>
      <PostEditor key={post.id} post={post} releases={releases.map(({ id, version }) => ({ id, version }))} />
    </>
  );
}
