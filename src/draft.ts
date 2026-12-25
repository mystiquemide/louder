// The event being made, kept so a reload or the back button loses nothing.
import { useState } from "react";
import type { Hosting } from "./hosting";
import { keep, recall } from "./keep";

export type Draft = {
  id: string;
  title: string;
  /** The event page, and how reading it went. */
  url: string;
  read?: {
    result: "found" | "no names" | "won't open" | "daily limit";
    count: number;
    picture?: boolean;
    /** The title it filled in, so what the host types can be told apart from it. */
    title?: string;
  };
  names: string[];
  /** Set once the event exists, so it's never made twice. */
  made?: Hosting & { title: string };
};

function read(): Draft | null {
  try {
    return JSON.parse(recall("newEvent") ?? "null");
  } catch {
    return null;
  }
}

/** The page an event was made from, if it has a picture of its own. */
export function pageWithPicture(code: string) {
  const draft = read();
  return draft?.made?.code === code && draft.read?.picture ? draft.url : undefined;
}

const save = (draft: Draft) => keep("newEvent", JSON.stringify(draft));

/** The one they were in the middle of, or a new one. */
export function openDraft(): Draft {
  const last = read();
  if (last && !last.made) return last;
  const draft = { id: crypto.randomUUID(), title: "", url: "", names: [] };
  save(draft);
  return draft;
}

export function useDraft(id: string) {
  const [draft, setDraft] = useState(() => {
    const last = read();
    return last?.id === id ? last : null;
  });
  const change = (changes: Partial<Draft>) => {
    const last = read();
    if (last?.id !== id) return;
    const next = { ...last, ...changes };
    save(next);
    setDraft(next);
  };
  return [draft, change] as const;
}
