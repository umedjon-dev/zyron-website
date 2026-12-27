import type { Metadata } from "next";
import { UsersPanel } from "@/components/admin/users-panel";
import { adminGet } from "@/lib/admin-server";
import type { AdminUser } from "@/lib/types";

export const metadata: Metadata = { title: "Администраторы" };

export default async function UsersPage() {
  const [users, me] = await Promise.all([adminGet<AdminUser[]>("/users"), adminGet<AdminUser>("/me")]);
  return (
    <>
      <h1 className="mb-7 text-4xl">Администраторы</h1>
      <UsersPanel users={users} me={me} />
    </>
  );
}
