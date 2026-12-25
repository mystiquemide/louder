// The mic check, the same one wherever it was opened from: the line, the guide or Settings.
import { useEffect, useSyncExternalStore } from "react";
import { makeCheck } from "./lib/check";

export const check = makeCheck();

/** `called` closes it and turns the mic off, because it's their turn. */
export function useCheck(called: boolean) {
  const now = useSyncExternalStore(check.watch, check.now);
  const on = now.is !== "off";
  useEffect(() => {
    if (called && on) check.close();
  }, [called, on]);
  return on && !called ? now : null;
}
