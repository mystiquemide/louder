// Plain addresses like /app and /r/ABCD, with no # in them.
import { useSyncExternalStore } from "react";

const MOVED = "louder:moved";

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
  if (path !== window.location.pathname) window.history.pushState(null, "", path);
  window.dispatchEvent(new Event(MOVED));
  window.scrollTo(0, 0);
}
