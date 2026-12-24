import { useSyncExternalStore } from "react";
import type { Device, ScreenId } from "./catalogue";

/** Matches the breakpoint in globals.css and in <Picture>. */
export const NARROW = "(max-width: 760px)";

function useMedia(query: string) {
  return useSyncExternalStore(
    (changed) => {
      const media = matchMedia(query);
      media.addEventListener("change", changed);
      return () => media.removeEventListener("change", changed);
    },
    () => matchMedia(query).matches,
    () => false,
  );
}

/** The kind of screen the site is being looked at on. */
export const useOwnDevice = (): Device => (useMedia(NARROW) ? "mobile" : "macbook");

export const prefersStillness = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

const isAppleTouch = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

/** Best guess at which download suits this screen; null when it is no MacBook or phone. */
export function guessScreen(): ScreenId | null {
  if (matchMedia(NARROW).matches) return "mobile";
  const ratio = screen.width / screen.height;
  if (navigator.platform !== "MacIntel" || navigator.maxTouchPoints > 1 || ratio < 1.5 || ratio > 1.62) return null;
  return screen.width >= 1650 ? "macbook-big" : "macbook-small";
}

/**
 * iPhones put a normal download in Files, where it can't become a wallpaper
 * without extra steps. The share sheet offers Save Image, so use that there.
 */
export function savesToPhotos() {
  return isAppleTouch() && !!navigator.canShare?.({ files: [new File([], "a.png", { type: "image/png" })] });
}

export async function fetchFile(href: string, name: string, onProgress: (part: number) => void) {
  const response = await fetch(href);
  if (!response.ok || !response.body) throw new Error(`Could not get ${name}`);
  const total = Number(response.headers.get("content-length")) || 0;
  const chunks: BlobPart[] = [];
  let received = 0;
  for (const reader = response.body.getReader(); ;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    received += value.length;
    if (total) onProgress(Math.min(received / total, 1));
  }
  return new File(chunks, name, { type: name.endsWith(".png") ? "image/png" : "image/jpeg" });
}
