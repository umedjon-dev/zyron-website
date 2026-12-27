import type { Arch, Build, Os, Release } from "./types";

export const OS_LIST: Os[] = ["windows", "macos", "linux"];
export const OS_NAME: Record<Os, string> = { windows: "Windows", macos: "macOS", linux: "Linux" };

export const ARCH_BY_OS: Record<Os, Arch[]> = {
  windows: ["x64", "arm64"],
  macos: ["universal", "arm64", "x64"],
  linux: ["x64", "arm64"],
};

/** Должно совпадать с PACKAGES в backend/app/files.py. */
export const PACKAGES: Record<Os, string[]> = {
  windows: ["zip", "exe", "msi"],
  macos: ["tar.gz", "zip", "dmg", "pkg"],
  linux: ["tar.gz", "deb", "rpm", "appimage"],
};

export function archName(os: Os, arch: Arch) {
  if (arch === "universal") return "Apple Silicon и Intel";
  if (os === "macos") return arch === "arm64" ? "Apple Silicon" : "Intel";
  return arch === "arm64" ? "ARM64" : "x64";
}

export function detectOs(userAgent: string): Os | null {
  if (/android|iphone|ipad|mobile/i.test(userAgent)) return null;
  if (/windows/i.test(userAgent)) return "windows";
  if (/mac os x|macintosh/i.test(userAgent)) return "macos";
  if (/linux|x11/i.test(userAgent)) return "linux";
  return null;
}

/** Самая подходящая сборка для системы: сначала общая архитектура, затем x64. */
export function pickBuild(builds: Build[], os: Os): Build | undefined {
  const order = ARCH_BY_OS[os];
  return builds.filter((b) => b.os === os).sort((a, b) => order.indexOf(a.arch) - order.indexOf(b.arch))[0];
}

/**
 * Новая версия может выйти не для всех систем сразу. Тогда остальным предлагаем
 * их последнюю версию. Список releases приходит с сервера от новых к старым.
 */
export function latestFor(releases: Release[], os: Os) {
  const own = releases.filter((release) => release.builds.some((build) => build.os === os));
  const release = own.find((item) => item.channel === "stable") ?? own[0];
  return release && { release, build: pickBuild(release.builds, os)! };
}

export const downloadUrl = (build: { id: number }) => `/api/downloads/${build.id}`;
