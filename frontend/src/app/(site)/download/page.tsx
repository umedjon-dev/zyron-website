import type { Metadata } from "next";
import { VersionDetails } from "@/components/version-details";
import { loadReleases } from "@/lib/releases";

export const metadata: Metadata = { title: "Скачать терминал", description: "Все версии терминала Zyron для Windows, macOS и Linux." };

export default async function DownloadPage() {
  const { releases, initial, os } = await loadReleases();
  return initial && <VersionDetails release={initial} releases={releases} os={os} />;
}
