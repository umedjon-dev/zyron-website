import type { NextRequest } from "next/server";
import { BACKEND_URL } from "@/lib/backend";

/**
 * Передаёт запросы /api на FastAPI. Браузер видит один домен, поэтому cookie админки работает без CORS.
 *
 * Готовые rewrites из next.config здесь не подходят: они обрезают тело запроса на 10 МБ,
 * и большая сборка терминала дошла бы не целиком. Этот обработчик передаёт файл потоком.
 */
const DROP_REQUEST = ["host", "connection", "content-length", "transfer-encoding", "expect", "accept-encoding", "keep-alive", "upgrade"];
const DROP_RESPONSE = ["connection", "transfer-encoding", "keep-alive"];

async function forward(request: NextRequest) {
  const headers = new Headers(request.headers);
  DROP_REQUEST.forEach((name) => headers.delete(name));
  // fetch сам распаковывает сжатый ответ, поэтому просим бэкенд отвечать без сжатия.
  headers.set("accept-encoding", "identity");

  let response: Response;
  try {
    response = await fetch(`${BACKEND_URL}${request.nextUrl.pathname}${request.nextUrl.search}`, {
      method: request.method,
      headers,
      body: request.body,
      redirect: "manual",
      cache: "no-store",
      signal: request.signal,
      duplex: "half",
    } as RequestInit);
  } catch (error) {
    if (!request.signal.aborted) console.error("Бэкенд не отвечает:", error);
    return Response.json({ detail: "Сервер не отвечает. Попробуйте позже." }, { status: 502 });
  }

  const result = new Headers(response.headers);
  DROP_RESPONSE.forEach((name) => result.delete(name));
  return new Response(response.body, { status: response.status, headers: result });
}

export { forward as GET, forward as POST, forward as PUT, forward as DELETE, forward as HEAD };
