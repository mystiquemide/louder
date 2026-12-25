// @vitest-environment edge-runtime
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { api } from "../convex/_generated/api";
import { browser, refusal, SECOND, startBackend } from "./helpers";

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime("2026-12-24T12:00:00Z");
});
afterEach(() => vi.useRealTimers());

const HOUR = 3600 * SECOND;

test("a sample room lasts an hour and a real one lasts a day", async () => {
  const t = startBackend();
  const sample = await t.mutation(api.rooms.createSample, { browser: browser("a") });
  const real = await t.mutation(api.rooms.createEvent, {
    browser: browser("a"),
    title: "  PTA   night ",
  });
  expect(sample.code).toMatch(/^[CDFGHJKMNPQRSTVWXYZ]{4}$/);
  expect(await t.query(api.rooms.open, { code: real.code })).toEqual({
    code: real.code,
    title: "PTA night",
    kind: "real",
    names: [],
    dark: false,
    colors: "louder",
    picture: null,
    over: false,
    expiresAt: Date.now() + 24 * HOUR,
  });

  vi.advanceTimersByTime(HOUR - 1);
  expect(await t.query(api.rooms.open, sample)).not.toBeNull();
  vi.advanceTimersByTime(1);
  expect(await t.query(api.rooms.open, sample)).toBeNull();
  vi.advanceTimersByTime(23 * HOUR - 1);
  expect(await t.query(api.rooms.open, { code: real.code })).not.toBeNull();
  vi.advanceTimersByTime(1);
  expect(await t.query(api.rooms.open, { code: real.code })).toMatchObject({ over: true, names: [] });
});

test("a code opens in any case, and a wrong one opens nothing", async () => {
  const t = startBackend();
  const { code } = await t.mutation(api.rooms.createSample, { browser: browser("a") });
  expect((await t.query(api.rooms.open, { code: ` ${code.toLowerCase()} ` }))?.code).toBe(code);
  expect(await t.query(api.rooms.open, { code: "AEIO" })).toBeNull();
});

test("the host key works, and is only stored scrambled", async () => {
  const t = startBackend();
  const { code, hostKey } = await t.mutation(api.rooms.createEvent, {
    browser: browser("a"),
    title: "Town hall",
  });
  const sample = await t.mutation(api.rooms.createSample, { browser: browser("a") });
  expect(await t.query(api.rooms.isHost, { code, hostKey })).toBe(true);
  expect(await t.query(api.rooms.isHost, { code, hostKey: "guess" })).toBe(false);
  expect(await t.query(api.rooms.isHost, { ...sample, hostKey: "" })).toBe(false);

  const stored = JSON.stringify(await t.run((ctx) => ctx.db.query("rooms").collect()));
  expect(stored).not.toContain(hostKey);
  const sent = JSON.stringify(await t.query(api.rooms.open, { code }));
  expect(sent).not.toContain(hostKey);
  expect(sent).not.toContain("hostKeyHash");
});

test.each([
  ["sample rooms", 10],
  ["events", 5],
] as const)("one browser gets its share of %s in any hour: %i", async (what, share) => {
  const t = startBackend();
  const make = (name: string): Promise<unknown> =>
    what === "events"
      ? t.mutation(api.rooms.createEvent, { browser: browser(name), title: "Town hall" })
      : t.mutation(api.rooms.createSample, { browser: browser(name) });
  const first = Date.now();
  for (let i = 0; i < share; i++) {
    await make("a");
    vi.advanceTimersByTime(10);
  }
  vi.setSystemTime(first + HOUR - SECOND);
  expect(await refusal(make("a"))).toEqual({ code: "too_many", seconds: 1 });
  await make("someone else");
  vi.setSystemTime(first + HOUR);
  await make("a");
  // Only the first place is free again. The next one opens 10 ms later.
  expect(await refusal(make("a"))).toEqual({ code: "too_many", seconds: 1 });
});

