import type { Metadata } from "next";
import { ReleaseEditor } from "@/components/admin/release-editor";

export const metadata: Metadata = { title: "Новая версия" };

export default function NewRelease() {
  return (
    <>
      <h1 className="mb-7 text-4xl">Новая версия</h1>
      <ReleaseEditor />
    </>
  );
}
