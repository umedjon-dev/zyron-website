"use client";

import { ExternalLink, LogOut } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { adminSend } from "@/lib/admin-client";
import { Logo } from "../logo";
import { useAction } from "./use-action";
import { Notice } from "./ui";

const LINKS = [
  { href: "/admin", label: "Обзор" },
  { href: "/admin/news", label: "Новости" },
  { href: "/admin/releases", label: "Версии терминала" },
  { href: "/admin/users", label: "Администраторы" },
];

export function AdminNav({ username }: { username: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const { busy, notice, run } = useAction();
  const active = (href: string) => (href === "/admin" ? pathname === href : pathname.startsWith(href));

  return (
    <header className="wrap py-4">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <Link href="/admin" aria-label="Админка, обзор" className="rounded-xl">
          <Logo />
        </Link>
        <nav aria-label="Админка" className="no-scrollbar order-last -mx-4 flex w-screen gap-1.5 overflow-x-auto px-4 py-1 lg:order-none lg:mx-0 lg:w-auto lg:px-0">
          {LINKS.map((link) => (
            <Link key={link.href} href={link.href} aria-current={active(link.href) ? "page" : undefined} className="chip">
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <Link href="/" target="_blank" title="Открыть сайт" aria-label="Открыть сайт в новой вкладке" className="grid size-11 place-items-center rounded-full hover:bg-tile">
            <ExternalLink size={20} />
          </Link>
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              run(async () => {
                await adminSend("POST", "/logout");
                router.replace("/admin/login");
                router.refresh();
              })
            }
            className="btn btn-plain btn-small"
          >
            <LogOut size={18} aria-hidden />
            Выйти<span className="sr-only">, {username}</span>
          </button>
        </div>
      </div>
      <Notice notice={notice} />
    </header>
  );
}
