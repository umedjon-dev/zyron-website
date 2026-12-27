"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { adminSend, adminUpload } from "@/lib/admin-client";
import { CATEGORY } from "@/lib/format";
import type { AdminPost, AdminRelease, Category } from "@/lib/types";
import { PostCover } from "../post-card";
import { MarkdownEditor } from "./markdown-editor";
import { ConfirmButton, Field, Notice, Status } from "./ui";
import { useAction, useUnsavedWarning } from "./use-action";

type Form = Pick<AdminPost, "title" | "slug" | "summary" | "body" | "category" | "cover" | "pinned" | "release_id"> & { date: string };

/** Поле datetime-local работает в часовом поясе того, кто редактирует. */
function toLocal(iso: string | null) {
  if (!iso) return "";
  const date = new Date(iso);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

const toForm = (post?: AdminPost): Form => ({
  title: post?.title ?? "",
  slug: post?.slug ?? "",
  summary: post?.summary ?? "",
  body: post?.body ?? "",
  category: post?.category ?? "news",
  cover: post?.cover ?? null,
  pinned: post?.pinned ?? false,
  release_id: post?.release_id ?? null,
  date: toLocal(post?.published_at ?? null),
});

export function PostEditor({ post, releases }: { post?: AdminPost; releases: Pick<AdminRelease, "id" | "version">[] }) {
  const router = useRouter();
  const [form, setForm] = useState(() => toForm(post));
  const [dirty, setDirty] = useState(false);
  const [published, setPublished] = useState(post?.published ?? false);
  const [publishedAt, setPublishedAt] = useState(post?.published_at ?? null);
  const picker = useRef<HTMLInputElement>(null);
  const { busy, notice, run } = useAction();
  useUnsavedWarning(dirty);

  const set = (patch: Partial<Form>) => {
    setForm((old) => ({ ...old, ...patch }));
    setDirty(true);
  };

  const save = (publish: boolean, done: string) =>
    run(async () => {
      const { date, ...fields } = form;
      const sameDate = date === toLocal(publishedAt);
      const saved = await adminSend<AdminPost>(post ? "PUT" : "POST", post ? `/posts/${post.id}` : "/posts", {
        ...fields,
        published: publish,
        published_at: sameDate ? publishedAt : date ? new Date(date).toISOString() : null,
      });
      setDirty(false);
      setForm(toForm(saved));
      setPublished(saved.published);
      setPublishedAt(saved.published_at);
      if (!post) router.replace(`/admin/news/${saved.id}`);
      router.refresh();
      const waits = saved.published && new Date(saved.published_at!).getTime() > Date.now();
      return waits ? "Новость появится на сайте в указанное время" : done;
    });

  const uploadCover = (file: File) =>
    run(async () => {
      const { name } = await adminUpload<{ name: string }>("POST", "/media", file);
      set({ cover: name });
    });

  return (
    <form
      className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_21rem]"
      onSubmit={(event) => {
        event.preventDefault();
        save(published, "Сохранено");
      }}
    >
      <div className="grid content-start gap-6">
        <Field label="Заголовок">
          <input className="field text-xl font-semibold" value={form.title} maxLength={160} required onChange={(e) => set({ title: e.target.value })} />
        </Field>
        <Field label="Краткое описание" hint={`Видно в списке новостей. ${form.summary.length} из 300`}>
          <textarea className="field" rows={2} maxLength={300} value={form.summary} onChange={(e) => set({ summary: e.target.value })} />
        </Field>
        <MarkdownEditor id="post-body" label="Текст" value={form.body} onChange={(body) => set({ body })} />
      </div>

      <aside className="grid content-start gap-5">
        <div className="grid gap-3 rounded-tile bg-tile p-5">
          <div className="flex items-center justify-between gap-2">
            <Status key={String(publishedAt)} published={published} publishedAt={publishedAt} />
            {dirty && <span className="text-sm text-soft">Есть изменения</span>}
          </div>
          {published ? (
            <>
              <button className="btn btn-brand" disabled={busy}>
                Сохранить
              </button>
              <button type="button" className="btn bg-white hover:bg-line" disabled={busy} onClick={() => save(false, "Новость снята с публикации")}>
                Снять с публикации
              </button>
              {!dirty && (
                <Link href={`/news/${form.slug}`} target="_blank" className="text-center underline underline-offset-4">
                  Посмотреть на сайте
                </Link>
              )}
            </>
          ) : (
            <>
              <button type="button" className="btn btn-brand" disabled={busy || !form.title.trim()} onClick={() => save(true, "Новость опубликована")}>
                Опубликовать
              </button>
              <button className="btn bg-white hover:bg-line" disabled={busy}>
                Сохранить черновик
              </button>
            </>
          )}
          <Notice notice={notice} />
        </div>

        <fieldset>
          <legend className="font-medium">Рубрика</legend>
          <div className="mt-1.5 grid gap-1.5">
            {(Object.keys(CATEGORY) as Category[]).map((key) => (
              <label key={key} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-field bg-tile px-4 has-checked:bg-ink has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-ink">
                <input type="radio" name="category" className="sr-only" checked={form.category === key} onChange={() => set({ category: key })} />
                {CATEGORY[key].one}
              </label>
            ))}
          </div>
        </fieldset>

        <Field label="Дата публикации" hint="Пусто: выйдет сразу. Дата в будущем: новость появится сама.">
          <input type="datetime-local" className="field" value={form.date} onChange={(e) => set({ date: e.target.value })} />
        </Field>

        <div>
          <p className="font-medium">Обложка</p>
          <PostCover post={form} className="mt-1.5 aspect-[16/9] rounded-card" />
          <div className="mt-2 flex gap-2">
            <button type="button" className="btn btn-plain btn-small" disabled={busy} onClick={() => picker.current?.click()}>
              {form.cover ? "Заменить" : "Загрузить"}
            </button>
            {form.cover && (
              <button type="button" className="btn btn-plain btn-small" onClick={() => set({ cover: null })}>
                Убрать
              </button>
            )}
          </div>
          <input
            ref={picker}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            hidden
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (file) uploadCover(file);
            }}
          />
        </div>

        <label className="flex cursor-pointer items-center gap-3">
          <input type="checkbox" className="size-5 accent-ink" checked={form.pinned} onChange={(e) => set({ pinned: e.target.checked })} />
          Закрепить вверху списка
        </label>

        <Field label="Версия терминала" hint="Под новостью появится кнопка загрузки.">
          <select className="field" value={form.release_id ?? ""} onChange={(e) => set({ release_id: e.target.value ? Number(e.target.value) : null })}>
            <option value="">Не связана</option>
            {releases.map((release) => (
              <option key={release.id} value={release.id}>
                Zyron {release.version}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Адрес страницы" hint="Пусто: составим из заголовка.">
          <input className="field" value={form.slug} maxLength={120} pattern="[a-z0-9]+(-[a-z0-9]+)*" title="Латинские буквы, цифры и дефис" onChange={(e) => set({ slug: e.target.value })} />
        </Field>

        {post && (
          <ConfirmButton
            label="Удалить новость"
            question="Удалить навсегда?"
            disabled={busy}
            onConfirm={() =>
              run(async () => {
                await adminSend("DELETE", `/posts/${post.id}`);
                setDirty(false);
                router.replace("/admin/news");
                router.refresh();
              })
            }
          />
        )}
      </aside>
    </form>
  );
}
