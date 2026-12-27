import type { Metadata } from "next";
import { PostEditor } from "@/components/admin/post-editor";
import { adminGet } from "@/lib/admin-server";
import type { AdminRelease } from "@/lib/types";

export const metadata: Metadata = { title: "Новая новость" };

export default async function NewPost() {
  const releases = await adminGet<AdminRelease[]>("/releases");
  return (
    <>
      <h1 className="mb-7 text-4xl">Новая новость</h1>
      <PostEditor releases={releases.map(({ id, version }) => ({ id, version }))} />
    </>
  );
}
