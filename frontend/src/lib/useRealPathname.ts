"use client";

import { usePathname } from "next/navigation";

/**
 * Pathname as shown in the browser. In the static export, pages with a dynamic segment are pre-rendered once and the
 * host rewrites every other URL to that shell, so Next's own pathname/params can still describe the pre-rendered URL.
 * The browser's location is the source of truth for which record or venue to load.
 */
export function useRealPathname(): string {
  const routerPath = usePathname() ?? "";
  return typeof window !== "undefined" ? window.location.pathname : routerPath;
}

/** The URL segment at `index` (0 = first), decoded. */
export function pathSegment(pathname: string, index: number): string {
  const part = pathname.split("/").filter(Boolean)[index] ?? "";
  try {
    return decodeURIComponent(part);
  } catch {
    return part;
  }
}
