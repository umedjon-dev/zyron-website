import { CopyButton } from "./copy-button";
import { Highlight } from "./highlight";

export function CodeBlock({ code, lang, title }: { code: string; lang?: string; title?: string }) {
  if (lang === "output") {
    return (
      <div className="code rounded-card bg-tile px-5 py-4" data-output>
        <p className="text-sm text-soft">Вывод</p>
        <pre className="mt-1 overflow-x-auto font-mono text-[0.9375rem] leading-relaxed" tabIndex={0}>
          {code}
        </pre>
      </div>
    );
  }
  return (
    <div className="code relative rounded-card bg-night text-white">
      {title && <p className="px-5 pt-4 text-sm text-white/65">{title}</p>}
      <pre className="overflow-x-auto py-4 pr-14 pl-5 font-mono text-[0.9375rem] leading-relaxed" tabIndex={0}>
        <Highlight code={code} lang={lang} />
      </pre>
      <CopyButton text={code} className="absolute top-2 right-2 bg-night text-white/70 hover:bg-white/15 hover:text-white" />
    </div>
  );
}
