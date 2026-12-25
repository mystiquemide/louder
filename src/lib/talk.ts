// One person's mic for one turn: opening it, the words so far, closing it, and what went wrong.
import { readRefusal } from "../refusal";
import type { Heard, listen } from "./listen";
import { sendWords } from "./sendWords";

/** Nothing heard for this long means the mic is probably muted. */
const NOTHING_HEARD_MS = 10_000;
const GOES = 2;

/** Each of these has its own lines and buttons. */
export type Trouble =
  | "blocked"
  | "no_mic"
  | "in_use"
  | "inside_app"
  | "old_browser"
  | "nothing_heard"
  | "busy"
  | "two_goes"
  | "done_today"
  | "no_answer"
  | "offline"
  | "left";

export type MicNow = {
  is: "off" | "opening" | "on" | "closing";
  words: string[];
  trouble: Trouble | null;
  /** When a busy mic is free again. */
  until?: number;
};

export type Room = {
  open: typeof listen;
  talk: () => Promise<unknown>;
  getPass: () => Promise<string>;
  listening: () => Promise<unknown>;
  save: (words: string[]) => Promise<string>;
  finish: () => Promise<unknown>;
  lastWordsSaved: () => Promise<unknown>;
};

const OFF: MicNow = { is: "off", words: [], trouble: null };

export function makeMic(room: Room, tell: (trouble: Trouble) => void = () => {}) {
  let now = OFF;
  let goes = 0;
  let opened: Awaited<ReturnType<typeof listen>> | undefined;
  /** The try that's going on. A new one, or none, makes the last one's news too late. */
  let current: AbortController | null = null;
  let quiet: ReturnType<typeof setTimeout> | undefined;
  const watchers = new Set<() => void>();
  const sent = sendWords(room.save);

  const set = (change: Partial<MicNow>) => {
    now = { ...now, ...change };
    watchers.forEach((watch) => watch());
  };

  /** Closes the mic, whatever it was doing. */
  function close() {
    clearTimeout(quiet);
    const last = current;
    current = null;
    opened = undefined;
    last?.abort();
  }

  function fail(trouble: Trouble, until?: number) {
    close();
    set({ is: "off", trouble, until });
    tell(trouble);
  }

  /** Call it right from the tap. `kept` is what the room has from before the connection dropped. */
  async function start(kept: string[] = [], names: string[] = []) {
    if (current) return;
    const mine = new AbortController();
    current = mine;
    const over = () => current !== mine;
    set({ is: "opening", trouble: null, until: undefined, words: kept });
    try {
      // Picking up where they left off, the 30 seconds are already going.
      const up = kept.length > 0 ? Promise.resolve() : room.talk();
      up.catch(() => {});
      const mic = await room.open({
        names,
        signal: mine.signal,
        getPass: async () => {
          await up;
          const pass = await room.getPass();
          goes++;
          return pass;
        },
        onWords: (heard: Heard[]) => {
          if (over()) return;
          const words = [...kept, ...heard.map((word) => word.text)];
          set({ words });
          if (heard.length > 0) sent.send(words);
        },
        onEnd: () => {
          if (over() || now.is === "closing") return;
          fail(navigator.onLine ? "no_answer" : "offline");
        },
        onLeave: () => {
          if (!over() && now.is !== "closing") fail("left");
        },
      });
      if (over()) return;
      opened = mic;
      if (kept.length === 0) await room.listening();
      if (over()) return;
      set({ is: "on" });
      quiet = setTimeout(() => {
        if (now.words.length === 0) fail(goes < GOES ? "nothing_heard" : "two_goes");
      }, NOTHING_HEARD_MS);
    } catch (thrown) {
      if (over()) return;
      const { trouble, until } = troubleIn(thrown);
      if (trouble) return fail(trouble, until);
      // The room had moved on, and the screen is about to catch up.
      close();
      set({ is: "off" });
    }
  }

  /** I'm done, or time's up. The mic closes at once, and the turn once the last words are saved. */
  async function finish() {
    if (now.is !== "on" || !opened) return;
    set({ is: "closing" });
    clearTimeout(quiet);
    const over = opened.stop();
    try {
      await room.finish();
      await over;
      await sent.done();
      await room.lastWordsSaved();
    } catch {
      // The turn ended first, or it closes by itself in a moment.
    }
  }

  return {
    start,
    finish,
    /** The connection's gone, so nobody can hear them. */
    offline() {
      if (current && now.is !== "closing") fail("offline");
    },
    /** The turn is over, or they're typing instead. */
    reset() {
      close();
      goes = 0;
      if (now.is !== "off" || now.trouble || now.words.length > 0) set({ ...OFF, until: undefined });
    },
    /** The busy mic is free again. */
    clear: () => set({ trouble: null, until: undefined }),
    loudness: () => (now.is === "on" ? Math.max(...(opened?.loudness.slice(-2) ?? []), -100) : -100),
    now: () => now,
    watch(watch: () => void) {
      watchers.add(watch);
      return () => void watchers.delete(watch);
    },
  };
}

/** Apps that open pages in a window of their own, where the mic is often off. */
const INSIDE_APP = /Instagram|FBAN|FBAV|Twitter|TikTok|musical_ly|Snapchat|LinkedInApp|\bLine\//i;

const BY_REFUSAL: Record<string, Trouble | null> = {
  too_many: "busy",
  mic_done_today: "done_today",
  no_more_passes: "two_goes",
  // The room has moved, and the screen shows where to.
  wrong_moment: null,
  not_your_turn: null,
  no_room: null,
};

const BY_NAME: Record<string, Trouble> = {
  NotFoundError: "no_mic",
  OverconstrainedError: "no_mic",
  NotReadableError: "in_use",
  NotAllowedError: "blocked",
  SecurityError: "blocked",
};

export function troubleIn(thrown: unknown): { trouble: Trouble | null; until?: number } {
  const inside = INSIDE_APP.test(navigator.userAgent);
  if (!navigator.mediaDevices?.getUserMedia || typeof AudioWorkletNode === "undefined") {
    return { trouble: inside ? "inside_app" : "old_browser" };
  }
  const name = thrown instanceof Error ? thrown.name : "";
  if (thrown instanceof DOMException && name in BY_NAME) {
    const trouble = BY_NAME[name];
    return { trouble: trouble === "blocked" && inside ? "inside_app" : trouble };
  }
  const { code, until } = readRefusal(thrown);
  if (code in BY_REFUSAL) return { trouble: BY_REFUSAL[code], until };
  return { trouble: navigator.onLine ? "no_answer" : "offline" };
}
