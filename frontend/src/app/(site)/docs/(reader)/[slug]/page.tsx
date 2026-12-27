import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Markdown } from "@/components/markdown";
import { DOCS, readDoc } from "@/lib/docs";
import { headings } from "@/lib/headings";

export const dynamicParams = false;
export const generateStaticParams = () => DOCS.map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: PageProps<"/docs/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const doc = DOCS.find((item) => item.slug === slug);
  return { title: doc?.title, description: doc?.about };
}

export default async function DocPage({ params }: PageProps<"/docs/[slug]">) {
  const { slug } = await params;
  const index = DOCS.findIndex((item) => item.slug === slug);
  if (index < 0) notFound();
  const text = await readDoc(slug);
  const toc = headings(text);
  const [prev, next] = [DOCS[index - 1], DOCS[index + 1]];

  return (
    <div className="grid gap-x-8 xl:grid-cols-[minmax(0,1fr)_13rem]">
      <article className="card min-w-0 p-5 sm:p-10 lg:p-12">
        <h1 className="mb-6 text-4xl sm:text-5xl">{DOCS[index].title}</h1>
        <Markdown>{text}</Markdown>
        <nav aria-label="Соседние разделы" className="mt-14 grid gap-3 sm:grid-cols-2">
          {prev && (
            <Link href={`/docs/${prev.slug}`} className="rounded-card bg-tile p-5 transition-colors duration-300 hover:bg-line">
              <span className="block text-sm text-soft">Назад</span>
              <span className="font-semibold">{prev.title}</span>
            </Link>
          )}
          {next && (
            <Link href={`/docs/${next.slug}`} className="rounded-card bg-brand text-white p-5 transition-colors duration-300 hover:bg-brand-deep sm:col-start-2">
              <span className="block text-sm">Дальше</span>
              <span className="font-semibold">{next.title}</span>
            </Link>
          )}
        </nav>
      </article>
      {toc.length > 1 && (
        <nav aria-label="На этой странице" className="sticky top-26 hidden max-h-[calc(100vh-7rem)] self-start overflow-y-auto text-[0.9375rem] xl:block">
          <p className="font-semibold">На этой странице</p>
          <ul className="mt-3 grid gap-2">
            {toc.map((item) => (
              <li key={item.id}>
                <a href={`#${item.id}`} className="text-soft hover:text-ink">
                  {item.text}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </div>
  );
}
