// @vitest-environment edge-runtime
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { api, internal } from "../convex/_generated/api";
import { browser, makeRoom, PICTURE, refusal, SECOND, startBackend, until, wait, type Backend } from "./helpers";

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime("2026-12-24T12:00:00Z");
});
afterEach(() => vi.useRealTimers());

type Room = Awaited<ReturnType<typeof makeRoom>>;

/** Everything a screen can keep open on a room. */
const screens = (t: Backend, room: Room, who: string) =>
  Promise.all([
    t.query(api.floor.stage, { code: room.code }),
    t.query(api.line.list, { code: room.code }),
    t.query(api.line.mine, room.as(who)),
    t.query(api.words.mySentences, room.as(who)),
    t.query(api.words.tappedSame, room.as(who)),
    t.query(api.rooms.open, { code: room.code }),
  ]);
/** Only its name is left, to say it ended. */
const ENDED = [null, null, null, null, null, expect.objectContaining({ title: "Town hall", names: [], over: true })];

/** Ana's question is up with a tap from Ben, who's in line. */
async function busy() {
  const t = startBackend();
  const room = await makeRoom(t, "real");
  await room.raise("Ana");
  await room.raise("Ben");
  await room.startTalking("Ana");
  await room.save("Ana", "Is it safe?");
  await room.finish("Ana");
  await wait(t, 4 * SECOND);
  await room.same("Ben");
  const { expiresAt } = (await t.query(api.rooms.open, { code: room.code }))!;
  return { t, room, expiresAt };
}

test("open screens go to null the moment the room ends, and stay there once it's deleted", async () => {
  const { t, room, expiresAt } = await busy();
  vi.setSystemTime(expiresAt - 1);
  expect(await screens(t, room, "Ana")).not.toContain(null);
  vi.setSystemTime(expiresAt);
  expect(await screens(t, room, "Ana")).toEqual(ENDED);
  expect(await screens(t, room, "Ben")).toEqual(ENDED);
  await t.mutation(internal.crons.deleteOld, {});
  expect(await t.run((ctx) => ctx.db.query("rooms").collect())).toEqual([]);
  expect(await screens(t, room, "Ana")).toEqual(ENDED);
});

test("a room that's half deleted still gives null", async () => {
  const { t, room, expiresAt } = await busy();
  await t.run(async (ctx) => {
    await ctx.db.delete("live", (await ctx.db.query("live").first())!._id);
  });
  vi.setSystemTime(expiresAt);
  expect(await screens(t, room, "Ana")).toEqual(ENDED);
});

test("a code that never existed gives null everywhere", async () => {
  const { t, room } = await busy();
  expect(await screens(t, { ...room, code: "AEIO", as: () => ({ code: "AEIO", browser: "x" }) }, "Ana")).toEqual(Array(6).fill(null));
});

test("every change to an ended room still says no_room", async () => {
  const { t, room, expiresAt } = await busy();
  await until(t, expiresAt);
  const me = room.as("Ana");
  const host = { code: room.code, hostKey: room.hostKey };
  for (const change of [
    () => t.mutation(api.line.raise, { ...me, name: "Ana" }),
    () => t.mutation(api.line.lower, me),
    () => t.mutation(api.floor.talk, me),
    () => t.mutation(api.floor.type, { ...me, begun: false }),
    () => t.mutation(api.floor.stillTyping, { ...me, begun: true }),
    () => t.mutation(api.floor.stillHere, me),
    () => t.mutation(api.floor.listening, me),
    () => t.mutation(api.floor.finish, me),
    () => t.mutation(api.floor.lastWordsSaved, me),
    () => t.mutation(api.floor.skip, me),
    () => t.mutation(api.floor.goNext, { ...host, step: 1 }),
    () => t.mutation(api.floor.clear, { ...host, cleared: true }),
    () => t.mutation(api.words.save, { ...me, words: [], save: 1 }),
    () => t.mutation(api.words.ask, { ...me, question: "Why?" }),
    () => t.mutation(api.words.choose, { ...me, sentence: 0 }),
    () => t.mutation(api.words.same, { ...me, step: 1, leaveLine: false }),
    () => t.mutation(api.rooms.rename, { ...host, title: "Late" }),
    () => t.mutation(api.rooms.setLights, { ...host, dark: true }),
    () => t.mutation(api.pictures.add, { ...host, browser: browser("host"), ...PICTURE }),
    () => t.mutation(api.pictures.move, { ...host, frame: PICTURE.frame }),
    () => t.mutation(api.pictures.remove, host),
    () => t.mutation(api.names.save, { ...host, names: [] }),
    () => t.action(api.mic.getPass, me),
  ]) {
    expect(await refusal(change())).toEqual({ code: "no_room" });
  }
});
