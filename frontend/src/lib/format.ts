import type { Category } from "./types";

const date = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Asia/Dushanbe",
});

export const formatDate = (iso: string) => date.format(new Date(iso)).replace(/\s*г\.$/, "");

export function formatSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} КБ`;
  return `${(bytes / 1024 / 1024).toLocaleString("ru-RU", { maximumFractionDigits: 1 })} МБ`;
}

/** plural(3, "файл", "файла", "файлов") вернёт «3 файла». */
export function plural(n: number, one: string, few: string, many: string) {
  const form = { one, few, many }[new Intl.PluralRules("ru").select(n) as "one" | "few" | "many"] ?? many;
  return `${n} ${form}`;
}

export const CATEGORY: Record<Category, { one: string; many: string; tint: string }> = {
  news: { one: "Новость", many: "Новости", tint: "bg-white" },
  update: { one: "Обновление", many: "Обновления", tint: "bg-haze" },
  release: { one: "Версия", many: "Версии", tint: "bg-blush" },
};
