"use client";

import { useEffect, useState } from "react";
import { Highlight } from "./highlight";

type Demo = { title: string; code: string; output: string };

const CHAR_MS = 16;
const LINE_MS = 70;

/** Программа печатается построчно, затем появляется её вывод. Примеры сменяются сами, пока человек не вмешался. */
export function CodeDemo({ demos }: { demos: Demo[] }) {
  const [index, setIndex] = useState(0);
  const [auto, setAuto] = useState(true);
  const demo = demos[index];
  const lines = demo.code.split("\n");
  const starts = lines.map((_, i) => 350 + lines.slice(0, i).reduce((sum, line) => sum + line.trim().length * CHAR_MS + LINE_MS, 0));
  const typed = starts[lines.length - 1] + lines[lines.length - 1].length * CHAR_MS + 250;

  useEffect(() => {
    if (!auto || index === demos.length - 1 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setTimeout(() => setIndex(index + 1), typed + 3500);
    return () => clearTimeout(timer);
  }, [auto, index, demos.length, typed]);

  const rows = (key: "code" | "output") => Math.max(...demos.map((item) => item[key].split("\n").length));

  return (
    <div
      className="relative w-full max-w-lg rounded-tile bg-night p-3 text-white shadow-deep"
      onPointerEnter={() => setAuto(false)}
      onFocus={() => setAuto(false)}
    >
      <div role="group" aria-label="Примеры программ" className="relative grid grid-cols-4 rounded-full bg-white/8 p-1">
        <span aria-hidden className="absolute inset-y-1 left-1 w-[calc((100%-0.5rem)/4)] rounded-full bg-brand transition-transform duration-500 ease-smooth" style={{ transform: `translateX(${index * 100}%)` }} />
        {demos.map((item, i) => (
          <button key={item.title} type="button" aria-pressed={i === index} onClick={() => setIndex(i)} className="relative min-h-10 rounded-full text-xs font-medium sm:text-sm text-white/70 transition-colors hover:text-white aria-pressed:text-white">
            {item.title}
          </button>
        ))}
      </div>
      <pre key={index} tabIndex={0} className="overflow-x-auto px-4 pt-5 font-mono text-[0.875rem] leading-7 sm:text-[0.9375rem]" style={{ minHeight: `calc(${rows("code")} * 1.75rem + 1.25rem)` }}>
        {lines.map((line, i) => (
          <span key={i} className="typed block min-h-7 w-max" style={{ animationDuration: `${Math.max(1, line.trim().length * CHAR_MS)}ms`, animationDelay: `${starts[i]}ms`, animationTimingFunction: `steps(${Math.max(1, line.length)})` }}>
            <Highlight code={line} lang="zyron" />
          </span>
        ))}
      </pre>
      <div className="mt-4 rounded-card bg-white/8 px-4 py-3">
        <p className="text-sm text-white/60">Вывод</p>
        <pre key={index} className="appear mt-1 font-mono text-[0.875rem] leading-6 sm:text-[0.9375rem]" style={{ minHeight: `${rows("output") * 1.5}rem`, animationDelay: `${typed}ms` }}>
          {demo.output}
        </pre>
      </div>
    </div>
  );
}
