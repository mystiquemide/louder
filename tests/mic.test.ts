// @vitest-environment edge-runtime
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { api, internal } from "../convex/_generated/api";
import { browser, makeRoom, refusal, SECOND, startBackend } from "./helpers";

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime("2026-12-24T12:00:00Z");
  vi.stubEnv("ASSEMBLYAI_API_KEY", "pretend-key");
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

/** Someone who tapped Talk. Setting the clock by hand keeps their turn open. */
async function opening() {
  const t = startBackend();
  const room = await makeRoom(t, "real");
  await room.raise("Ana");
  await room.talk("Ana");
  /** Gives Ana's turn its 2 passes back, like the next turn would. */
  const freshPasses = () =>
    t.run(async (ctx) => {
      const live = await ctx.db.query("live").first();
      await ctx.db.patch("live", live!._id, { passes: 0 });
    });
  const start = async (who = "Ana") => {
    await freshPasses();
    await t.mutation(internal.mic.start, room.as(who));
  };
  /** The same turn from another browser, so only the site's own limits are in the way. */
  const startFrom = async (who: string) => {
    await t.run(async (ctx) => {
      const hand = await ctx.db.query("hands").first();
      await ctx.db.patch("hands", hand!._id, { browser: browser(who) });
    });
    await start(who);
  };
  return { t, room, start, startFrom, freshPasses };
}

test("the fifth mic start in a minute is refused, and says how long is left", async () => {
  const { startFrom } = await opening();
  const first = Date.now() + 10;
  for (const after of [0, 20, 40, 50]) {
    vi.setSystemTime(first + after * SECOND);
    await startFrom(`person ${after}`);
  }
  vi.setSystemTime(first + 55 * SECOND);
  expect(await refusal(startFrom("b"))).toEqual({ code: "too_many", seconds: 5 });
  vi.setSystemTime(first + 60 * SECOND);
  await startFrom("c");
  vi.setSystemTime(first + 61 * SECOND);
  expect(await refusal(startFrom("d"))).toEqual({ code: "too_many", seconds: 19 });
});

test("the limit is for the whole site, not each room", async () => {
  const { t, startFrom } = await opening();
  const other = await makeRoom(t, "sample");
  await other.raise("Ben");
  await other.talk("Ben");
  for (let i = 0; i < 4; i++) await startFrom(`person ${i}`);
  const there = t.mutation(internal.mic.start, other.as("Ben"));
  expect((await refusal(there)).code).toBe("too_many");
});

test("300 mic starts a day, then the wait runs to midnight UTC", async () => {
  const { startFrom } = await opening();
  vi.setSystemTime("2026-12-24T12:01:00Z");
  for (let i = 0; i < 300; i++) {
    vi.setSystemTime(Date.now() + 15 * SECOND);
    await startFrom(`person ${i % 15}`);
  }
  vi.setSystemTime("2026-12-24T22:59:59Z");
  expect(await refusal(startFrom("new"))).toEqual({ code: "mic_done_today", seconds: 3601 });
  vi.setSystemTime("2026-12-25T00:00:00Z");
  // The refused try didn't use up any of the 4.
  for (let i = 0; i < 4; i++) await startFrom(`person ${i}`);
});

test("one browser gets 3 a minute, and being refused doesn't use up the site's", async () => {
  const { start, startFrom } = await opening();
  const first = Date.now() + 10;
  vi.setSystemTime(first);
  for (let i = 0; i < 3; i++) await start();
  vi.setSystemTime(first + 20 * SECOND);
  for (let i = 0; i < 5; i++) expect(await refusal(start())).toEqual({ code: "too_many", seconds: 40 });
  await startFrom("Ben");
  expect((await refusal(startFrom("Cy"))).code, "that was the site's fourth").toBe("too_many");
});

test("one browser gets 30 a day, and being refused doesn't use up the site's", async () => {
  const { start, startFrom } = await opening();
  vi.setSystemTime("2026-12-24T12:01:00Z");
  const later = () => vi.setSystemTime(Date.now() + 20 * SECOND);
  for (let i = 0; i < 30; i++) {
    later();
    await start();
  }
  // Counted on the site, these would run it out of its 300.
  for (let i = 0; i < 40; i++) {
    later();
    expect((await refusal(start())).code).toBe("mic_done_today");
  }
  for (let i = 0; i < 270; i++) {
    later();
    await startFrom(`person ${i % 15}`);
  }
  later();
  expect((await refusal(startFrom("new"))).code).toBe("mic_done_today");
});

