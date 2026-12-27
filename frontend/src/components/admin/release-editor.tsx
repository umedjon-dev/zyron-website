"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { adminSend } from "@/lib/admin-client";
import { formatSize, plural } from "@/lib/format";
import { OS_NAME, archName } from "@/lib/os";
import type { AdminRelease, Channel } from "@/lib/types";
import { OsIcon } from "../os-icon";
import { BuildUploader } from "./build-uploader";
import { MarkdownEditor } from "./markdown-editor";
import { ConfirmButton, Field, Notice, Status } from "./ui";
import { useAction, useUnsavedWarning } from "./use-action";

const CHANNELS: { value: Channel; label: string; hint: string }[] = [
  { value: "stable", label: "Стабильный релиз", hint: "Старшая стабильная версия предлагается всем посетителям" },
  { value: "beta", label: "Бета-релиз", hint: "Предлагается, только пока нет ни одной стабильной" },
];

export function ReleaseEditor({ release, announced = false }: { release?: AdminRelease; announced?: boolean }) {
  const router = useRouter();
  const [form, setForm] = useState({
    version: release?.version ?? "",
    channel: release?.channel ?? ("stable" as Channel),
    summary: release?.summary ?? "",
    notes: release?.notes ?? "",
  });
  const [dirty, setDirty] = useState(false);
  const [announce, setAnnounce] = useState(true);
  const { busy, notice, run } = useAction();
  useUnsavedWarning(dirty);

  const set = (patch: Partial<typeof form>) => {
    setForm((old) => ({ ...old, ...patch }));
    setDirty(true);
  };

  const store = async () => {
    const saved = await adminSend<AdminRelease>(release ? "PUT" : "POST", release ? `/releases/${release.id}` : "/releases", form);
    setForm((old) => ({ ...old, version: saved.version }));
    setDirty(false);
    return saved;
  };

  const save = () =>
    run(async () => {
      const saved = await store();
      if (!release) router.replace(`/admin/releases/${saved.id}`);
      router.refresh();
      return release ? "Сохранено" : "Версия создана";
    });

  const publish = () =>
    run(async () => {
      await store();
      await adminSend("POST", `/releases/${release!.id}/publish`, { announce: announce && !announced });
      router.refresh();
      return "Версия опубликована";
    });

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_21rem]">
      <div className="grid min-w-0 content-start gap-10">
        <form
          id="release-form"
          className="grid gap-6"
          onSubmit={(event) => {
            event.preventDefault();
            save();
          }}
        >
          <Field label="Версия терминала" hint="Например, 0.2.0 или 0.2.0-beta.1. Так она будет подписана на сайте">
            <input className="field max-w-xs text-xl font-semibold" value={form.version} maxLength={40} required placeholder="0.2.0" onChange={(e) => set({ version: e.target.value })} />
          </Field>
          <fieldset>
            <legend className="font-medium">Какой это релиз</legend>
            <div className="mt-1.5 grid gap-2 sm:grid-cols-2">
              {CHANNELS.map((item) => (
                <label key={item.value} className="cursor-pointer rounded-card bg-tile p-4 has-checked:bg-ink has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-ink">
                  <input type="radio" name="channel" className="sr-only" checked={form.channel === item.value} onChange={() => set({ channel: item.value })} />
                  <span className="block font-semibold">{item.label}</span>
                  <span className="text-sm opacity-80">{item.hint}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <Field label="Главное в одном предложении" hint={`Видно на странице версии. ${form.summary.length} из 300`}>
            <textarea className="field" rows={2} maxLength={300} value={form.summary} onChange={(e) => set({ summary: e.target.value })} />
          </Field>
          <MarkdownEditor id="release-notes" label="Что изменилось" value={form.notes} onChange={(notes) => set({ notes })} />
        </form>

        {release && (
          <section aria-labelledby="builds">
            <h2 id="builds" className="text-3xl">
              Сборки
            </h2>
            <ul className="mt-4 mb-4 grid gap-2">
              {release.builds.map((build) => (
                <BuildRow key={build.id} build={build} last={release.published && release.builds.length === 1} />
              ))}
            </ul>
            <BuildUploader releaseId={release.id} builds={release.builds} />
          </section>
        )}
      </div>

      <aside className="grid content-start gap-5 lg:sticky lg:top-6 lg:self-start">
        <div className="grid gap-3 rounded-tile bg-tile p-5">
          <div className="flex items-center justify-between gap-2">
            <Status published={release?.published ?? false} publishedAt={null} />
            {dirty && <span className="text-sm text-soft">Есть изменения</span>}
          </div>
          {!release && (
            <>
              <button form="release-form" className="btn btn-brand" disabled={busy}>
                Создать версию
              </button>
              <p className="text-sm text-soft">Версия сохранится как черновик. Следующим шагом добавите сборки.</p>
            </>
          )}
          {release && !release.published && (
            <>
              <label className="flex cursor-pointer items-center gap-3">
                <input type="checkbox" className="size-5 accent-ink" checked={announce && !announced} disabled={announced} onChange={(e) => setAnnounce(e.target.checked)} />
                {announced ? "Новость о версии уже есть" : "Сразу выпустить новость"}
              </label>
              <button type="button" className="btn btn-brand" disabled={busy || !release.builds.length} onClick={publish}>
                Опубликовать
              </button>
              {!release.builds.length && <p className="text-sm text-soft">Чтобы опубликовать, добавьте хотя бы одну сборку.</p>}
              <button form="release-form" className="btn bg-white hover:bg-line" disabled={busy}>
                Сохранить черновик
              </button>
            </>
          )}
          {release?.published && (
            <>
              <button form="release-form" className="btn btn-brand" disabled={busy}>
                Сохранить
              </button>
              <button
                type="button"
                className="btn bg-white hover:bg-line"
                disabled={busy}
                onClick={() =>
                  run(async () => {
                    await adminSend("POST", `/releases/${release.id}/unpublish`);
                    router.refresh();
                    return "Версия снята с публикации. Новость о ней осталась на сайте.";
                  })
                }
              >
                Снять с публикации
              </button>
              <Link href={`/download/${release.version}`} target="_blank" className="text-center underline underline-offset-4">
                Посмотреть на сайте
              </Link>
            </>
          )}
          <Notice notice={notice} />
        </div>
        {release && (
          <ConfirmButton
            label="Удалить версию"
            question={`Удалить версию и ${plural(release.builds.length, "файл", "файла", "файлов")} навсегда?`}
            disabled={busy}
            onConfirm={() =>
              run(async () => {
                await adminSend("DELETE", `/releases/${release.id}`);
                setDirty(false);
                router.replace("/admin/releases");
                router.refresh();
              })
            }
          />
        )}
      </aside>
    </div>
  );
}

function BuildRow({ build, last }: { build: AdminRelease["builds"][number]; last: boolean }) {
  const router = useRouter();
  const { busy, notice, run } = useAction();
  return (
    <li className="rounded-card border-2 border-line p-4">
      <div className="flex flex-wrap items-center gap-4">
        <OsIcon os={build.os} size={26} />
        <div className="min-w-0 flex-1 basis-52">
          <p className="font-semibold">
            {OS_NAME[build.os]}, {archName(build.os, build.arch)}
          </p>
          <p className="text-sm break-all text-soft">
            {build.filename}, {formatSize(build.size)}
          </p>
        </div>
        <span className="text-sm text-soft">{plural(build.downloads, "загрузка", "загрузки", "загрузок")}</span>
        {last ? (
          <span className="text-sm text-soft">Единственная сборка</span>
        ) : (
          <ConfirmButton
            label="Удалить"
            question="Удалить файл?"
            disabled={busy}
            onConfirm={() =>
              run(async () => {
                await adminSend("DELETE", `/builds/${build.id}`);
                router.refresh();
              })
            }
          />
        )}
      </div>
      <Notice notice={notice} />
    </li>
  );
}
