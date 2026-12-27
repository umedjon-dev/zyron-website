import type { Metadata } from "next";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { CodeBlock } from "@/components/code-block";
import { PageHead } from "@/components/page-head";
import { Reveal } from "@/components/reveal";
import { REPO_URL } from "@/lib/site";
import index from "@/../content/examples/index.json";

export const metadata: Metadata = { title: "Примеры", description: "Готовые программы на Zyron с результатом запуска." };

const GROUPS = [
  { id: "basics", title: "Основы" },
  { id: "data", title: "Данные и циклы" },
  { id: "functions", title: "Функции, ошибки и классы" },
  { id: "async", title: "Асинхронность" },
];

const read = (file: string) => readFile(path.join(process.cwd(), "content/examples", file), "utf8");

export default async function ExamplesPage() {
  const examples = await Promise.all(index.map(async (item) => ({ ...item, code: (await read(item.file)).trimEnd() })));
  const helper = (await read("math_utils.zy")).trimEnd();

  return (
    <>
      <PageHead title="Примеры">
        Программы из{" "}
        <a href={`${REPO_URL}/tree/main/examples/execution`} className="underline underline-offset-4 hover:text-ink">
          репозитория языка
        </a>
        . Они лежат и в папке <code className="font-mono text-base text-ink">examples</code> внутри архива с терминалом.
      </PageHead>
      <nav aria-label="Разделы" className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 py-1">
        {GROUPS.map((group) => (
          <a key={group.id} href={`#${group.id}`} className="chip">
            {group.title}
          </a>
        ))}
      </nav>
      {GROUPS.map((group) => (
        <section key={group.id} id={group.id} className="mt-16">
          <h2 className="text-3xl sm:text-4xl">{group.title}</h2>
          <div className="mt-6 grid items-start gap-3 xl:grid-cols-2">
            {examples
              .filter((item) => item.group === group.id)
              .map((item) => (
                <Reveal key={item.file} className="min-w-0">
                  <article className="card p-4 sm:p-6">
                  <h3 className="text-2xl">{item.title}</h3>
                  <p className="mt-1.5 mb-4 text-soft">
                    {item.about}
                    {item.stdin && " В ответ на вопросы введены Ali и 5."}
                  </p>
                  <CodeBlock code={item.code} lang="zyron" title={item.file} />
                  {item.stdin && (
                    <div className="mt-1.5">
                      <CodeBlock code={helper} lang="zyron" title="math_utils.zy" />
                    </div>
                  )}
                  <div className="mt-1.5">
                    <CodeBlock code={item.output} lang="output" />
                  </div>
                  </article>
                </Reveal>
              ))}
          </div>
        </section>
      ))}
    </>
  );
}
