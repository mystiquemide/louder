// @vitest-environment edge-runtime
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { api } from "../convex/_generated/api";
import { recall } from "../src/keep";
import { addMyEvent, changeMyEvent, deleteMyEvent, type MyEvent } from "../src/myEvents";
import { browser, files, makeRoom, PICTURE, refusal, startBackend, wait } from "./helpers";

const store = new Map<string, string>();
let full = false;

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime("2026-12-25T12:00:00Z");
  store.clear();
  full = false;
  vi.stubGlobal("window", new EventTarget());
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      if (full) throw new Error("No room left");
      store.set(key, value);
    },
    removeItem: (key: string) => store.delete(key),
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

const mine = () => JSON.parse(recall("events") ?? "[]") as MyEvent[];

/** Ana and Ben each got a question up. Ben's is still there. */
async function twoAsked() {
  const t = startBackend();
  const room = await makeRoom(t, "real");
  const host = { code: room.code, hostKey: room.hostKey };
  for (const [who, question] of [["Ana", "Is the pool open?"], ["Ben", "Who pays for it?"]]) {
    await room.raise(who);
    if (who === "Ben") await room.next();
    await room.type(who);
    await room.ask(who, question);
  }
  const asked = () => t.query(api.words.allAsked, host);
  return { t, room, host, asked };
}

test("only the host can end an event, or read all its questions", async () => {
  const { t, room } = await twoAsked();
  for (const hostKey of ["", "nope", room.hostKey.toUpperCase() + "x"]) {
    const other = { code: room.code, hostKey };
    expect(await refusal(t.mutation(api.rooms.end, other))).toEqual({ code: "not_host" });
    expect(await t.query(api.words.allAsked, other)).toBe(null);
  }
  expect(await t.query(api.rooms.open, { code: room.code })).toMatchObject({ over: false });
});

test("nobody can end the sample", async () => {
  const t = startBackend();
  const { code } = await makeRoom(t, "sample");
  expect(await refusal(t.mutation(api.rooms.end, { code, hostKey: "" }))).toEqual({ code: "not_host" });
});

test("an ended event refuses new hands, says it's over and is emptied straight away", async () => {
  const { t, room, host } = await twoAsked();
  await t.mutation(api.pictures.add, { ...host, ...PICTURE, browser: browser("maker") });
  expect(await t.mutation(api.rooms.end, host)).toEqual(["Is the pool open?", "Who pays for it?"]);
  expect(await refusal(room.raise("Cat"))).toEqual({ code: "no_room" });
  expect(await refusal(t.mutation(api.rooms.end, host))).toEqual({ code: "no_room" });
  expect(await t.query(api.floor.stage, { code: room.code })).toBe(null);
  await wait(t, 10);
  expect(await t.run(async (ctx) => (await ctx.db.query("questions").collect()).length)).toBe(0);
  expect(await t.query(api.rooms.open, { code: room.code })).toMatchObject({
    title: "Town hall",
    over: true,
    picture: expect.anything(),
  });
  expect(await files(t)).toBe(2);
});

test("the host gets the last words of each question, and never a name", async () => {
  const { room, asked } = await twoAsked();
  await room.edit("Ben", "Who pays for the pool?");
  await room.clear(true);
  // Strings and nothing else, so there's nowhere for a name to be.
  expect(await asked()).toEqual(["Is the pool open?", "Who pays for the pool?"]);
});

test("a question its asker took down is left out", async () => {
  const { room, asked } = await twoAsked();
  await room.takeDown("Ben");
  expect(await asked()).toEqual(["Is the pool open?"]);
});

test("deleting an event takes it and its questions out of the browser, for good", () => {
  addMyEvent({ code: "MAPL", hostKey: "one", title: "Maple Street" });
  addMyEvent({ code: "LNCN", hostKey: "two", title: "Lincoln PTA" });
  const [lincoln, maple] = mine();
  expect([lincoln.title, maple.title]).toEqual(["Lincoln PTA", "Maple Street"]);
  changeMyEvent(lincoln.id, { questions: ["Is the pool open?"] });
  expect(store.get("louder.events")).toContain("Is the pool open?");
  deleteMyEvent(lincoln.id);
  changeMyEvent(lincoln.id, { questions: ["Is the pool open?"] });
  expect(mine().map((one) => one.title)).toEqual(["Maple Street"]);
  expect(store.get("louder.events")).not.toContain("pool");
  deleteMyEvent(maple.id);
  expect(store.has("louder.events")).toBe(false);
});

test("a full browser keeps the list it had, and nothing breaks", () => {
  addMyEvent({ code: "MAPL", hostKey: "one", title: "Maple Street" });
  full = true;
  addMyEvent({ code: "LNCN", hostKey: "two", title: "Lincoln PTA" });
  changeMyEvent(mine()[0].id, { questions: ["Is the pool open?"] });
  expect(mine()).toMatchObject([{ title: "Maple Street", questions: [] }]);
});
