// @vitest-environment edge-runtime
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { api } from "../convex/_generated/api";
import { browser, refusal, SECOND, startBackend, type Backend } from "./helpers";

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime("2026-12-24T12:00:00Z");
});
afterEach(() => vi.useRealTimers());

async function sampleRoom(t: Backend) {
  const { code } = await t.mutation(api.rooms.createSample, { browser: browser("maker") });
  return {
    code,
    raise: async (who: string, name = who) => {
      await t.mutation(api.line.raise, { code, browser: browser(who), name });
      vi.advanceTimersByTime(10);
    },
    lower: (who: string) => t.mutation(api.line.lower, { code, browser: browser(who) }),
    mine: (who: string) => t.query(api.line.mine, { code, browser: browser(who) }),
    list: () => t.query(api.line.list, { code }),
  };
}

test("lowering a hand moves everyone behind it up", async () => {
  const room = await sampleRoom(startBackend());
  for (const who of ["Ana", "Ben", "Cam", "Dee"]) await room.raise(who);
  const before = await room.list();
  await room.lower("Cam");
  expect(await room.mine("Cam")).toBeNull();
  const after = await room.list();
  expect(after.waiting).toBe(before.waiting - 1);
  expect(after.next).toEqual(before.next.filter((name) => name !== "Cam"));
  await room.raise("Cam");
  expect((await room.list()).next.at(-1)).toBe("Cam");
});

test("one browser has one hand, and coming back finds it in the same place", async () => {
  const room = await sampleRoom(startBackend());
  for (const who of ["Ana", "Ben", "Cam"]) await room.raise(who);
  const before = await room.mine("Cam");
  vi.advanceTimersByTime(5 * SECOND);
  await room.raise("Cam", "Someone else");
  expect(await room.mine("Cam")).toEqual(before);
  expect((await room.list()).next.filter((name) => name === "Cam")).toHaveLength(1);
});

test("names are one line of up to 20 letters, or Someone in the room", async () => {
  const room = await sampleRoom(startBackend());
  await room.raise("a", "   ");
  await room.raise("b", "  Dana \n from the   front office upstairs ");
  expect((await room.mine("a"))?.name).toBe("Someone in the room");
  expect((await room.mine("b"))?.name).toBe("Dana from the front");
});

test("a room that isn't there has no line, and nothing private is sent", async () => {
  const room = await sampleRoom(startBackend());
  await room.raise("Ana");
  const sent = JSON.stringify([await room.mine("Ana"), await room.list()]);
  expect(sent).not.toContain("browser");
  const t = startBackend();
  const call = t.mutation(api.line.raise, { code: "BBBB", browser: browser("a"), name: "" });
  expect(await refusal(call)).toEqual({ code: "no_room" });
});
