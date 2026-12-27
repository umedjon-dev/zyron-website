import { Reveal } from "./reveal";

const PAIRS = [
  ["if", "when"],
  ["for", "cycle"],
  ["def", "func"],
  ["return", "give"],
  ["class", "blueprint"],
  ["try", "attempt"],
  ["yield", "emit"],
  ["print", "show"],
];

const BACK = ["bg-brand text-white", "bg-haze", "bg-coral", "bg-white"];

/** Слова из Python переворачиваются и становятся словами Zyron. Под курсором видна обратная сторона. */
export function KeywordFlip() {
  return (
    <Reveal>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {PAIRS.map(([python, zyron], i) => (
          <li key={zyron} className="flip h-28 font-mono text-xl font-bold sm:h-36 sm:text-2xl" style={{ "--part": i } as React.CSSProperties}>
            <div className="flip-inner">
              <span className="flip-face flip-front bg-night text-white/80">
                <span className="sr-only">В Python: </span>
                {python}
              </span>
              <span className={`flip-face flip-back ${BACK[(i + (i > 3 ? 2 : 0)) % 4]}`}>
                <span className="sr-only">, в Zyron: </span>
                {zyron}
              </span>
            </div>
          </li>
        ))}
      </ul>
    </Reveal>
  );
}
