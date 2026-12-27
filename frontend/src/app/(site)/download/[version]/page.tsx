import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { VersionDetails } from "@/components/version-details";
import { getRelease } from "@/lib/api";
import { loadReleases } from "@/lib/releases";

const load = cache(getRelease);

export async function generateMetadata({ params }: PageProps<"/download/[version]">): Promise<Metadata> {
  const release = await load((await params).version);
  return release ? { title: `Zyron ${release.version}`, description: release.summary } : { title: "Версия не найдена" };
}

export default async function ReleasePage({ params }: PageProps<"/download/[version]">) {
  const [release, { releases, os }] = await Promise.all([load((await params).version), loadReleases()]);
  if (!release) notFound();
  return <VersionDetails release={release} releases={releases} os={os} />;
}
