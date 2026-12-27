import { notFound } from "next/navigation";

/** Любой неизвестный адрес показывает страницу 404 с шапкой сайта. */
export default function Missing() {
  notFound();
}
