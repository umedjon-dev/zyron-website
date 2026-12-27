import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/page-head";
import { SearchForm } from "@/components/search-form";
import { searchSite } from "@/lib/api";
import { searchDocs } from "@/lib/docs";
import { plural } from "@/lib/format";

export const metadata: Metadata = { title: "Поиск", robots: { index: false } };

export default async function SearchPage({ searchParams }: PageProps<"/search">) {
  const raw = (await searchParams).q;
  const q = (typeof raw === "string" ? raw : "").trim().slice(0, 100);
  const [docs, hits] = q.length >= 2 ? await Promise.all([searchDocs(q), searchSite(q)]) : [[], []];
  const groups = [
    { title: "Документация", items: docs },
    { title: "Версии терминала", items: hits.filter((hit) => hit.kind === "release") },
    { title: "Новости", items: hits.filter((hit) => hit.kind === "post") },
  ].filter((group) => group.items.length);
  const total = docs.length + hits.length;

  return (
    <div className="mx-auto max-w-[46rem]">
      <PageHead title="Поиск" />
      <div>
        <SearchForm key={q} id="search-page" defaultValue={q} autoFocus={!q} />
      </div>
      {q.length >= 2 && (
        <p className="mt-6 text-soft" role="status">
          {total ? `По запросу «${q}»: ${plural(total, "результат", "результата", "результатов")}` : `По запросу «${q}» ничего нет. Попробуйте другое слово или откройте `}
          {!total && (
            <Link href="/docs" className="underline underline-offset-4">
              документацию
            </Link>
          )}
        </p>
      )}
      {groups.map((group) => (
        <section key={group.title} className="mt-9">
          <h2 className="text-2xl">{group.title}</h2>
          <ul className="mt-4 grid gap-2.5">
            {group.items.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="card card-link block p-5">
                  <span className="text-lg font-semibold">{item.title}</span>
                  <span className="block text-soft">{item.summary}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
