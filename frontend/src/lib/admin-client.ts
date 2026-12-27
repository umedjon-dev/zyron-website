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

/** XMLHttpRequest, потому что fetch не сообщает, сколько байт уже отправлено. */
export function adminUpload<T>(method: string, path: string, file: File, onProgress?: (share: number) => void) {
  return new Promise<T>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(method, `/api/admin${path}`);
    xhr.setRequestHeader("X-Zyron-Admin", "1");
    xhr.setRequestHeader("Content-Type", "application/octet-stream");
    xhr.upload.onprogress = (event) => event.lengthComputable && onProgress?.(event.loaded / event.total);
    xhr.onload = () =>
      xhr.status < 300 ? resolve(JSON.parse(xhr.responseText)) : reject(new Error(errorText(xhr.status, xhr.responseText)));
    xhr.onerror = () => reject(new Error(OFFLINE));
    xhr.send(file);
  });
}

export const message = (error: unknown) => (error instanceof Error ? error.message : "Неизвестная ошибка");
