import Link from "next/link";
import { REPO_URL } from "@/lib/site";
import { Logo, Wordmark } from "./logo";
import { Reveal } from "./reveal";

const LINKS = [
  { href: "/about", label: "О языке" },
  { href: "/docs/install", label: "Установка" },
  { href: "/docs/keywords", label: "Ключевые слова" },
  { href: REPO_URL, label: "GitHub" },
];

export function Footer() {
  return (
    <footer className="mt-28 overflow-hidden rounded-t-[2.5rem] bg-night text-white sm:rounded-t-[4rem]">
      <div className="wrap pt-14 sm:pt-20">
        <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-6">
          <Link href="/" aria-label="Zyron, главная">
            <Logo onDark />
          </Link>
          <ul className="flex flex-wrap gap-x-7 gap-y-3">
            {LINKS.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="underline-slide text-white/75 transition-colors hover:text-white">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <Reveal className="mt-14 sm:mt-20">
          <Wordmark className="-mb-[4%] w-full stroke-brand" />
        </Reveal>
      </div>
    </footer>
  );
}
