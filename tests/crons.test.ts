// @vitest-environment edge-runtime
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { internal } from "../convex/_generated/api";
import crons from "../convex/crons";
import { browser, makeRoom, refusal, SECOND, startBackend, until, wait, type Backend } from "./helpers";

const HOUR = 3600 * SECOND;
const START = Date.parse("2026-12-24T12:00:00Z");

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(START);
});
afterEach(() => {
  vi.useRealTimers();
});

/** Runs the hourly job and every batch it starts. Gives back how many batches that took. */
async function cleanUp(t: Backend) {
  const batches = () =>
    t.run(async (ctx) => {
      const jobs = await ctx.db.system.query("_scheduled_functions").collect();
      return jobs.filter((job) => job.name.includes("deleteOld")).length;
    });
  const before = await batches();
  await t.mutation(internal.crons.deleteOld, {});
  for (let last = before, now = await batches(); now > last; last = now, now = await batches()) await wait(t, 5);
  return 1 + (await batches()) - before;
}

const count = (t: Backend) =>
  t.run(async (ctx) => ({
    rooms: (await ctx.db.query("rooms").collect()).length,
    live: (await ctx.db.query("live").collect()).length,
    hands: (await ctx.db.query("hands").collect()).length,
    questions: (await ctx.db.query("questions").collect()).length,
    taps: (await ctx.db.query("taps").collect()).length,
  }));

/** One question up with a tap on it, and one person still in line. */
async function busyRoom(t: Backend, kind: "sample" | "real") {
  const room = await makeRoom(t, kind);
  await room.raise("ana");
  await room.startTalking("ana");
  await room.save("ana", "When does the new library open?");
  await room.finish("ana");
  await wait(t, 5 * SECOND);
  await room.same("ben");
  if (kind === "real") await room.raise("cy");
  return room;
}

test("runs every hour", () => {
  expect(Object.values(crons.crons).map((job) => job.schedule)).toEqual([{ type: "interval", hours: 1 }]);
});

test("an expired room goes with everything in it, and a live one stays", async () => {
  const t = startBackend();
  const old = await busyRoom(t, "sample");
  const live = await busyRoom(t, "real");
  expect(await count(t)).toEqual({ rooms: 2, live: 2, hands: 3, questions: 2, taps: 2 });

  const { expiresAt } = (await t.run((ctx) => ctx.db.query("rooms").first()))!;
  await until(t, expiresAt - 1);
  await cleanUp(t);
  expect((await count(t)).rooms).toBe(2);

  await until(t, expiresAt + 5);
  await live.raise("dee");
  const before = await live.stage();
  expect(await cleanUp(t)).toBe(1);
  expect(await count(t)).toEqual({ rooms: 1, live: 1, hands: 3, questions: 1, taps: 1 });
  expect((await refusal(old.stage())).code).toBe("no_room");
  expect(await live.stage()).toEqual(before);
  expect(before).toMatchObject({ stage: "waiting", name: "dee" });
});

test("a crowded room goes in batches, and the words on its stage go too", async () => {
  const t = startBackend();
  const crowded = await makeRoom(t, "sample");
  await crowded.raise("ana");
  await crowded.startTalking("ana");
  await crowded.save("ana", "some words nobody should keep");
  await t.run(async (ctx) => {
    const room = (await ctx.db.query("rooms").first())!;
    for (let i = 0; i < 250; i++) {
      await ctx.db.insert("hands", {
        room: room._id, browser: browser(`p${i}`), name: `P${i}`, state: "waiting", using: null, raisedAt: i,
      });
    }
    await ctx.db.patch("rooms", room._id, { expiresAt: Date.now() });
  });
  // 1 room, 1 stage and 251 hands, 100 at a time.
  expect(await cleanUp(t)).toBe(3);
  expect(await count(t)).toEqual({ rooms: 0, live: 0, hands: 0, questions: 0, taps: 0 });
});

test("many old rooms all go", async () => {
  const t = startBackend();
  await t.run(async (ctx) => {
    for (let i = 0; i < 230; i++) {
      await ctx.db.insert("rooms", {
        code: `R${i}`, title: "Old", kind: "sample", names: [], floor: null, expiresAt: START - i,
      });
    }
  });
  expect(await cleanUp(t)).toBe(3);
  expect((await count(t)).rooms).toBe(0);
});

test("a timer still running in an expired room does nothing", async () => {
  const t = startBackend();
  const room = await makeRoom(t, "sample");
  await room.raise("ana");
  const hands = () => t.run((ctx) => ctx.db.query("hands").collect());
  await t.run(async (ctx) => {
    const { _id } = (await ctx.db.query("rooms").first())!;
    await ctx.db.patch("rooms", _id, { expiresAt: Date.now() });
    await ctx.db.delete((await ctx.db.query("live").first())!._id);
  });
  await wait(t, 11 * SECOND);
  expect((await hands())[0].state).toBe("up");
  const failed = await t.run(async (ctx) =>
    (await ctx.db.system.query("_scheduled_functions").collect()).filter((job) => job.state.kind === "failed"),
  );
  expect(failed).toEqual([]);
});

test("a page copy goes after a day", async () => {
  const t = startBackend();
  await t.run(async (ctx) => {
    await ctx.db.insert("pages", { url: "https://a.example.com/", names: [], readAt: START - 24 * HOUR });
    await ctx.db.insert("pages", { url: "https://b.example.com/", names: [], readAt: START - 24 * HOUR + 1000 });
  });
  await cleanUp(t);
  const left = await t.run((ctx) => ctx.db.query("pages").collect());
  expect(left.map((page) => page.url)).toEqual(["https://b.example.com/"]);
});
