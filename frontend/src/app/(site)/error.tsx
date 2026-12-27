"use client";

import { useRouter } from "next/navigation";
import { startTransition } from "react";

export default function ErrorPage({ reset }: { reset: () => void }) {
  const router = useRouter();
  const retry = () =>
    startTransition(() => {
      router.refresh();
      reset();
    });
  return (
    <div className="card mt-10 p-8 sm:p-14">
      <h1 className="text-4xl sm:text-6xl">Не удалось загрузить страницу</h1>
      <p className="mt-4 max-w-xl text-lg text-soft">Сервер с данными не ответил. Подождите немного и попробуйте снова.</p>
      <button type="button" onClick={retry} className="btn btn-brand mt-7">
        Попробовать снова
      </button>
    </div>
  );
}
