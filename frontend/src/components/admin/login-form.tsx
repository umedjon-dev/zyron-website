"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { adminSend } from "@/lib/admin-client";
import { Field, Notice } from "./ui";
import { useAction } from "./use-action";

export function LoginForm() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const { busy, notice, run } = useAction();

  return (
    <form
      className="mt-7 grid gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        run(async () => {
          await adminSend("POST", "/login", { username, password });
          router.replace("/admin");
          router.refresh();
        });
      }}
    >
      <Field label="Логин">
        <input className="field" value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" autoCapitalize="none" required autoFocus />
      </Field>
      <Field label="Пароль">
        <input className="field" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
      </Field>
      <Notice notice={notice} />
      <button className="btn btn-brand" disabled={busy}>
        {busy ? "Входим…" : "Войти"}
      </button>
    </form>
  );
}
