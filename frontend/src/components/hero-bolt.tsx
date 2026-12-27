"use client";

import { useEffect, useRef } from "react";
import { Bolt } from "./logo";

/** Молния за примером кода: слетается при загрузке и слегка следует за курсором. */
export function HeroBolt({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches) return;
    const move = (event: PointerEvent) => {
      ref.current?.style.setProperty("--x", String(event.clientX / window.innerWidth - 0.5));
      ref.current?.style.setProperty("--y", String(event.clientY / window.innerHeight - 0.5));
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, []);

  return (
    <div ref={ref} aria-hidden className={`bolt-follow pointer-events-none absolute ${className}`}>
      <Bolt className="h-full w-auto max-w-none" />
    </div>
  );
}
