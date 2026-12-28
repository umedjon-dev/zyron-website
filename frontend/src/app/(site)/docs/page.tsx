import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/page-head";
import { Reveal } from "@/components/reveal";
import { DOC_GROUPS } from "@/lib/docs";

export const metadata: Metadata = { title: "Документация", description: "Установка Zyron, синтаксис языка и справочник." };

export default function DocsPage() {
  return (
    <>
      <PageHead title="Документация">
        Все примеры проверены на терминале Zyron 0.2.0-beta.1: код можно скопировать и запустить, вывод будет таким же.
      </PageHead>
      <div className="grid gap-16">
        {DOC_GROUPS.map((group, i) => (
          <section key={group.title}>
            <h2 className="text-3xl sm:text-4xl">{group.title}</h2>
            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {group.pages.map((page, n) => (
                <Reveal key={page.slug} order={n % 3} className="h-full">
                  <Link href={`/docs/${page.slug}`} className={`card card-link group flex h-full items-center gap-5 p-6 ${i ? "" : "art-brand text-white sm:p-8"}`}>
                    <span className="mr-auto">
                      <span className="block text-xl font-bold tracking-tight">{page.title}</span>
                      <span className={`mt-1.5 block ${i ? "text-soft" : "text-white/85"}`}>{page.about}</span>
                    </span>
                    <ArrowRight size={22} aria-hidden className="shrink-0 transition-transform duration-500 ease-smooth group-hover:translate-x-1.5" />
                  </Link>
                </Reveal>
              ))}
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