test("only the person who tapped Talk can start the mic", async () => {
  const { room, start } = await opening();
  await room.raise("Ben");
  expect(await refusal(start("Ben"))).toEqual({ code: "not_your_turn" });
  expect(await refusal(start("a stranger"))).toEqual({ code: "not_your_turn" });
  await room.type("Ana");
  expect(await refusal(start())).toEqual({ code: "wrong_moment" });
});

/** Stands in for AssemblyAI. */
function pretend(answer: (init: RequestInit) => Promise<Response>) {
  const calls: { url: string; init: RequestInit }[] = [];
  vi.stubGlobal("fetch", (url: string, init: RequestInit) => {
    calls.push({ url, init });
    return answer(init);
  });
  return calls;
}

test("the pass comes back alone, asked for the right way", async () => {
  const { t, room } = await opening();
  const calls = pretend(async () => Response.json({ token: "one-time-pass", expires_in_seconds: 15 }));
  const logs = ["log", "warn", "error", "info"].map((kind) => vi.spyOn(console, kind as "log"));
  expect(await t.action(api.mic.getPass, room.as("Ana"))).toBe("one-time-pass");
  expect(calls).toHaveLength(1);
  expect(calls[0].url).toBe("https://token.assemblyai.com/v1/token");
  expect(calls[0].init.method).toBe("POST");
  expect(new Headers(calls[0].init.headers).get("Authorization")).toBe("pretend-key");
  expect(JSON.parse(calls[0].init.body as string)).toEqual({
    product: "streaming",
    expires_in_seconds: 15,
    max_session_duration_seconds: 60,
  });
  for (const log of logs) expect(log).not.toHaveBeenCalled();
});

test("no answer in 5 seconds says so", async () => {
  const { t, room } = await opening();
  pretend(
    ({ signal }) =>
      new Promise((_, reject) => signal!.addEventListener("abort", () => reject(signal!.reason))),
  );
  let settled = false;
  const refused = refusal(t.action(api.mic.getPass, room.as("Ana"))).finally(() => (settled = true));
  await vi.advanceTimersByTimeAsync(4999);
  expect(settled).toBe(false);
  await vi.advanceTimersByTimeAsync(1);
  expect(await refused).toEqual({ code: "mic_no_answer" });
});

test("a refusal, an odd answer or no internet all say the mic isn't working", async () => {
  const { t, room, freshPasses } = await opening();
  for (const answer of [
    async () => new Response("nope", { status: 401 }),
    async () => Response.json({ hello: "there" }),
    async () => Promise.reject(new TypeError("offline")),
  ]) {
    pretend(answer);
    await freshPasses();
    expect(await refusal(t.action(api.mic.getPass, room.as("Ana")))).toEqual({ code: "mic_not_working" });
  }
});

test("nobody else gets a pass, and AssemblyAI isn't even asked", async () => {
  const { t, room } = await opening();
  const calls = pretend(async () => Response.json({ token: "one-time-pass" }));
  await room.raise("Ben");
  for (const who of ["Ben", "a stranger"]) {
    expect(await refusal(t.action(api.mic.getPass, room.as(who)))).toEqual({ code: "not_your_turn" });
  }
  expect(calls).toHaveLength(0);
});

test("2 passes a turn, and the next turn gets its own 2", async () => {
  const { t, room } = await opening();
  const calls = pretend(async () => Response.json({ token: "one-time-pass" }));
  const pass = (who: string) => t.action(api.mic.getPass, room.as(who));
  await pass("Ana");
  await room.listening("Ana");
  await pass("Ana"); // the connection dropped while they talked
  expect(await refusal(pass("Ana"))).toEqual({ code: "no_more_passes" });
  expect(calls).toHaveLength(2);
  await room.raise("Ben");
  await room.next();
  await room.talk("Ben");
  await pass("Ben");
  await pass("Ben");
  expect(await refusal(pass("Ben"))).toEqual({ code: "no_more_passes" });
  expect(calls).toHaveLength(4);
});

test("a pass AssemblyAI never gave still counts, and typing still works", async () => {
  const { t, room } = await opening();
  pretend(async () => new Response("nope", { status: 500 }));
  const pass = () => refusal(t.action(api.mic.getPass, room.as("Ana")));
  expect(await pass()).toEqual({ code: "mic_not_working" });
  expect(await pass()).toEqual({ code: "mic_not_working" });
  expect(await pass()).toEqual({ code: "no_more_passes" });
  await room.type("Ana");
  await room.ask("Ana", "Why?");
  expect((await room.stage()).question).toBe("Why?");
});
