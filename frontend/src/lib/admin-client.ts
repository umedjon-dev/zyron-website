const OFFLINE = "Сервер не отвечает. Проверьте соединение и попробуйте снова.";
const EXPIRED = "Вы вышли из админки. Войдите в новой вкладке и повторите действие.";

function errorText(status: number, body: string) {
  if (status === 401 && !body.includes("пароль")) return EXPIRED;
  try {
    const { detail } = JSON.parse(body);
    if (typeof detail === "string") return detail;
  } catch {}
  return status >= 500 ? OFFLINE : "Не удалось выполнить действие";
}

export async function adminSend<T = void>(method: string, path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api/admin${path}`, {
      method,
      headers: { "X-Zyron-Admin": "1", ...(body === undefined ? {} : { "Content-Type": "application/json" }) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new Error(OFFLINE);
  }
  const text = await res.text();
  if (!res.ok) throw new Error(errorText(res.status, text));
  return (text ? JSON.parse(text) : undefined) as T;
}

// nginx перед сайтом может не пропускать запросы больше 64 КБ, поэтому файл уходит частями.
const PART = 56 * 1024;
const ATTEMPTS = 5;

async function sendPart(id: string, offset: number, part: Blob) {
  for (let attempt = 1; ; attempt++) {
    let res: Response | undefined;
    try {
      res = await fetch(`/api/admin/uploads/${id}?offset=${offset}`, {
        method: "PUT",
        headers: { "X-Zyron-Admin": "1", "Content-Type": "application/octet-stream" },
        body: part,
      });
    } catch {}
    if (res?.ok) return;
    // Обрыв связи не должен прерывать всю загрузку: сервер спокойно примет ту же часть ещё раз.
    if ((!res || res.status >= 500) && attempt < ATTEMPTS) {
      await new Promise((resolve) => setTimeout(resolve, 500 * attempt));
      continue;
    }
    throw new Error(res ? errorText(res.status, await res.text()) : OFFLINE);
  }
}

export async function adminUpload<T>(method: string, path: string, file: File, onProgress?: (share: number) => void) {
  const { id } = await adminSend<{ id: string }>("POST", "/uploads");
  for (let offset = 0; offset < file.size; offset += PART) {
    await sendPart(id, offset, file.slice(offset, offset + PART));
    onProgress?.(Math.min(1, (offset + PART) / file.size));
  }
  return adminSend<T>(method, `${path}${path.includes("?") ? "&" : "?"}upload=${id}`);
}

export const message = (error: unknown) => (error instanceof Error ? error.message : "Неизвестная ошибка");
