// What this browser remembers. If storage is blocked, it lasts until the page closes.
import { useSyncExternalStore } from "react";

const inMemory = new Map<string, string>();
const CHANGED = "louder:kept";

export function recall(name: string): string | null {
  try {
    return localStorage.getItem(`louder.${name}`) ?? inMemory.get(name) ?? null;
  } catch {
    return inMemory.get(name) ?? null;
  }
}

export function keep(name: string, value: string | null) {
  if (value === null) inMemory.delete(name);
  else inMemory.set(name, value);
  try {
    if (value === null) localStorage.removeItem(`louder.${name}`);
    else localStorage.setItem(`louder.${name}`, value);
  } catch {
    // Storage is blocked or full, so the copy above has to do.
  }
  window.dispatchEvent(new Event(CHANGED));
}

/** The same, on screen. It follows changes made anywhere in this browser. */
export const useKept = (name: string) =>
  useSyncExternalStore(
    (changed) => {
      const events = [CHANGED, "storage"];
      events.forEach((event) => window.addEventListener(event, changed));
      return () => events.forEach((event) => window.removeEventListener(event, changed));
    },
    () => recall(name),
  );

/** Stands in for a login. It's how a reload finds your place in line again. */
export function browserId() {
  const known = recall("browser");
  if (known && /^[\w-]{16,64}$/.test(known)) return known;
  const id = Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
  keep("browser", id);
  return id;
}
