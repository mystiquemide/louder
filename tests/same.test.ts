// @vitest-environment edge-runtime
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { api } from "../convex/_generated/api";
import { makeRoom, refusal, SECOND, startBackend, wait } from "./helpers";

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime("2026-12-24T12:00:00Z");
});
afterEach(() => vi.useRealTimers());

/** Ana's question is up, with Ben and Cam in line behind it. */
async function asked() {
  const t = startBackend();
  const room = await makeRoom(t, "real");
  for (const who of ["Ana", "Ben", "Cam"]) await room.raise(who);
  await room.startTalking("Ana");
  await room.save("Ana", "Is it safe? Who decides?");
  await room.finish("Ana");
  await wait(t, 4 * SECOND);
  return { t, room };
}
const count = async (room: Awaited<ReturnType<typeof makeRoom>>) => (await room.stage()).shared;

test("each browser counts once, with or without a hand up", async () => {
  const { room } = await asked();
  expect(await count(room)).toBe(0);
  await room.same("Ben");
  await room.same("Ben");
  expect(await count(room)).toBe(1);
  await room.same("someone watching");
  expect(await count(room)).toBe(2);
  expect(await room.tapped("Ben")).toBe(true);
  expect(await room.tapped("Cam")).toBe(false);
});

test("the asker can't count their own", async () => {
  const { room } = await asked();
  expect(await refusal(room.same("Ana"))).toEqual({ code: "your_own_question" });
  expect(await count(room)).toBe(0);
});

test("tapping keeps your spot unless you give it up", async () => {
  const { room } = await asked();
  await room.same("Ben");
  expect((await room.mine("Ben"))?.place).toBe(1);
  await room.same("Ben", true);
  expect(await room.mine("Ben")).toBeNull();
  expect((await room.mine("Cam"))?.place).toBe(1);
  expect(await count(room)).toBe(1);
});

test("a late tap, or one with nothing on the stage, doesn't count", async () => {
  const { t, room } = await asked();
  const { step } = await room.stage();
  await room.clear(true);
  expect((await room.stage()).shared).toBe(0);
  expect(await refusal(room.same("Cam"))).toEqual({ code: "wrong_moment" });
  await room.next();
  const late = t.mutation(api.words.same, { ...room.as("Cam"), step, leaveLine: false });
  expect(await refusal(late)).toEqual({ code: "wrong_moment" });
  expect(await refusal(room.same("Cam"))).toEqual({ code: "wrong_moment" });
  expect(await room.tapped("Cam")).toBe(false);
});

test("picking another sentence starts the count over", async () => {
  const { room } = await asked();
  await room.same("Ben");
  await room.choose("Ana", 1);
  expect(await count(room)).toBe(1); // the same sentence again
  await room.choose("Ana", 0);
  expect(await count(room)).toBe(0);
  await room.same("Ben");
  expect(await count(room)).toBe(1);
});

test("the count stops at 500, and a tap after that can still leave the line", async () => {
  const { t, room } = await asked();
  await t.run(async (ctx) => {
    const [question] = await ctx.db.query("questions").collect();
    await ctx.db.patch("questions", question._id, { shared: 499 });
  });
  await room.same("Ben");
  expect(await count(room)).toBe(500);
  await room.same("Cam", true);
  expect(await count(room)).toBe(500);
  expect(await room.tapped("Cam")).toBe(false);
  expect(await room.mine("Cam")).toBeNull();
  expect(await t.run((ctx) => ctx.db.query("taps").collect())).toHaveLength(1);
});
