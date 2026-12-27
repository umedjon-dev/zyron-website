import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "@/components/admin/login-form";
import { Bolt, Logo } from "@/components/logo";

export const metadata: Metadata = { title: "Вход" };

export default function LoginPage() {
  return (
    <main className="relative grid min-h-screen place-items-center overflow-hidden bg-brand p-4">
      <Bolt className="absolute h-[125vh] w-auto max-w-none" />
      <div className="relative w-full max-w-md rounded-tile bg-white p-7 sm:p-10">
        <Link href="/" aria-label="На сайт">
          <Logo />
        </Link>
        <h1 className="mt-7 text-3xl">Вход в админку</h1>
        <LoginForm />
      </div>
    </main>
  );
}
