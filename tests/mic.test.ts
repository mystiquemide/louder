// @vitest-environment edge-runtime
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { internal } from "../convex/_generated/api";
import { makeRoom, refusal, SECOND, startBackend } from "./helpers";

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime("2026-12-24T12:00:00Z");
});
afterEach(() => vi.useRealTimers());

/** Someone who tapped Talk. Setting the clock by hand keeps their turn open. */
async function opening() {
  const t = startBackend();
  const room = await makeRoom(t, "real");
  await room.raise("Ana");
  await room.talk("Ana");
  const start = (who = "Ana") => t.mutation(internal.mic.start, room.as(who));
  return { t, room, start };
}

test("the fifth mic start in a minute is refused, and says how long is left", async () => {
  const { start } = await opening();
  const first = Date.now() + 10;
  for (const after of [0, 20, 40, 50]) {
    vi.setSystemTime(first + after * SECOND);
    await start();
  }
  vi.setSystemTime(first + 55 * SECOND);
  expect(await refusal(start())).toEqual({ code: "too_many", seconds: 5 });
  vi.setSystemTime(first + 60 * SECOND);
  await start();
  vi.setSystemTime(first + 61 * SECOND);
  expect(await refusal(start())).toEqual({ code: "too_many", seconds: 19 });
});

test("the limit is for the whole site, not each room", async () => {
  const { t, start } = await opening();
  const other = await makeRoom(t, "sample");
  await other.raise("Ben");
  await other.talk("Ben");
  for (let i = 0; i < 4; i++) await start();
  const there = t.mutation(internal.mic.start, other.as("Ben"));
  expect((await refusal(there)).code).toBe("too_many");
});

test("100 mic starts a day, then the wait runs to midnight UTC", async () => {
  const { start } = await opening();
  vi.setSystemTime("2026-12-24T12:01:00Z");
  for (let i = 0; i < 100; i++) {
    vi.setSystemTime(Date.now() + 15 * SECOND);
    await start();
  }
  vi.setSystemTime("2026-12-24T22:59:59Z");
  expect(await refusal(start())).toEqual({ code: "too_many", seconds: 3601 });
  vi.setSystemTime("2026-12-25T00:00:00Z");
  // The refused try didn't use up any of the 4.
  for (let i = 0; i < 4; i++) await start();
});

test("only the person who tapped Talk can start the mic", async () => {
  const { room, start } = await opening();
  await room.raise("Ben");
  expect(await refusal(start("Ben"))).toEqual({ code: "not_your_turn" });
  expect(await refusal(start("a stranger"))).toEqual({ code: "not_your_turn" });
  await room.type("Ana");
  expect(await refusal(start())).toEqual({ code: "wrong_moment" });
});
