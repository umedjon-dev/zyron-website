"use client";

import { useEffect, useRef } from "react";

/**
 * Показывает блок, когда до него докрутили. Скрывается только то, что при загрузке
 * ниже экрана, поэтому без JavaScript и на первом экране содержимое видно сразу.
 */
export function Reveal({ children, className, order = 0 }: { children: React.ReactNode; className?: string; order?: number }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = ref.current!;
    if (node.getBoundingClientRect().top < window.innerHeight || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    node.dataset.reveal = "wait";
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        node.dataset.reveal = "show";
        observer.disconnect();
      },
      { rootMargin: "0px 0px -12% 0px" },
    );
    observer.observe(node);
    return () => {
      observer.disconnect();
      delete node.dataset.reveal;
    };
  }, []);

  return (
    <div ref={ref} className={className} style={{ "--order": order } as React.CSSProperties}>
      {children}
    </div>
  );
}
