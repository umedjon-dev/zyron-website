"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

type Group = { title: string; pages: { slug: string; title: string }[] };

export function DocsNav({ groups }: { groups: Group[] }) {
  const pathname = usePathname();
  const router = useRouter();
  return (
    <>
      <label className="mb-6 block lg:hidden">
        <span className="sr-only">Раздел документации</span>
        <select value={pathname} onChange={(event) => router.push(event.target.value)} className="field font-medium">
          {groups.map((group) => (
            <optgroup key={group.title} label={group.title}>
              {group.pages.map((page) => (
                <option key={page.slug} value={`/docs/${page.slug}`}>
                  {page.title}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </label>
      <nav aria-label="Документация" className="sticky top-26 hidden max-h-[calc(100vh-7rem)] self-start overflow-y-auto pb-4 lg:block">
        {groups.map((group) => (
          <div key={group.title} className="mb-6">
            <p className="px-4 font-semibold">{group.title}</p>
            <ul className="mt-1.5">
              {group.pages.map((page) => (
                <li key={page.slug}>
                  <Link
                    href={`/docs/${page.slug}`}
                    aria-current={pathname === `/docs/${page.slug}` ? "page" : undefined}
                    className="block rounded-full px-4 py-1.5 text-soft transition-colors duration-300 hover:bg-tile hover:text-ink aria-[current=page]:bg-brand aria-[current=page]:font-medium aria-[current=page]:text-white"
                  >
                    {page.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
    </>
  );
}
