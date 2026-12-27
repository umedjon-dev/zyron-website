// Обе половины молнии одинаковы: нижняя повёрнута на 180° вокруг центра.
const HALF =
  "M364 445.4C488.3 381.3 599 295.3 685 169.6A3.6 3.6 0 0 1 691.2 173.2L557 371H723A3.6 3.6 0 0 1 723.8 378L366 452.2A3.6 3.6 0 0 1 364 445.4Z";
const WORD =
  "M286 808H364L286 891H364M393 808 431 848 469 808M431 848V891M504 891V808H554a25 25 0 0 1 0 50H504M547 858 579 891M610 849.5A41.5 41.5 0 0 1 651.5 808H657A41.5 41.5 0 0 1 657 891H651.5A41.5 41.5 0 0 1 610 849.5ZM733 891V808L804 891V808";

/** Большая молния на синем фоне: при загрузке половины слетаются и смыкаются. */
export function Bolt({ className }: { className?: string }) {
  return (
    <svg viewBox="356 162 380 519" className={`pointer-events-none overflow-visible ${className}`} aria-hidden>
      <path d={HALF} className="strike-top fill-haze" />
      <g className="strike-bottom">
        <path d={HALF} className="fill-coral" transform="rotate(180 546 421.5)" />
      </g>
    </svg>
  );
}

export function LogoMark({ className, top = "fill-brand", bottom = "fill-coral" }: { className?: string; top?: string; bottom?: string }) {
  return (
    <svg viewBox="356 162 380 519" className={className} aria-hidden>
      <path d={HALF} className={`logo-top ${top}`} />
      <g className="logo-bottom">
        <path d={HALF} className={bottom} transform="rotate(180 546 421.5)" />
      </g>
    </svg>
  );
}

/** Слово из логотипа. Линии прорисовываются, когда блок Reveal становится виден. */
export const Wordmark = ({ className }: { className?: string }) => (
  <svg viewBox="278 800 534 99" className={className} aria-hidden>
    {WORD.split(/(?=M)/).map((letter, i) => (
      <path key={i} d={letter} pathLength={1} className="draw fill-none" style={{ "--part": i } as React.CSSProperties} strokeWidth="14.4" strokeLinecap="round" strokeLinejoin="round" />
    ))}
  </svg>
);

export function Logo({ onDark = false }: { onDark?: boolean }) {
  return (
    <span role="img" aria-label="Zyron" className="logo flex items-center gap-1.5 sm:gap-2.5">
      <LogoMark className="h-9 w-auto sm:h-11" top={onDark ? "fill-haze" : undefined} />
      <Wordmark className={`h-3.5 w-auto sm:h-[1.0625rem] ${onDark ? "stroke-white" : "stroke-brand"}`} />
    </span>
  );
}
