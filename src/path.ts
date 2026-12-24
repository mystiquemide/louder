// Plain addresses like /app and /r/ABCD, with no # in them.
import { useSyncExternalStore } from "react";

const MOVED = "louder:moved";

/** Parts of the front page that have their own address, like /hosts. */
const PARTS = ["/mic-to-screen", "/hosts", "/answers", "/voice"];
export const onFrontPage = (path: string) => path === "/" || PARTS.includes(path);

/** Scrolls the front page to the part an address names, or to the top. */
export function showPart(path: string, glide: boolean) {
  const part = document.getElementById(path === "/" ? "top" : path.slice(1));
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  part?.scrollIntoView({ behavior: glide && !calm ? "smooth" : "instant" });
  part?.focus({ preventScroll: true });
}

function onMove(changed: () => void) {
  const moves = ["popstate", "hashchange", MOVED];
  moves.forEach((move) => window.addEventListener(move, changed));
  return () => moves.forEach((move) => window.removeEventListener(move, changed));
}

export const usePath = () => useSyncExternalStore(onMove, () => window.location.pathname);

/** What's after the #, which the browser keeps to itself. */
export const useHash = () => useSyncExternalStore(onMove, () => window.location.hash.slice(1));

/** Where someone is inside a page that has a few steps. The back button and a reload both keep it. */
export const useStep = () =>
  useSyncExternalStore(onMove, () => {
    const step: unknown = window.history.state;
    return typeof step === "string" ? step : null;
  });

export function go(path: string, step: string | null = null) {
  const from = window.location.pathname;
  if (path !== from || step !== window.history.state) window.history.pushState(step, "", path);
  window.dispatchEvent(new Event(MOVED));
  if (onFrontPage(from) && onFrontPage(path)) showPart(path, true);
  else window.scrollTo(0, 0);
}

/** Changes the address without leaving the old one behind the back button. */
export function goInstead(path: string, step: string | null = null) {
  window.history.replaceState(step, "", path);
  window.dispatchEvent(new Event(MOVED));
}
