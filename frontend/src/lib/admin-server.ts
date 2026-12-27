import "server-only";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { BACKEND_URL } from "./backend";


/** Читает данные админки от имени вошедшего пользователя. Без входа отправляет на форму входа. */
export async function adminGet<T>(path: string): Promise<T> {
  const token = (await cookies()).get("zyron_admin")?.value;
  if (!token) redirect("/admin/login");
  const res = await fetch(`${BACKEND_URL}/api/admin${path}`, {
    cache: "no-store",
    headers: { Cookie: `zyron_admin=${encodeURIComponent(token)}`, "X-Zyron-Admin": "1" },
  });
  if (res.status === 401) redirect("/admin/login");
  if (res.status === 404 || res.status === 422) notFound();
  if (!res.ok) throw new Error(`API ${path}: ${res.status}`);
  return res.json();
}
