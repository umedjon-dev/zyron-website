import type { Metadata, Viewport } from "next";
import "@fontsource-variable/golos-text";
import "@fontsource-variable/jetbrains-mono";
import "./globals.css";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Zyron, язык программирования", template: "%s | Zyron" },
  description:
    "Zyron: язык программирования с блоками по отступам, необязательными типами и собственной виртуальной машиной. Загрузки, документация и новости.",
  openGraph: { siteName: "Zyron", locale: "ru_RU", type: "website" },
  alternates: { types: { "application/rss+xml": "/news/rss.xml" } },
};

export const viewport: Viewport = { themeColor: "#f7f8fd" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru" data-scroll-behavior="smooth">
      <body>{children}</body>
    </html>
  );
}
