import type { Metadata } from "next";
import Link from "next/link";
import { Status } from "@/components/admin/ui";
import { ChannelBadge } from "@/components/channel-badge";
import { OsIcon } from "@/components/os-icon";
import { adminGet } from "@/lib/admin-server";
import { formatDate, plural } from "@/lib/format";
import { OS_LIST, OS_NAME } from "@/lib/os";
import type { AdminRelease } from "@/lib/types";

export const metadata: Metadata = { title: "Версии терминала" };

export default async function AdminReleases() {
  const releases = await adminGet<AdminRelease[]>("/releases");
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-4xl">Версии терминала</h1>
        <Link href="/admin/releases/new" className="btn btn-brand">
          Новая версия
        </Link>
      </div>
      {releases.length === 0 && <p className="mt-7 rounded-tile bg-tile p-8">Версий пока нет. Создайте первую и добавьте к ней сборки.</p>}
      <ul className="mt-6 divide-y divide-line">
        {releases.map((release) => {
          const downloads = release.builds.reduce((sum, build) => sum + build.downloads, 0);
          return (
            <li key={release.id} className="relative flex flex-wrap items-center gap-x-5 gap-y-2 py-5">
              <Link href={`/admin/releases/${release.id}`} className="text-xl font-bold after:absolute after:inset-0 hover:underline">
                {release.version}
              </Link>
              <ChannelBadge channel={release.channel} />
              <span className="flex gap-3">
                {OS_LIST.filter((os) => release.builds.some((b) => b.os === os)).map((os) => (
                  <span key={os} title={OS_NAME[os]}>
                    <OsIcon os={os} size={20} />
                    <span className="sr-only">{OS_NAME[os]}</span>
                  </span>
                ))}
              </span>
              <span className="mr-auto text-soft">
                {release.builds.length ? plural(downloads, "загрузка", "загрузки", "загрузок") : "Нет сборок"}, {formatDate(release.published_at ?? release.updated_at)}
              </span>
              <Status published={release.published} publishedAt={null} />
            </li>
          );
        })}
      </ul>
    </>
  );
}
