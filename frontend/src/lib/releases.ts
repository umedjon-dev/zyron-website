import "server-only";
import { headers } from "next/headers";
import { getLatestRelease, getReleases } from "./api";
import { detectOs, latestFor } from "./os";

/** Что показать на странице загрузок: все версии, рекомендуемая и та, что подойдёт системе посетителя. */
export async function loadReleases() {
  const [releases, latest, head] = await Promise.all([getReleases(), getLatestRelease(), headers()]);
  const os = detectOs(head.get("user-agent") ?? "");
  return { releases, latest, os, initial: (os && latestFor(releases, os)?.release) || latest };
}
