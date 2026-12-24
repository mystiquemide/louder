// The last event this browser hosts, with the key that proves it.
import { useSyncExternalStore } from "react";
import { keep, recall } from "./keep";

export type Hosting = { code: string; hostKey: string };
const CHANGED = "louder:hosting";

export function host(event: Hosting | null) {
  keep("hosting", event && `${event.code}#${event.hostKey}`);
  window.dispatchEvent(new Event(CHANGED));
}

export function useHosting(): Hosting | null {
  const kept = useSyncExternalStore(
    (changed) => {
      const events = [CHANGED, "storage"];
      events.forEach((event) => window.addEventListener(event, changed));
      return () => events.forEach((event) => window.removeEventListener(event, changed));
    },
    () => recall("hosting"),
  );
  const [code, hostKey] = kept?.split("#") ?? [];
  return code && hostKey ? { code, hostKey } : null;
}

/** The key sits after the #, which browsers never send to a server. */
export const hostLink = ({ code, hostKey }: Hosting) =>
  `${window.location.origin}/app/room/${code}#${hostKey}`;
