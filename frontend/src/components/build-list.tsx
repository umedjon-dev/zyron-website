import { Download } from "lucide-react";
import { formatSize } from "@/lib/format";
import { OS_NAME, archName, downloadUrl } from "@/lib/os";
import type { Build, Os } from "@/lib/types";
import { CopyButton } from "./copy-button";
import { OsIcon } from "./os-icon";

/** Все файлы версии по системам, с контрольными суммами. */
export function BuildList({ builds, systems }: { builds: Build[]; systems: Os[] }) {
  return (
    <ul className="grid gap-3">
      {systems.flatMap((os) =>
        builds
          .filter((build) => build.os === os)
          .map((build) => (
            <li key={build.id} className="flex flex-wrap items-center gap-x-5 gap-y-3 rounded-card bg-tile p-4 sm:px-6">
              <OsIcon os={os} size={28} />
              <div className="min-w-0 flex-1 basis-56">
                <p className="font-semibold">
                  {OS_NAME[os]}, {archName(os, build.arch)}
                </p>
                <p className="text-sm break-all text-soft">{build.filename}</p>
              </div>
              <div className="flex min-w-0 items-center gap-1 text-sm text-soft">
                <span className="font-mono" title={build.sha256}>
                  SHA-256 {build.sha256.slice(0, 10)}…
                </span>
                <CopyButton text={build.sha256} label="Скопировать контрольную сумму" className="hover:bg-line" />
              </div>
              <a href={downloadUrl(build)} className="btn btn-brand btn-small">
                <Download size={18} aria-hidden />
                Скачать, {formatSize(build.size)}
                <span className="sr-only">, {build.filename}</span>
              </a>
            </li>
          )),
      )}
    </ul>
  );
}
