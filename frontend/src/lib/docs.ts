import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";

export const DOC_GROUPS = [
  {
    title: "Начало",
    pages: [
      { slug: "install", title: "Установка", about: "Windows, macOS, Linux и сборка из исходников" },
      { slug: "first-program", title: "Первая программа", about: "Вывод, переменные, ввод и ошибки" },
      { slug: "terminal", title: "Команды терминала", about: "run, compile, exec и disasm" },
    ],
  },
  {
    title: "Язык",
    pages: [
      { slug: "syntax", title: "Синтаксис", about: "Отступы, имена, комментарии и seal" },
      { slug: "types", title: "Типы", about: "Аннотации, проверка и преобразования" },
      { slug: "operators", title: "Операторы", about: "Арифметика, сравнения, биты и nil" },
      { slug: "control-flow", title: "Условия и циклы", about: "when, cycle, until, stop и skip" },
      { slug: "functions", title: "Функции", about: "func, give, замыкания и обёртки" },
      { slug: "collections", title: "Коллекции", about: "Списки, словари, множества и срезы" },
      { slug: "generators", title: "Генераторы", about: "emit, iter и next" },
      { slug: "classes", title: "Классы", about: "blueprint, методы и наследование" },
      { slug: "errors", title: "Ошибки", about: "attempt, rescue, ensure и trigger" },
      { slug: "modules", title: "Модули", about: "Как разделить программу на файлы" },
      { slug: "async", title: "Асинхронность", about: "Задачи, await и отмена" },
    ],
  },
  {
    title: "Справочник",
    pages: [
      { slug: "keywords", title: "Ключевые слова", about: "Все 30 слов рядом с аналогами из Python" },
      { slug: "builtins", title: "Встроенные функции", about: "12 функций, доступных сразу" },
      { slug: "limits", title: "Чего пока нет", about: "Ограничения версии 0.1 и чем их обойти" },
    ],
  },
];

export const DOCS = DOC_GROUPS.flatMap((group) => group.pages);

export const readDoc = (slug: string) =>
  readFile(path.join(process.cwd(), "content/docs", `${slug}.md`), "utf8");

export async function searchDocs(q: string) {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const pages = await Promise.all(DOCS.map(async (doc) => ({ ...doc, text: await readDoc(doc.slug) })));
  const has = (text: string) => words.every((word) => text.toLowerCase().includes(word));
  return pages
    .filter((doc) => has(`${doc.title} ${doc.about} ${doc.text}`))
    .sort((a, b) => Number(has(`${b.title} ${b.about}`)) - Number(has(`${a.title} ${a.about}`)))
    .map(({ slug, title, about }) => ({ title, summary: about, href: `/docs/${slug}` }));
}
