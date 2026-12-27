"use client";

import { ImagePlus } from "lucide-react";
import { useRef, useState } from "react";
import { adminUpload } from "@/lib/admin-client";
import { Markdown } from "../markdown";
import { Notice } from "./ui";
import { useAction } from "./use-action";

const IMAGES = "image/png,image/jpeg,image/webp,image/gif";

export function MarkdownEditor({ id, label, value, onChange }: { id: string; label: string; value: string; onChange: (value: string) => void }) {
  const [preview, setPreview] = useState(false);
  const area = useRef<HTMLTextAreaElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const { busy, notice, run } = useAction();

  const insertImage = (file: File) =>
    run(async () => {
      const at = area.current?.selectionStart ?? value.length;
      const { name } = await adminUpload<{ name: string }>("POST", "/media", file);
      const alt = file.name.replace(/\.[^.]+$/, "").replace(/[[\]]/g, "");
      onChange(`${value.slice(0, at)}\n![${alt}](/api/media/${name})\n${value.slice(at)}`);
    });

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor={id} className="mr-auto font-medium">
          {label}
        </label>
        {[false, true].map((tab) => (
          <button key={String(tab)} type="button" aria-pressed={preview === tab} onClick={() => setPreview(tab)} className="min-h-10 rounded-full px-4 hover:bg-tile aria-pressed:bg-ink aria-pressed:text-white">
            {tab ? "Просмотр" : "Текст"}
          </button>
        ))}
        <button type="button" disabled={busy || preview} onClick={() => picker.current?.click()} className="btn btn-plain btn-small">
          <ImagePlus size={18} aria-hidden />
          {busy ? "Загружаем…" : "Картинка"}
        </button>
        <input
          ref={picker}
          type="file"
          accept={IMAGES}
          hidden
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) insertImage(file);
          }}
        />
      </div>
      <div className="mt-2 grid gap-2">
        <Notice notice={notice} />
        {preview ? (
          <div className="min-h-96 rounded-card border-2 border-line p-5 sm:p-7">
            {value.trim() ? <Markdown>{value}</Markdown> : <p className="text-soft">Текста пока нет.</p>}
          </div>
        ) : (
          <textarea ref={area} id={id} value={value} disabled={busy} onChange={(event) => onChange(event.target.value)} rows={18} className="field min-h-96 resize-y font-mono text-[0.9375rem] leading-relaxed" />
        )}
      </div>
      <details className="mt-2 text-sm text-soft">
        <summary>Как оформить текст</summary>
        <pre className="mt-2 overflow-x-auto rounded-field bg-tile p-4 font-mono leading-relaxed text-ink">{`## Заголовок

**жирный**, \`код\`, [ссылка](https://example.com)

- пункт списка

\`\`\`zyron
show("Пример кода с подсветкой")
\`\`\`

\`\`\`output
Пример кода с подсветкой
\`\`\``}</pre>
      </details>
    </div>
  );
}
