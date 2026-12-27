import type { Metadata } from "next";
import { ReleaseEditor } from "@/components/admin/release-editor";
import { adminGet } from "@/lib/admin-server";
import type { AdminPost, AdminRelease } from "@/lib/types";

export const metadata: Metadata = { title: "Версия терминала" };

export default async function EditRelease({ params }: PageProps<"/admin/releases/[id]">) {
  const { id } = await params;
  const [release, posts] = await Promise.all([
    adminGet<AdminRelease>(`/releases/${encodeURIComponent(id)}`),
    adminGet<AdminPost[]>("/posts"),
  ]);
  return (
    <>
      <h1 className="mb-7 text-4xl">Zyron {release.version}</h1>
      <ReleaseEditor key={release.id} release={release} announced={posts.some((post) => post.release_id === release.id)} />
    </>
  );
}
