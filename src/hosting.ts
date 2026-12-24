// The last event this browser hosts, with the key that proves it.
import { keep, useKept } from "./keep";

export type Hosting = { code: string; hostKey: string };

export function host(event: Hosting | null) {
  keep("hosting", event && `${event.code}#${event.hostKey}`);
}

export function useHosting(): Hosting | null {
  const kept = useKept("hosting");
  const [code, hostKey] = kept?.split("#") ?? [];
  return code && hostKey ? { code, hostKey } : null;
}

/** The key sits after the #, which browsers never send to a server. */
export const hostLink = ({ code, hostKey }: Hosting) =>
  `${window.location.origin}/app/room/${code}#${hostKey}`;
