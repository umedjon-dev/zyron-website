import type { Metadata } from "next";
import Link from "next/link";
import { HeroBolt } from "@/components/hero-bolt";
import { Reveal } from "@/components/reveal";
import { REPO_URL } from "@/lib/site";

export const metadata: Metadata = { title: "О языке", description: "Зачем создан Zyron, как он устроен внутри и кто его делает." };

const PIPELINE = [
  { name: "Лексер", text: "Делит текст на слова, числа и знаки, следит за отступами." },
  { name: "Парсер", text: "Собирает из них дерево программы." },
  { name: "Анализатор", text: "Находит неизвестные имена и неподходящие типы ещё до запуска." },
  { name: "Компилятор", text: "Переводит дерево в байт-код .zybc." },
  { name: "Виртуальная машина", text: "Проверяет байт-код и выполняет его." },
];

const AVATAR = ["bg-brand text-white", "bg-haze", "bg-coral", "bg-night text-white"];

const TEAM = [
  { name: "Zaynab", role: "Руководит командой. Парсер, итераторы и генераторы" },
  { name: "Yusuf", role: "Компилятор, байт-код, виртуальная машина и модули" },
  { name: "Yahyo", role: "Значения, типы данных и их проверка" },
  { name: "Ibrohim", role: "Память и сборщик мусора" },
  { name: "Firuz", role: "Коллекции и лексер" },
  { name: "Behruz", role: "Функции, области видимости и замыкания" },
  { name: "Umed", role: "Дерево программы, классы и наследование" },
  { name: "Ziyodullo", role: "Метаклассы, ошибки и диагностика" },
  { name: "Nozim", role: "Конкурентность, сборка и тесты" },
  { name: "Shohrux", role: "Асинхронность и планировщик задач" },
];

export default function AboutPage() {
  return (
    <div className="grid gap-28">
      <section className="bleed hero -mt-28 rounded-b-[2.5rem] text-white sm:rounded-b-[4rem]">
        <div className="wrap relative pt-40 pb-20 sm:pt-48 sm:pb-28">
          <HeroBolt className="-top-20 right-0 h-[52rem] opacity-90 max-lg:opacity-20" />
          <div className="relative max-w-3xl">
            <h1 className="text-[min(11vw,5rem)] leading-none font-extrabold tracking-[-0.045em]">
              <span className="line-mask">
                <span className="line-rise">О языке Zyron</span>
              </span>
            </h1>
            <p className="appear mt-7 text-xl leading-relaxed sm:text-2xl lg:max-w-[36rem]">
              Zyron — учебный язык, который команда пишет с нуля на C17. Поведением он похож на Python, но не использует его: у
              Zyron свои компилятор, байт-код и виртуальная машина.
            </p>
            <div className="mt-8 flex flex-wrap gap-2.5">
              <Link href="/docs/first-program" className="btn btn-coral">
                Написать программу
              </Link>
              <a href={REPO_URL} className="btn btn-glass">
                Исходный код
              </a>
          </div>
        </div>
        </div>
      </section>

      <section>
        <h2 className="text-4xl sm:text-5xl">Что происходит при запуске</h2>
        <p className="mt-4 max-w-2xl text-soft">Команда zyron run проводит файл через пять шагов.</p>
        <Reveal className="relative mt-10">
          <span aria-hidden className="track absolute top-6 right-[18%] left-6 hidden h-1 rounded-full bg-haze lg:block" />
          <ol className="relative grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-5">
            {PIPELINE.map((step, i) => (
              <li key={step.name}>
                <span aria-hidden className={`grid size-12 place-items-center rounded-full text-lg font-bold ring-8 ring-paper ${i === PIPELINE.length - 1 ? "bg-coral" : "bg-brand text-white"}`}>
                  {i + 1}
                </span>
                <h3 className="mt-5 text-xl">{step.name}</h3>
                <p className="mt-2 text-soft">{step.text}</p>
              </li>
            ))}
          </ol>
        </Reveal>
      </section>

      <section>
        <h2 className="text-4xl sm:text-5xl">На каком этапе проект</h2>
        <div className="mt-7 grid gap-3 lg:grid-cols-2">
          <Reveal className="art-haze rounded-tile p-7 sm:p-10">
            <h3 className="text-2xl">Уже работает</h3>
            <ul className="mt-4 grid list-disc gap-2 pl-5">
              <li>Переменные, проверка типов, условия и циклы</li>
              <li>Функции, замыкания и генераторы</li>
              <li>Списки, словари, кортежи, множества и срезы</li>
              <li>Классы, наследование и метаклассы</li>
              <li>Обработка ошибок и модули</li>
              <li>Асинхронные задачи с отменой</li>
            </ul>
          </Reveal>
          <Reveal order={1} className="art-coral rounded-tile p-7 sm:p-10">
            <h3 className="text-2xl">Ещё впереди</h3>
            <ul className="mt-4 grid list-disc gap-2 pl-5">
              <li>Асинхронный ввод и вывод</li>
              <li>Операторы ?. и ??=</li>
              <li>Тип результата функции</li>
              <li>Методы коллекций</li>
              <li>Сборка для Windows</li>
            </ul>
            <Link href="/docs/limits" className="mt-5 inline-block underline underline-offset-4">
              Полный список ограничений
            </Link>
          </Reveal>
        </div>
      </section>

      <section>
        <h2 className="text-4xl sm:text-5xl">Команда</h2>
        <ul className="mt-8 grid gap-3 sm:grid-cols-2">
          {TEAM.map((person, i) => (
            <li key={person.name}>
              <Reveal order={i % 2} className="h-full">
                <div className="card flex h-full items-center gap-5 p-5">
                  <span aria-hidden className={`grid size-14 shrink-0 place-items-center rounded-full text-xl font-bold ${AVATAR[i % 4]}`}>
                    {person.name[0]}
                  </span>
                  <div>
                    <p className="text-xl font-bold">{person.name}</p>
                    <p className="text-soft">{person.role}</p>
                  </div>
                </div>
              </Reveal>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
