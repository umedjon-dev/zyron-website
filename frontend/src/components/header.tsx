"use client";

import { Menu, Search, X } from "lucide-react";
import Form from "next/form";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState } from "react";
import { NAV } from "@/lib/site";
import { Logo } from "./logo";

export function Header() {
  const pathname = usePathname();
  // Меню помнит, на какой странице его открыли, и само закрывается после перехода.
  const [menuOn, setMenuOn] = useState<string | null>(null);
  const [searching, setSearching] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const menu = menuOn === pathname && !searching;
  const current = (href: string) => (pathname === href || pathname.startsWith(`${href}/`) ? "page" : undefined);

  const openSearch = () => {
    setSearching(true);
    // Поле станет доступно для фокуса только после того, как с формы снимется inert.
    requestAnimationFrame(() => input.current?.focus());
  };
  const closeSearch = () => {
    setSearching(false);
    if (input.current) input.current.value = "";
    requestAnimationFrame(() => opener.current?.focus());
  };

  return (
    <header className="site-header wrap sticky top-3 z-20 h-16">
      <div className={`rounded-[2rem] shadow-soft backdrop-blur-xl transition-colors duration-300 ${menu ? "bg-white" : "bg-white/85"}`}>
        <div className="relative flex h-16 items-center gap-1 pr-2.5 pl-3 sm:gap-2 sm:pl-6">
          <Link href="/" aria-label="Zyron, главная" className="mr-auto flex shrink-0 rounded-xl lg:mr-6">
            <Logo />
          </Link>

          <div className="flex items-center lg:relative lg:h-11 lg:flex-1 lg:justify-end">
            <nav
              aria-label="Основное меню"
              inert={searching}
              className={`mr-1 hidden items-center transition duration-300 ease-smooth lg:flex ${searching ? "-translate-x-10 opacity-0" : ""}`}
            >
              {NAV.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={current(item.href)}
                  className="rounded-full px-4 py-2.5 font-medium transition-colors duration-300 hover:bg-tile aria-[current=page]:bg-tile aria-[current=page]:text-brand"
                >
                  {item.label}
                </Link>
              ))}
            </nav>
            <button
              ref={opener}
              type="button"
              aria-label="Поиск"
              aria-expanded={searching}
              aria-controls="header-search"
              onClick={openSearch}
              className="grid size-11 shrink-0 place-items-center rounded-full transition-colors duration-300 hover:bg-tile"
            >
              <Search size={21} aria-hidden />
            </button>
            <Form
              id="header-search"
              action="/search"
              role="search"
              inert={!searching}
              onSubmit={() => setSearching(false)}
              onKeyDown={(event) => event.key === "Escape" && closeSearch()}
              onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget) && !input.current?.value) setSearching(false);
              }}
              className={`search-grow absolute inset-x-2.5 inset-y-2.5 z-10 lg:inset-0 ${searching ? "is-open" : ""}`}
            >
              <Search size={21} aria-hidden className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-brand" />
              <input
                ref={input}
                name="q"
                type="search"
                required
                minLength={2}
                maxLength={100}
                autoComplete="off"
                enterKeyHint="search"
                aria-label="Поиск по сайту"
                placeholder="Что найти?"
                className="size-full rounded-full bg-tile pr-13 pl-12 text-lg outline-none placeholder:text-soft"
              />
              <button type="button" aria-label="Закрыть поиск" onClick={closeSearch} className="absolute top-0 right-0 grid size-11 place-items-center rounded-full transition-colors duration-300 hover:bg-line">
                <X size={21} aria-hidden />
              </button>
            </Form>
          </div>

          <Link href="/download" className="btn btn-brand min-h-11 shrink-0 px-4 text-base max-[359px]:hidden sm:px-5">
            Скачать
          </Link>
          <button
            type="button"
            aria-expanded={menu}
            aria-controls="mobile-menu"
            aria-label={menu ? "Закрыть меню" : "Открыть меню"}
            onClick={() => setMenuOn(menu ? null : pathname)}
            className="grid size-11 shrink-0 place-items-center rounded-full bg-tile lg:hidden"
          >
            {menu ? <X size={21} /> : <Menu size={21} />}
          </button>
        </div>

        <div id="mobile-menu" inert={!menu} className={`grid transition-[grid-template-rows] duration-400 ease-smooth lg:hidden ${menu ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
          <nav aria-label="Основное меню" className="overflow-hidden">
            <div className="grid px-3 pt-1 pb-3">
              {NAV.map((item) => (
                <Link key={item.href} href={item.href} aria-current={current(item.href)} className="rounded-field px-4 py-3 text-lg font-medium aria-[current=page]:bg-tile">
                  {item.label}
                </Link>
              ))}
            </div>
          </nav>
        </div>
      </div>
    </header>
  );
}
