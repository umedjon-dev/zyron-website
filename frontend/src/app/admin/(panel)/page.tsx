import Link from "next/link";
import { OsIcon } from "@/components/os-icon";
import { adminGet } from "@/lib/admin-server";
import { plural } from "@/lib/format";
import { OS_LIST, OS_NAME } from "@/lib/os";
import type { Stats } from "@/lib/types";

export default async function AdminHome() {
  const stats = await adminGet<Stats>("/stats");
  return (
    <>
      <h1 className="text-4xl">Обзор</h1>
      <div className="mt-7 grid gap-3 md:grid-cols-2">
        <section className="flex flex-col gap-6 rounded-tile bg-sky p-7">
          <div>
            <h2 className="text-2xl">Новости</h2>
            <p className="mt-2 text-lg">
              На сайте {plural(stats.posts_published, "новость", "новости", "новостей")}, {plural(stats.posts_draft, "черновик", "черновика", "черновиков")}
              {stats.posts_scheduled > 0 && `, ждут своей даты: ${stats.posts_scheduled}`}
            </p>
          </div>
          <div className="mt-auto flex flex-wrap gap-2">
            <Link href="/admin/news/new" className="btn btn-ink">
              Написать новость
            </Link>
            <Link href="/admin/news" className="btn bg-white hover:bg-tile">
              Все новости
            </Link>
          </div>
        </section>
        <section className="flex flex-col gap-6 rounded-tile bg-brand text-white p-7">
          <div>
            <h2 className="text-2xl">Версии терминала</h2>
            <p className="mt-2 text-lg">
              На сайте {plural(stats.releases_published, "версия", "версии", "версий")}, {plural(stats.releases_draft, "черновик", "черновика", "черновиков")}
            </p>
          </div>
          <div className="mt-auto flex flex-wrap gap-2">
            <Link href="/admin/releases/new" className="btn btn-coral">
              Выпустить версию
            </Link>
            <Link href="/admin/releases" className="btn bg-white hover:bg-tile">
              Все версии
            </Link>
          </div>
        </section>
      </div>
      <h2 className="mt-12 text-2xl">Загрузки за всё время</h2>
      <ul className="mt-4 grid gap-3 sm:grid-cols-3">
        {OS_LIST.map((os) => (
          <li key={os} className="flex items-center gap-4 rounded-tile bg-tile p-6">
            <OsIcon os={os} size={34} />
            <span className="text-lg">{OS_NAME[os]}</span>
            <span className="ml-auto text-3xl font-bold">{stats.downloads[os].toLocaleString("ru-RU")}</span>
          </li>
        ))}
      </ul>
    </>
  );
}
