import { register as registerRateLimiter } from "@convex-dev/rate-limiter/test";
import { convexTest, type TestConvex } from "convex-test";
import { ConvexError } from "convex/values";
import { vi } from "vitest";
import { api } from "../convex/_generated/api";
import schema from "../convex/schema";

const modules = import.meta.glob("../convex/**/*.{ts,js}");

export type Backend = TestConvex<typeof schema>;

export function startBackend(): Backend {
  const t = convexTest(schema, modules);
  registerRateLimiter(t);
  return t;
}

export const SECOND = 1000;

/** Moves the clock, running every timer that comes due on the way. */
export async function wait(t: Backend, ms: number) {
  await vi.advanceTimersByTimeAsync(ms);
  await t.finishInProgressScheduledFunctions();
}

/** Waits until an exact moment on the clock. */
export async function until(t: Backend, moment: number) {
  await wait(t, moment - Date.now());
}

/** A browser's own id, the same for the same name. */
export function browser(name: string) {
  return `browser-${name.replaceAll(" ", "-")}-0000000000000000`.slice(0, 40);
}

/** What the screens would read out of a refused call. */
export async function refusal(call: Promise<unknown>) {
  try {
    await call;
  } catch (error) {
    if (!(error instanceof ConvexError)) throw error;
    const { data } = error;
    return (typeof data === "string" ? JSON.parse(data) : data) as {
      code: string;
      seconds?: number;
    };
  }
  throw new Error("Expected this to be refused, and it went through");
}

export function toWords(said: string) {
  return said.split(" ").map((text) => ({ text, size: 0 as const }));
}

/**
 * A room to test in, with everything a phone, a stage and a host can do.
 * convex-test moves a call 1 ms later when another ran in the same millisecond,
 * so every tap here comes 5 ms after the last thing, like a real one would.
 */
export async function makeRoom(t: Backend, kind: "sample" | "real") {
  const maker = { browser: browser("maker") };
  const { code, hostKey } =
    kind === "real"
      ? await t.mutation(api.rooms.createEvent, { ...maker, title: "Town hall" })
      : { ...(await t.mutation(api.rooms.createSample, maker)), hostKey: "" };
  const as = (who: string) => ({ code, browser: browser(who) });
  const host = { code, hostKey };
  // Null only once the room is gone, which ended.test.ts covers.
  const stage = async () => (await t.query(api.floor.stage, { code }))!;
  const tap = async <T>(call: () => Promise<T>) => {
    await wait(t, 5);
    return await call();
  };
  return {
    code,
    hostKey,
    stage,
    as,
    raise: (who: string, name = who) => tap(() => t.mutation(api.line.raise, { ...as(who), name })),
    lower: (who: string) => tap(() => t.mutation(api.line.lower, as(who))),
    mine: (who: string) => t.query(api.line.mine, as(who)),
    state: async (who: string) => (await t.query(api.line.mine, as(who)))?.state,
    list: async () => (await t.query(api.line.list, { code }))!,
    talk: (who: string) => tap(() => t.mutation(api.floor.talk, as(who))),
    type: (who: string, begun = false) =>
      tap(() => t.mutation(api.floor.type, { ...as(who), begun })),
    stillTyping: (who: string, begun = true) =>
      tap(() => t.mutation(api.floor.stillTyping, { ...as(who), begun })),
    stillHere: (who: string) => t.mutation(api.floor.stillHere, as(who)),
    listening: (who: string) => tap(() => t.mutation(api.floor.listening, as(who))),
    finish: (who: string) => tap(() => t.mutation(api.floor.finish, as(who))),
    lastWordsSaved: (who: string) => tap(() => t.mutation(api.floor.lastWordsSaved, as(who))),
    skip: (who: string) => tap(() => t.mutation(api.floor.skip, as(who))),
    save: (who: string, said: string, save = Date.now()) =>
      tap(() => t.mutation(api.words.save, { ...as(who), words: toWords(said), save })),
    ask: (who: string, question: string) =>
      tap(() => t.mutation(api.words.ask, { ...as(who), question })),
    edit: (who: string, question: string) =>
      tap(() => t.mutation(api.words.edit, { ...as(who), question })),
    takeDown: (who: string) => tap(() => t.mutation(api.words.takeDown, as(who))),
    choose: (who: string, sentence: number) =>
      tap(() => t.mutation(api.words.choose, { ...as(who), sentence })),
    same: (who: string, leaveLine = false) =>
      tap(async () =>
        t.mutation(api.words.same, { ...as(who), step: (await stage()).step, leaveLine }),
      ),
    tapped: (who: string) => t.query(api.words.tappedSame, as(who)),
    mySentences: (who: string) => t.query(api.words.mySentences, as(who)),
    next: () =>
      tap(async () => t.mutation(api.floor.goNext, { ...host, step: (await stage()).step })),
    clear: (cleared: boolean) => tap(() => t.mutation(api.floor.clear, { ...host, cleared })),
    startTalking: async (who: string) => {
      await tap(() => t.mutation(api.floor.talk, as(who)));
      await tap(() => t.mutation(api.floor.listening, as(who)));
    },
  };
}

/** The start of a real JPEG, padded to the size asked for. */
export function jpeg(size = 100) {
  const bytes = new Uint8Array(size);
  bytes.set([0xff, 0xd8, 0xff]);
  return bytes.buffer;
}

export const PICTURE = { big: jpeg(), small: jpeg(90), frame: { x: 50, y: 50, closer: 1 } };

/** How many files are stored right now. */
export const files = (t: Backend) =>
  t.run(async (ctx) => (await ctx.db.system.query("_storage").collect()).length);
