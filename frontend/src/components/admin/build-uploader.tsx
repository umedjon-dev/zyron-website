"use client";

import { Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { adminUpload } from "@/lib/admin-client";
import { formatSize } from "@/lib/format";
import { ARCH_BY_OS, OS_LIST, OS_NAME, PACKAGES, archName } from "@/lib/os";
import type { AdminBuild, Arch, Os } from "@/lib/types";
import { OsIcon } from "../os-icon";
import { Notice } from "./ui";
import { useAction, useUnsavedWarning } from "./use-action";

export function BuildUploader({ releaseId, builds }: { releaseId: number; builds: AdminBuild[] }) {
  const router = useRouter();
  const [os, setOs] = useState<Os>("windows");
  const [arch, setArch] = useState<Arch>("x64");
  const [file, setFile] = useState<File | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [dragging, setDragging] = useState(false);
  const { busy, notice, run } = useAction();
  useUnsavedWarning(busy);

  const pack = file && PACKAGES[os].find((item) => file.name.toLowerCase().endsWith(`.${item}`));
  const replaced = builds.find((b) => b.os === os && b.arch === arch && b.package === pack);

  const upload = () =>
    run(async () => {
      if (!file) return;
      try {
        const query = new URLSearchParams({ os, arch, filename: file.name });
        setProgress(0);
        await adminUpload("PUT", `/releases/${releaseId}/builds?${query}`, file, setProgress);
        setFile(null);
        router.refresh();
        return `Сборка для ${OS_NAME[os]} ${replaced ? "заменена" : "добавлена"}`;
      } finally {
        setProgress(null);
      }
    });

  return (
    <div className="grid gap-5 rounded-tile bg-tile p-5 sm:p-7">
      <fieldset disabled={busy}>
        <legend className="text-lg font-semibold">Для какой системы сборка?</legend>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          {OS_LIST.map((item) => (
            <label key={item} className="flex cursor-pointer items-center gap-4 rounded-card bg-white p-5 text-lg font-semibold has-checked:bg-brand has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-ink">
              <input
                type="radio"
                name="os"
                className="sr-only"
                checked={os === item}
                onChange={() => {
                  setOs(item);
                  setArch(ARCH_BY_OS[item][0]);
                  setFile(null);
                }}
              />
              <OsIcon os={item} size={32} />
              {OS_NAME[item]}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset disabled={busy}>
        <legend className="font-medium">Процессор</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {ARCH_BY_OS[os].map((item) => (
            <label key={item} className="flex min-h-11 cursor-pointer items-center rounded-full bg-white px-5 has-checked:bg-ink has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-ink">
              <input type="radio" name="arch" className="sr-only" checked={arch === item} onChange={() => setArch(item)} />
              {archName(os, item)}
            </label>
          ))}
        </div>
      </fieldset>

      <label
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          if (!busy && event.dataTransfer.files[0]) setFile(event.dataTransfer.files[0]);
        }}
        className={`grid cursor-pointer place-items-center gap-1 rounded-card border-2 border-dashed p-7 text-center has-focus-visible:outline-3 has-focus-visible:outline-ink ${dragging ? "border-brand bg-sky" : "border-soft/50 bg-white"}`}
      >
        <Upload aria-hidden />
        <span className="font-medium break-all">{file ? `${file.name}, ${formatSize(file.size)}` : "Перетащите файл или нажмите, чтобы выбрать"}</span>
        <span className="text-sm text-soft">Подходят {PACKAGES[os].map((item) => `.${item}`).join(", ")}</span>
        <input
          type="file"
          className="sr-only"
          disabled={busy}
          onChange={(event) => {
            setFile(event.target.files?.[0] ?? null);
            event.target.value = "";
          }}
        />
      </label>

      {file && !pack && <p className="rounded-field bg-peach px-4 py-3">Этот файл не подходит для {OS_NAME[os]}. Проверьте выбранную систему.</p>}
      {replaced && progress === null && <p className="rounded-field bg-sky px-4 py-3">Такая сборка уже есть: новый файл заменит {replaced.filename}.</p>}
      {progress !== null && (
        <div>
          <progress value={progress} aria-label="Загрузка файла" className="h-3 w-full appearance-none overflow-hidden rounded-full bg-white [&::-moz-progress-bar]:bg-ink [&::-webkit-progress-bar]:bg-white [&::-webkit-progress-value]:bg-ink" />
          <p className="mt-1 text-sm text-soft">{progress < 1 ? `Загружено ${Math.round(progress * 100)}%` : "Проверяем файл…"}</p>
        </div>
      )}
      <Notice notice={notice} />
      <button type="button" onClick={upload} disabled={busy || !pack} className="btn btn-ink justify-self-start">
        {replaced ? "Заменить сборку" : "Добавить сборку"}
      </button>
    </div>
  );
}
