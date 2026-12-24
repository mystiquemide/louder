// @vitest-environment edge-runtime
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { api, internal } from "../convex/_generated/api";
import { browser, files, jpeg, makeRoom, PICTURE, refusal, SECOND, startBackend } from "./helpers";

const DAY = 24 * 3600 * SECOND;

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime("2026-12-24T12:00:00Z");
});
afterEach(() => vi.useRealTimers());

async function event(t = startBackend()) {
  const { code, hostKey } = await makeRoom(t, "real");
  const host = { code, hostKey };
  return {
    t,
    code,
    host,
    add: (changes: Partial<typeof PICTURE> & { browser?: string; hostKey?: string } = {}) =>
      t.mutation(api.pictures.add, { ...host, browser: browser("host"), ...PICTURE, ...changes }),
    picture: async () => (await t.query(api.rooms.open, { code }))?.picture,
  };
}

test("a picture goes on the event in both sizes, and only the one before it is kept", async () => {
  const { t, add, picture } = await event();
  expect(await picture()).toBeNull();
  await add({ frame: { x: 10, y: 90, closer: 2.5 } });
  const first = await picture();
  expect(first?.frame).toEqual({ x: 10, y: 90, closer: 2.5 });
  expect(first?.big).not.toBe(first?.small);
  expect(await files(t)).toBe(2);
  await add({ big: jpeg(200) });
  expect((await picture())?.big).not.toBe(first?.big);
  await add({ frame: { x: 50, y: 50, closer: 0 } });
  expect(await files(t)).toBe(4);
});

test("moving a picture changes no file and isn't counted", async () => {
  const { t, host, add, picture } = await event();
  await add();
  const before = await picture();
  const frame = { x: 0, y: 100, closer: 3 };
  for (let i = 0; i < 10; i++) await t.mutation(api.pictures.move, { ...host, frame });
  expect(await picture()).toEqual({ ...before, frame });
  for (let i = 0; i < 4; i++) await add();
  expect((await refusal(add())).code).toBe("no_more_pictures");
});

test("removing takes the files too, and one that was stopped only takes itself", async () => {
  const { t, host, add, picture } = await event();
  const stopped = await add();
  await add();
  await t.mutation(api.pictures.remove, { ...host, only: stopped });
  const kept = await picture();
  expect(kept).not.toBeNull();
  const last = await add();
  await t.mutation(api.pictures.remove, { ...host, only: last });
  expect(await picture()).toEqual(kept);
  expect(await files(t)).toBe(2);
  await add();
  await t.mutation(api.pictures.remove, host);
  expect(await picture()).toBeNull();
  expect(await files(t)).toBe(0);
  await t.mutation(api.pictures.remove, host);
});

test("nobody without the host key can add, move or remove one", async () => {
  const { t, code, add, picture } = await event();
  await add();
  const before = await picture();
  const guess = { code, hostKey: "0".repeat(64) };
  const tries = [
    add(guess),
    t.mutation(api.pictures.move, { ...guess, frame: PICTURE.frame }),
    t.mutation(api.pictures.remove, guess),
  ];
  for (const one of tries) expect((await refusal(one)).code).toBe("not_host");
  expect(await picture()).toEqual(before);
});

test("too big, not a JPEG, or a frame out of range is refused and leaves nothing behind", async () => {
  const { t, add, picture } = await event();
  const text = new TextEncoder().encode("hello").buffer as ArrayBuffer;
  const wrong = [
    { big: jpeg(400_001) },
    { small: jpeg(120_001) },
    { big: text },
    { small: new ArrayBuffer(0) },
    { frame: { x: -1, y: 50, closer: 1 } },
    { frame: { x: 50, y: 101, closer: 1 } },
    { frame: { x: 50, y: 50, closer: -0.1 } },
    { frame: { x: NaN, y: 50, closer: 1 } },
  ];
  for (const changes of wrong) expect((await refusal(add(changes))).code).toBe("bad_picture");
  expect(await picture()).toBeNull();
  expect(await files(t)).toBe(0);
  await add({ big: jpeg(400_000), small: jpeg(120_000) });
});

test("5 pictures a day from one browser, a refused one isn't counted, and midnight UTC starts over", async () => {
  const { t, add } = await event();
  for (let i = 0; i < 5; i++) {
    await add();
    await refusal(add({ big: new ArrayBuffer(1) }));
  }
  expect(await refusal(add())).toEqual({ code: "no_more_pictures", seconds: 12 * 3600 });
  expect(await files(t)).toBe(4);
  await add({ browser: browser("someone else") });
  vi.setSystemTime("2026-12-25T00:00:00Z");
  await add();
});

test("60 pictures a day in all", async () => {
  const { add } = await event();
  for (let i = 0; i < 60; i++) await add({ browser: browser(`host ${i % 12}`) });
  expect((await refusal(add({ browser: browser("one more") }))).code).toBe("no_more_pictures");
});

test("the name and the picture stay a week after the event, then go with the files", async () => {
  const { t, code, host, add } = await event();
  await add({ frame: { x: 20, y: 30, closer: 2 } });
  const before = (await t.query(api.rooms.open, { code }))!;
  const left = () => t.query(api.rooms.open, { code });
  const cleanUp = () => t.mutation(internal.crons.deleteOld, {});
  const shown = { ...before, names: [], dark: false, over: true };

  vi.setSystemTime(before.expiresAt);
  expect(await left()).toEqual(shown);
  await cleanUp();
  expect(await left()).toEqual(shown);
  expect(await t.run((ctx) => ctx.db.query("rooms").collect())).toEqual([]);
  const row = await t.run((ctx) => ctx.db.query("ended").first());
  expect(Object.keys(row!).sort()).toEqual(["_creationTime", "_id", "code", "endedAt", "picture", "title"]);
  expect(await t.query(api.rooms.isHost, host)).toBe(false);
  expect((await refusal(add())).code).toBe("no_room");

  vi.setSystemTime(before.expiresAt + 7 * DAY - 1);
  await cleanUp();
  expect(await left()).toEqual(shown);
  expect(await files(t)).toBe(2);
  vi.setSystemTime(before.expiresAt + 7 * DAY);
  await cleanUp();
  expect(await left()).toBeNull();
  expect(await files(t)).toBe(0);
});

test("a sample room leaves nothing behind", async () => {
  const t = startBackend();
  const { code } = await makeRoom(t, "sample");
  vi.setSystemTime(Date.now() + 3600 * SECOND);
  expect(await t.query(api.rooms.open, { code })).toBeNull();
  await t.mutation(internal.crons.deleteOld, {});
  expect(await t.run((ctx) => ctx.db.query("ended").collect())).toEqual([]);
});

test("a code isn't used again while its event is kept", async () => {
  const t = startBackend();
  const used = "BBBB";
  await t.run((ctx) => ctx.db.insert("ended", { code: used, title: "Old", endedAt: Date.now() }));
  const picks = [0, 0, 0, 0, 0.99, 0.99, 0.99, 0.99];
  const random = vi.spyOn(Math, "random").mockImplementation(() => picks.shift() ?? 0.5);
  const { code } = await t.mutation(api.rooms.createSample, { browser: browser("ana") });
  random.mockRestore();
  expect(code).toBe("ZZZZ");
});
