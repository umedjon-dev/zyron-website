"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { formatDate } from "@/lib/format";
import type { Channel } from "@/lib/types";
import { CHANNEL_NAME } from "./channel-badge";

type Item = { version: string; channel: Channel; published_at: string };

/** Строки одной высоты, поэтому подсветка просто переезжает к выбранной версии. */
export function VersionList({ items, initial, recommended }: { items: Item[]; initial: string; recommended?: string }) {
  const pathname = usePathname();
  const current = pathname === "/download" ? initial : decodeURIComponent(pathname.split("/").pop()!);
  const index = items.findIndex((item) => item.version === current);

  return (
    <nav aria-label="Версии терминала" className="card max-h-[21rem] overflow-y-auto p-2.5 lg:sticky lg:top-24 lg:max-h-[calc(100vh-8rem)]">
      <ul className="relative">
        <li
          aria-hidden
          className={`absolute inset-x-0 top-0 h-20 rounded-card bg-brand transition duration-500 ease-smooth ${index < 0 ? "opacity-0" : ""}`}
          style={{ transform: `translateY(${Math.max(0, index) * 5}rem)` }}
        />
        {items.map((item) => (
          <li key={item.version} className="relative">
            <Link
              href={`/download/${item.version}`}
              scroll={false}
              aria-current={item.version === current ? "page" : undefined}
              className="group flex h-20 flex-col justify-center rounded-card px-5 transition-colors duration-300 aria-[current=page]:text-white"
            >
              <span className="flex items-center justify-between gap-3">
                <span className="truncate text-xl font-bold transition-transform duration-300 ease-smooth group-hover:translate-x-1">{item.version}</span>
                {item.version === recommended && <span className="rounded-full bg-coral px-3 py-0.5 text-sm font-medium text-ink">Рекомендуем</span>}
              </span>
              <span className="truncate text-sm opacity-75">
                {CHANNEL_NAME[item.channel]}, {formatDate(item.published_at)}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
