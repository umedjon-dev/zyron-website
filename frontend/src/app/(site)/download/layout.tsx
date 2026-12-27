import { PageHead } from "@/components/page-head";
import { VersionList } from "@/components/version-list";
import { loadReleases } from "@/lib/releases";
import { REPO_URL } from "@/lib/site";

export default async function DownloadLayout({ children }: { children: React.ReactNode }) {
  const { releases, latest, initial } = await loadReleases();
  return (
    <>
      <PageHead title="Скачать терминал">Выберите версию и файл для своей системы.</PageHead>
      {initial ? (
        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-3 lg:grid-cols-[21rem_minmax(0,1fr)]">
          <VersionList
            items={releases.map(({ version, channel, published_at }) => ({ version, channel, published_at }))}
            initial={initial.version}
            recommended={latest?.version}
          />
          {children}
        </div>
      ) : (
        <p className="card max-w-2xl p-8">
          Готовых сборок пока нет. Zyron можно{" "}
          <a href={REPO_URL} className="underline">
            собрать из исходников
          </a>
          .
        </p>
      )}
    </>
  );
}
