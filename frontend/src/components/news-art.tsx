import type { Category } from "@/lib/types";
import { LogoMark } from "./logo";

const ART: Record<Category, { back: string; top: string; bottom: string; place: string }> = {
  release: { back: "art-brand", top: "fill-haze", bottom: "fill-coral", place: "h-[190%] -top-[45%] left-[38%]" },
  update: { back: "art-haze", top: "fill-brand", bottom: "fill-white", place: "h-[240%] -top-[95%] left-[22%]" },
  news: { back: "art-coral", top: "fill-white", bottom: "fill-brand", place: "h-[210%] -top-[30%] left-[8%]" },
};

/** Обложка для новости без своей картинки: фрагмент логотипа в цветах рубрики. */
export function NewsArt({ category, className = "" }: { category: Category; className?: string }) {
  const { back, top, bottom, place } = ART[category];
  return (
    <div aria-hidden className={`relative w-full overflow-hidden ${back} ${className}`}>
      <LogoMark top={top} bottom={bottom} className={`absolute w-auto max-w-none ${place}`} />
    </div>
  );
}
