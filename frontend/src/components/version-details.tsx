import Link from "next/link";
import { formatDate } from "@/lib/format";
import { OS_LIST, OS_NAME, latestFor } from "@/lib/os";
import type { Os, Release } from "@/lib/types";
import { BuildList } from "./build-list";
import { ChannelBadge } from "./channel-badge";
import { Markdown } from "./markdown";

export function VersionDetails({ release, releases, os }: { release: Release; releases: Release[]; os: Os | null }) {
  const systems = [...OS_LIST].sort((a, b) => Number(b === os) - Number(a === os));
  const missing = systems.filter((item) => !release.builds.some((build) => build.os === item));
  const own = os && missing.includes(os) ? latestFor(releases, os) : undefined;

  return (
    <section aria-labelledby="selected" className="card min-w-0 p-6 sm:p-10">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <h2 id="selected" className="text-4xl">
          Zyron {release.version}
        </h2>
        <ChannelBadge channel={release.channel} />
        <time dateTime={release.published_at} className="text-soft">
          {formatDate(release.published_at)}
        </time>
      </div>
      {release.summary && <p className="mt-4 text-lg">{release.summary}</p>}
      <div className="mt-7">
        <BuildList builds={release.builds} systems={systems} />
      </div>
      {missing.length > 0 && (
        <p className="mt-5 text-soft">
          В этой версии нет сборки для {missing.map((item) => OS_NAME[item]).join(" и ")}.{" "}
          {own && (
            <>
              Для {OS_NAME[os!]} подойдёт{" "}
              <Link href={`/download/${own.release.version}`} scroll={false} className="text-ink underline underline-offset-4">
                версия {own.release.version}
              </Link>
              .{" "}
            </>
          )}
          {missing.includes("windows") && "В Windows работает сборка для Linux через WSL."}
        </p>
      )}
      <Link href="/docs/install" className="btn btn-plain mt-6">
        Как установить
      </Link>
      {release.notes && (
        <div className="mt-10">
          <Markdown>{release.notes}</Markdown>
        </div>
      )}
    </section>
  );
}
