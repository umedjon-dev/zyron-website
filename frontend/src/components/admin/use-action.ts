"use client";

import { useCallback, useEffect, useState } from "react";
import { message } from "@/lib/admin-client";

export type Notice = { kind: "ok" | "error"; text: string } | null;

/** Выполняет действие, не даёт нажать кнопку дважды и показывает итог. */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  const run = useCallback(async (action: () => Promise<string | void>) => {
    setBusy(true);
    setNotice(null);
    try {
      const text = await action();
      if (text) setNotice({ kind: "ok", text });
    } catch (error) {
      setNotice({ kind: "error", text: message(error) });
    } finally {
      setBusy(false);
    }
  }, []);
  return { busy, notice, run };
}

/** Предупреждает о закрытии вкладки, пока есть несохранённые изменения. */
export function useUnsavedWarning(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
}
