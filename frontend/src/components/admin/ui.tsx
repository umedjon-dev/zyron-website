"use client";

import { useState } from "react";
import type { Notice as NoticeType } from "./use-action";

export function Notice({ notice }: { notice: NoticeType }) {
  return (
    <div role={notice?.kind === "error" ? "alert" : "status"}>
      {notice && (
        <p className={`rounded-field px-4 py-3 ${notice.kind === "error" ? "bg-peach" : "bg-haze"}`}>{notice.text}</p>
      )}
    </div>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="font-medium">{label}</span>
      <span className="mt-1.5 block">{children}</span>
      {hint && <span className="mt-1.5 block text-sm text-soft">{hint}</span>}
    </label>
  );
}

/** Опасное действие срабатывает только со второго нажатия. */
export function ConfirmButton({ label, question, confirm = "Удалить", disabled, onConfirm }: {
  label: string;
  question: string;
  confirm?: string;
  disabled?: boolean;
  onConfirm: () => void;
}) {
  const [asking, setAsking] = useState(false);
  if (!asking) {
    return (
      <button type="button" disabled={disabled} onClick={() => setAsking(true)} className="btn btn-alert btn-small">
        {label}
      </button>
    );
  }
  return (
    <div role="group" aria-label={question} className="flex flex-wrap items-center gap-2 rounded-card bg-peach p-3">
      <span className="px-1">{question}</span>
      <button
        type="button"
        autoFocus
        disabled={disabled}
        onClick={() => {
          setAsking(false);
          onConfirm();
        }}
        className="btn btn-ink btn-small"
      >
        {confirm}
      </button>
      <button type="button" onClick={() => setAsking(false)} className="btn btn-small bg-white hover:bg-tile">
        Отмена
      </button>
    </div>
  );
}

export function Status({ published, publishedAt }: { published: boolean; publishedAt: string | null }) {
  // Минута запаса: только что опубликованное не должно выглядеть запланированным.
  const [now] = useState(() => Date.now());
  const [text, tint] = !published
    ? ["Черновик", "bg-tile"]
    : publishedAt && new Date(publishedAt).getTime() > now + 60_000
      ? ["Запланировано", "bg-sky"]
      : ["Опубликовано", "bg-haze"];
  return <span className={`rounded-full px-3 py-1 text-sm font-medium whitespace-nowrap ${tint}`}>{text}</span>;
}
