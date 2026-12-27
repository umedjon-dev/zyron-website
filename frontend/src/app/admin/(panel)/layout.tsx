import { AdminNav } from "@/components/admin/admin-nav";
import { adminGet } from "@/lib/admin-server";
import type { AdminUser } from "@/lib/types";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const me = await adminGet<AdminUser>("/me");
  return (
    <>
      <AdminNav username={me.username} />
      <main className="wrap pt-4 pb-20">{children}</main>
    </>
  );
}
