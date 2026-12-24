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

export function usePath() {
  return useSyncExternalStore(
    (changed) => {
      window.addEventListener("popstate", changed);
      window.addEventListener(MOVED, changed);
      return () => {
        window.removeEventListener("popstate", changed);
        window.removeEventListener(MOVED, changed);
      };
    },
    () => window.location.pathname,
  );
}

export function go(path: string) {
  const from = window.location.pathname;
  if (path !== from) window.history.pushState(null, "", path);
  window.dispatchEvent(new Event(MOVED));
  if (onFrontPage(from) && onFrontPage(path)) showPart(path, true);
  else window.scrollTo(0, 0);
}
