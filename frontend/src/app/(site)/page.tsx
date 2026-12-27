import { ArrowRight, Download } from "lucide-react";
import { headers } from "next/headers";
import Link from "next/link";
import { ChannelBadge } from "@/components/channel-badge";
import { CodeDemo } from "@/components/code-demo";
import { HeroBolt } from "@/components/hero-bolt";
import { KeywordFlip } from "@/components/keyword-flip";
import { OsIcon } from "@/components/os-icon";
import { PostCard } from "@/components/post-card";
import { Reveal } from "@/components/reveal";
import demos from "@/../content/home-examples.json";
import { getLatestRelease, getPosts, getReleases } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { OS_LIST, OS_NAME, archName, detectOs, downloadUrl, latestFor } from "@/lib/os";

export default async function Home() {
  const [releases, latest, posts, head] = await Promise.all([getReleases(), getLatestRelease(), getPosts({ perPage: 4 }), headers()]);
  const os = detectOs(head.get("user-agent") ?? "");
  const mine = os ? latestFor(releases, os) : undefined;
  const others = releases.filter((release) => release.version !== latest?.version).slice(0, 4);
  const [first, ...rest] = posts.items;

  return (
    <>
      <section className="bleed hero -mt-28 rounded-b-[2.5rem] text-white sm:rounded-b-[4rem]">
        <div className="wrap grid items-center gap-x-10 gap-y-14 pt-36 pb-40 lg:min-h-[52rem] lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:pt-32">
          <div>
            <h1 className="text-[min(9.4vw,5.25rem)] leading-[0.98] font-extrabold tracking-[-0.045em] lg:text-[min(4.9vw,4.75rem)]">
              {["Язык", "программирования", "Zyron"].map((word, i) => (
                <span key={word} className="line-mask">
                  <span className="line-rise" style={{ animationDelay: `${i * 90}ms` }}>
                    {word}{" "}
                  </span>
                </span>
              ))}
            </h1>
            <p className="appear mt-7 max-w-md text-xl text-white/90" style={{ animationDelay: "350ms" }}>
              Отступы как в Python, свои ключевые слова и типы по желанию.
            </p>
            <div className="appear mt-10 flex flex-wrap gap-3" style={{ animationDelay: "450ms" }}>
              {mine && os ? (
                <a href={downloadUrl(mine.build)} className="btn btn-coral min-h-15 px-7 text-lg">
                  <OsIcon os={os} size={20} />
                  Скачать для {OS_NAME[os]}
                </a>
              ) : (
                <Link href="/download" className="btn btn-coral min-h-15 px-7 text-lg">
                  Скачать терминал
                </Link>
              )}
              <Link href="/docs/first-program" className="btn btn-glass min-h-15 px-7 text-lg">
                Первая программа
              </Link>
            </div>
          </div>
          <div className="relative grid place-items-center">
            <HeroBolt className="h-[62rem] max-lg:h-[44rem]" />
            <CodeDemo demos={demos} />
          </div>
        </div>
      </section>

      {latest && (
        <section aria-labelledby="versions" className="relative -mt-24">
          <div className="card appear grid gap-8 p-6 sm:p-10 lg:grid-cols-[minmax(0,4fr)_minmax(0,6fr)]" style={{ animationDelay: "600ms" }}>
            <div className="flex flex-col items-start">
              <ChannelBadge channel={latest.channel} />
              <h2 id="versions" className="mt-4 text-4xl sm:text-5xl">
                Zyron {latest.version}
              </h2>
              <p className="mt-2 text-soft">
                Вышла <time dateTime={latest.published_at}>{formatDate(latest.published_at)}</time>
              </p>
              {latest.summary && <p className="mt-4 max-w-md text-lg">{latest.summary}</p>}
              <Link href="/download" className="group mt-auto inline-flex items-center gap-2 pt-6 font-semibold text-brand">
                <span className="underline-slide">Все версии терминала</span>
                <ArrowRight size={19} aria-hidden className="transition-transform duration-300 ease-smooth group-hover:translate-x-1.5" />
              </Link>
            </div>
            <ul className="grid content-center gap-2.5">
              {OS_LIST.map((item) => {
                const own = latestFor(releases, item);
                const row = "group flex min-h-20 items-center gap-5 rounded-card bg-tile px-5 py-3 transition-colors [&>svg]:shrink-0 duration-300 hover:bg-brand hover:text-white sm:px-6";
                const text = (
                  <>
                    <OsIcon os={item} size={30} />
                    <span className="mr-auto">
                      <span className="block text-xl font-bold">{OS_NAME[item]}</span>
                      <span className="block text-sm leading-snug opacity-75">
                        {own ? `Версия ${own.release.version}, ${archName(item, own.build.arch)}` : item === "windows" ? "Пока через WSL" : "Пока из исходников"}
                      </span>
                    </span>
                  </>
                );
                return (
                  <li key={item}>
                    {own ? (
                      <a href={downloadUrl(own.build)} className={row}>
                        {text}
                        <Download size={22} aria-label="Скачать" className="transition-transform duration-300 ease-smooth group-hover:translate-y-1" />
                      </a>
                    ) : (
                      <Link href={`/docs/install#${item === "windows" ? "windows" : "сборка-из-исходников"}`} className={row}>
                        {text}
                        <ArrowRight size={22} aria-label="Как установить" className="transition-transform duration-300 ease-smooth group-hover:translate-x-1" />
                      </Link>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
          {others.length > 0 && (
            <ul className="mt-3 grid grid-cols-[repeat(auto-fit,minmax(min(100%,17rem),1fr))] gap-3">
              {others.map((release, i) => (
                <li key={release.version}>
                  <Reveal order={i} className="h-full">
                    <Link href={`/download/${release.version}`} className="card card-link flex h-full flex-wrap items-center gap-x-5 gap-y-2 p-6 sm:px-10">
                      <span className="text-2xl font-bold tracking-tight">{release.version}</span>
                      <ChannelBadge channel={release.channel} />
                      <span className="text-soft">{formatDate(release.published_at)}</span>
                    </Link>
                  </Reveal>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <section aria-labelledby="words" className="mt-28 grid items-center gap-10 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]">
        <Reveal>
          <h2 id="words" className="text-4xl sm:text-5xl">
            Знакомо после Python
          </h2>
          <p className="mt-5 max-w-sm text-lg text-soft">Логика та же, слова свои. Наведите на плитку, чтобы увидеть слово из Python.</p>
          <Link href="/docs/keywords" className="btn btn-plain mt-7">
            Все ключевые слова
          </Link>
        </Reveal>
        <KeywordFlip />
      </section>

      {first && (
        <section aria-labelledby="news" className="mt-28">
          <Reveal className="flex items-end justify-between gap-4">
            <h2 id="news" className="text-4xl sm:text-5xl">
              Новости
            </h2>
            <Link href="/news" className="btn btn-plain btn-small">
              Все новости
            </Link>
          </Reveal>
          <Reveal className="mt-8">
            <PostCard post={first} large />
          </Reveal>
          <div className="mt-3 grid gap-3 md:grid-cols-3">
            {rest.map((post, i) => (
              <Reveal key={post.slug} order={i} className="h-full">
                <PostCard post={post} />
              </Reveal>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
