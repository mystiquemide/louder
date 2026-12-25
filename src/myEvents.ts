// The events made in this browser, and what was asked in them. There's no login, so they live here and nowhere else.
import { useMemo } from "react";
import { usePassed } from "./clock";
import { keep, recall, useKept } from "./keep";

export type MyEvent = {
  id: string;
  code: string;
  hostKey: string;
  title: string;
  madeAt: number;
  closesAt: number;
  /** It ended, by the host or by itself. */
  over?: boolean;
  /** A small copy of its picture, and what it was made from. */
  picture?: string;
  pictureFrom?: string;
  /** In the order they went up. Only the words, never who asked. */
  questions: string[];
};

const EVENTS = "events";
const DAY = 24 * 60 * 60 * 1000;

function read(kept: string | null): MyEvent[] {
  try {
    const events: unknown = JSON.parse(kept ?? "[]");
    return Array.isArray(events) ? events : [];
  } catch {
    return [];
  }
}

// With no room left in the browser the save is skipped, and the list stays as it was.
const save = (events: MyEvent[]) => keep(EVENTS, events.length > 0 ? JSON.stringify(events) : null);

export function addMyEvent(event: Pick<MyEvent, "code" | "hostKey" | "title">) {
  const now = Date.now();
  const made = { ...event, id: crypto.randomUUID(), madeAt: now, closesAt: now + DAY, questions: [] };
  save([made, ...read(recall(EVENTS))]);
}

/** Changes one that's still in the list. A deleted one never comes back. */
export function changeMyEvent(id: string, changes: Partial<MyEvent>) {
  const before = recall(EVENTS);
  const events = read(before).map((one) => (one.id === id ? { ...one, ...changes } : one));
  if (JSON.stringify(events) !== before) save(events);
}

export function deleteMyEvent(id: string) {
  save(read(recall(EVENTS)).filter((one) => one.id !== id));
}

const isOpen = ({ over, closesAt }: MyEvent) => !over && closesAt > Date.now();

/** Newest first. One moves to past by itself when it closes. */
export function useMyEvents() {
  const kept = useKept(EVENTS);
  const events = useMemo(() => read(kept), [kept]);
  const open = events.filter(isOpen);
  usePassed(open.length > 0 ? Math.min(...open.map((one) => one.closesAt)) : undefined);
  return { open, past: events.filter((one) => !isOpen(one)) };
}
