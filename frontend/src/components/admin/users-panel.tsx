"use client";

import { useRouter } from "next/navigation";
import { adminSend } from "@/lib/admin-client";
import { formatDate } from "@/lib/format";
import type { AdminUser } from "@/lib/types";
import { ConfirmButton, Field, Notice } from "./ui";
import { useAction } from "./use-action";

export function UsersPanel({ users, me }: { users: AdminUser[]; me: AdminUser }) {
  const router = useRouter();
  const list = useAction();
  const add = useAction();
  const password = useAction();

  return (
    <div className="grid gap-10 lg:grid-cols-2">
      <section className="lg:col-span-2">
        <ul className="grid gap-2">
          {users.map((user) => (
            <li key={user.id} className="flex flex-wrap items-center gap-4 rounded-card bg-tile p-4 sm:px-6">
              <span className="text-lg font-semibold">{user.username}</span>
              {user.is_super && <span className="rounded-full bg-peach px-3 py-1 text-sm font-medium">Главный</span>}
              <span className="mr-auto text-soft">Добавлен {formatDate(user.created_at)}</span>
              {user.id === me.id ? (
                <span className="text-soft">Это вы</span>
              ) : me.is_super && !user.is_super ? (
                <ConfirmButton
                  label="Удалить"
                  question={`Закрыть доступ для ${user.username}?`}
                  disabled={list.busy}
                  onConfirm={() =>
                    list.run(async () => {
                      await adminSend("DELETE", `/users/${user.id}`);
                      router.refresh();
                      return `Доступ для ${user.username} закрыт`;
                    })
                  }
                />
              ) : null}
            </li>
          ))}
        </ul>
        <div className="mt-2">
          <Notice notice={list.notice} />
        </div>
        {!me.is_super && <p className="mt-4 text-soft">Добавлять и удалять администраторов может только главный администратор.</p>}
      </section>

      {me.is_super && (
      <form
        className="grid content-start gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          const form = event.currentTarget;
          const data = Object.fromEntries(new FormData(form));
          add.run(async () => {
            await adminSend("POST", "/users", data);
            form.reset();
            router.refresh();
            return `${data.username} может войти в админку`;
          });
        }}
      >
        <h2 className="text-2xl">Добавить администратора</h2>
        <Field label="Логин" hint="От 3 символов: латинские буквы, цифры и знаки . _ -">
          <input name="username" className="field" required minLength={3} maxLength={40} pattern="[a-zA-Z0-9_.\-]+" autoComplete="off" autoCapitalize="none" />
        </Field>
        <Field label="Пароль" hint="От 10 символов">
          <input name="password" type="password" className="field" required minLength={10} autoComplete="new-password" />
        </Field>
        <Notice notice={add.notice} />
        <button className="btn btn-ink justify-self-start" disabled={add.busy}>
          Добавить
        </button>
      </form>
      )}

      <form
        className="grid content-start gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          const form = event.currentTarget;
          const data = Object.fromEntries(new FormData(form));
          password.run(async () => {
            await adminSend("POST", "/password", data);
            form.reset();
            return "Пароль изменён. На других устройствах нужно войти заново.";
          });
        }}
      >
        <h2 className="text-2xl">Сменить свой пароль</h2>
        <Field label="Текущий пароль">
          <input name="current" type="password" className="field" required autoComplete="current-password" />
        </Field>
        <Field label="Новый пароль" hint="От 10 символов">
          <input name="new" type="password" className="field" required minLength={10} autoComplete="new-password" />
        </Field>
        <Notice notice={password.notice} />
        <button className="btn btn-ink justify-self-start" disabled={password.busy}>
          Сменить пароль
        </button>
      </form>
    </div>
  );
}
