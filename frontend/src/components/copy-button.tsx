"use client";

import { Check, Copy } from "lucide-react";
import { useEffect, useState } from "react";

export function CopyButton({ text, label = "Скопировать", className = "" }: { text: string; label?: string; className?: string }) {
  const [state, setState] = useState<"idle" | "done" | "failed">("idle");

  useEffect(() => {
    if (state === "idle") return;
    const timer = setTimeout(() => setState("idle"), 2000);
    return () => clearTimeout(timer);
  }, [state]);

  const title = { idle: label, done: "Скопировано", failed: "Не удалось скопировать" }[state];
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      onClick={() => navigator.clipboard.writeText(text).then(() => setState("done"), () => setState("failed"))}
      className={`grid size-10 shrink-0 place-items-center rounded-full transition-colors ${className}`}
    >
      {state === "done" ? <Check size={18} /> : <Copy size={18} />}
    </button>
  );
}