test("the whole site gets 60 sample rooms a minute", async () => {
  const t = startBackend();
  for (let i = 0; i < 60; i++) {
    await t.mutation(api.rooms.createSample, { browser: browser(`n${i % 6}`) });
  }
  expect(await refusal(t.mutation(api.rooms.createSample, { browser: browser("late") }))).toEqual({
    code: "too_many",
    seconds: 60,
  });
  vi.advanceTimersByTime(60 * SECOND);
  await t.mutation(api.rooms.createSample, { browser: browser("late") });
});

test("the whole site gets 60 events in any hour, however they're spread", async () => {
  const t = startBackend();
  const make = (name: string) =>
    t.mutation(api.rooms.createEvent, { browser: browser(name), title: "Town hall" });
  // 30 now and 30 at 59 minutes, so an hour that resets on the clock would let 60 more in.
  const first = Date.now();
  for (let i = 0; i < 30; i++) await make(`n${i % 6}`);
  vi.setSystemTime(first + HOUR - 60 * SECOND);
  for (let i = 0; i < 30; i++) await make(`m${i % 6}`);
  expect(await refusal(make("late"))).toEqual({ code: "too_many", seconds: 60 });
  await t.mutation(api.rooms.createSample, { browser: browser("late") });
  vi.setSystemTime(first + HOUR);
  for (let i = 0; i < 30; i++) await make(`o${i % 6}`);
  expect(await refusal(make("late"))).toEqual({ code: "too_many", seconds: 3540 });
});

test("a missing title or a made-up browser id is refused", async () => {
  const t = startBackend();
  const make = (title: string, id = browser("a")) =>
    refusal(t.mutation(api.rooms.createEvent, { browser: id, title }));
  expect((await make("  ")).code).toBe("bad_title");
  expect((await make("x".repeat(81))).code).toBe("bad_title");
  expect((await make("Town hall", "short")).code).toBe("bad_browser");
});

test("only the host can rename an event, and the title has the same rules", async () => {
  const t = startBackend();
  const { code, hostKey } = await t.mutation(api.rooms.createEvent, {
    browser: browser("a"),
    title: "Town hall",
  });
  const rename = (title: string, key = hostKey) =>
    t.mutation(api.rooms.rename, { code, hostKey: key, title });
  await rename("  Maple   Street ");
  expect((await t.query(api.rooms.open, { code }))?.title).toBe("Maple Street");
  expect((await refusal(rename(" "))).code).toBe("bad_title");
  expect((await refusal(rename("x".repeat(81)))).code).toBe("bad_title");
  expect((await refusal(rename("Mine now", "wrong"))).code).toBe("not_host");
});

test("only the host can turn the lights down, and everyone's screen hears about it", async () => {
  const t = startBackend();
  const { code, hostKey } = await t.mutation(api.rooms.createEvent, {
    browser: browser("a"),
    title: "Town hall",
  });
  const lights = (dark: boolean, key = hostKey) =>
    t.mutation(api.rooms.setLights, { code, hostKey: key, dark });
  const isDark = async () => (await t.query(api.rooms.open, { code }))?.dark;
  expect(await isDark()).toBe(false);
  await lights(true);
  expect(await isDark()).toBe(true);
  expect((await refusal(lights(false, "wrong"))).code).toBe("not_host");
  expect(await isDark()).toBe(true);
  await lights(false);
  expect(await isDark()).toBe(false);
});

test("an 8 is read as the B it looks like, for codes from before", async () => {
  const t = startBackend();
  const { code } = await t.mutation(api.rooms.createSample, { browser: browser("a") });
  await t.run(async (ctx) => {
    const room = await ctx.db.query("rooms").first();
    await ctx.db.patch("rooms", room!._id, { code: "BKWR" });
  });
  expect((await t.query(api.rooms.open, { code: "8kwr" }))?.code).toBe("BKWR");
  expect(await t.query(api.rooms.open, { code })).toBeNull();
});
