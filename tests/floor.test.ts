// @vitest-environment edge-runtime
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { api, internal } from "../convex/_generated/api";
import { makeRoom, refusal, SECOND, startBackend, until, wait, type Backend } from "./helpers";

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime("2026-12-24T12:00:00Z");
});
afterEach(() => vi.useRealTimers());

const QUESTION = "Is there a number we can call at night?";

/** Puts a found question in by hand. */
async function find(t: Backend, question = QUESTION) {
  await t.run(async (ctx) => {
    const live = await ctx.db.query("live").first();
    await ctx.db.patch("live", live!._id, { question });
  });
}

test("the first hand gets the floor and has 20 seconds to answer", async () => {
  const t = startBackend();
  const room = await makeRoom(t, "real");
  expect(await room.stage()).toMatchObject({ stage: "empty", name: null, endsAt: null });
  await room.raise("Ana");
  const up = Date.now();
  await room.raise("Ben");
  expect(await room.state("Ana")).toBe("up");
  expect((await room.mine("Ben"))?.place).toBe(1);
  expect(await room.stage()).toMatchObject({ stage: "waiting", name: "Ana", endsAt: up + 20 * SECOND });

  await until(t, up + 20 * SECOND - 1);
  expect(await room.state("Ana")).toBe("up");
  await until(t, up + 20 * SECOND);
  expect(await room.state("Ana")).toBe("missed");
  expect(await room.state("Ben")).toBe("up");
  await wait(t, 20 * SECOND);
  expect(await room.stage()).toMatchObject({ stage: "empty", name: null });
});

test("the mic has 20 seconds to open", async () => {
  const t = startBackend();
  const room = await makeRoom(t, "real");
  await room.raise("Ana");
  await wait(t, 9 * SECOND);
  await room.talk("Ana");
  await wait(t, 20 * SECOND - 1);
  expect(await room.mine("Ana")).toMatchObject({ state: "opening", using: "spoken" });
  await wait(t, 1);
  expect(await room.state("Ana")).toBe("missed");
});

/** Moves the clock with their phone open on the typing screen, saying so every 5 seconds. */
async function stayUntil(t: Backend, room: Awaited<ReturnType<typeof makeRoom>>, who: string, moment: number) {
  while (Date.now() + 5 * SECOND < moment) {
    await wait(t, 5 * SECOND);
    await room.stillHere(who);
  }
  await until(t, moment);
}

test("typing has 60 seconds after a 20 second start, even after the mic failed, and tapping again adds none", async () => {
  const t = startBackend();
  const room = await makeRoom(t, "real");
  await room.raise("Ana");
  await room.talk("Ana");
  await wait(t, 19 * SECOND);
  await room.type("Ana");
  const started = Date.now();
  await stayUntil(t, room, "Ana", started + 50 * SECOND);
  await room.type("Ana");
  expect(await refusal(room.listening("Ana"))).toEqual({ code: "wrong_moment" });
  await stayUntil(t, room, "Ana", started + 80 * SECOND - 1);
  expect(await room.mine("Ana")).toMatchObject({ state: "opening", using: "typed" });
  await until(t, started + 80 * SECOND);
  expect(await room.state("Ana")).toBe("missed");
});

test("the minute starts at the first letter", async () => {
  const t = startBackend();
  const room = await makeRoom(t, "real");
  await room.raise("Ana");
  await room.type("Ana");
  expect((await room.stage()).endsAt).toBe(Date.now() + 80 * SECOND);
  await wait(t, 8 * SECOND);
  await room.stillTyping("Ana");
  const started = Date.now();
  expect((await room.stage()).endsAt).toBe(started + 60 * SECOND);
  await stayUntil(t, room, "Ana", started + 60 * SECOND - 1);
  expect(await room.state("Ana")).toBe("opening");
  await until(t, started + 60 * SECOND);
  expect(await room.state("Ana")).toBe("missed");
});

test("a turn waits for someone still typing, up to 3 minutes in all", async () => {
  const t = startBackend();
  const room = await makeRoom(t, "real");
  await room.raise("Ana");
  await room.raise("Ben");
  expect(await refusal(room.stillTyping("Ana"))).toEqual({ code: "wrong_moment" });
  await room.type("Ana");
  expect((await room.stage()).typing).toBe("nothing yet");
  await room.stillTyping("Ana");
  const started = Date.now();
  expect(await room.stage()).toMatchObject({ typing: "something", endsAt: started + 60 * SECOND });
  for (let at = 50; at < 180; at += 20) {
    await stayUntil(t, room, "Ana", started + at * SECOND);
    await room.stillTyping("Ana");
    const { endsAt } = await room.stage();
    expect(endsAt! - Date.now()).toBe(Math.min(35 * SECOND, started + 180 * SECOND - Date.now()));
  }
  await room.stillTyping("Ana", false);
  expect((await room.stage()).typing).toBe("nothing yet");
  await stayUntil(t, room, "Ana", started + 180 * SECOND - 1);
  expect(await room.state("Ana")).toBe("opening");
  await until(t, started + 180 * SECOND);
  expect(await room.state("Ana")).toBe("missed");
  expect(await room.stage()).toMatchObject({ stage: "waiting", name: "Ben", typing: null });
});

test("a typing turn ends 35 seconds after the last letter", async () => {
  const t = startBackend();
  const room = await makeRoom(t, "real");
  await room.raise("Ana");
  await room.type("Ana");
  await stayUntil(t, room, "Ana", Date.now() + 75 * SECOND);
  await room.stillTyping("Ana");
  const last = Date.now();
  await stayUntil(t, room, "Ana", last + 35 * SECOND - 1);
  expect(await room.state("Ana")).toBe("opening");
  await until(t, last + 35 * SECOND);
  expect(await room.state("Ana")).toBe("missed");
});

test("someone who leaves while typing gives the line up 30 seconds later", async () => {
  const t = startBackend();
  const room = await makeRoom(t, "real");
  await room.raise("Ana");
  await room.raise("Ben");
  await room.type("Ana");
  await wait(t, 10 * SECOND);
  await room.stillTyping("Ana");
  await room.stillHere("Ana");
  const left = Date.now();
  await until(t, left + 30 * SECOND - 1);
  expect(await room.state("Ana")).toBe("opening");
  await until(t, left + 30 * SECOND);
  expect(await room.state("Ana")).toBe("missed");
  expect(await room.state("Ben")).toBe("up");
  expect(await refusal(room.stillHere("Ana"))).toEqual({ code: "not_your_turn" });
});

test("a phone that's offline for a moment keeps its turn", async () => {
  const t = startBackend();
  const room = await makeRoom(t, "real");
  await room.raise("Ana");
  await room.type("Ana");
  const started = Date.now();
  await wait(t, 28 * SECOND);
  await room.stillHere("Ana");
  await wait(t, 28 * SECOND);
  expect(await room.state("Ana")).toBe("opening");
  await room.stillHere("Ana");
  await stayUntil(t, room, "Ana", started + 80 * SECOND - 1);
  expect(await room.state("Ana")).toBe("opening");
  await until(t, started + 80 * SECOND);
  expect(await room.state("Ana")).toBe("missed");
});

test("the 30 seconds start at listening, the nudge comes at 15, and last words get 4 more", async () => {
  const t = startBackend();
  const room = await makeRoom(t, "real");
  await room.raise("Ana");
  await room.talk("Ana");
  await wait(t, 12 * SECOND);
  await room.listening("Ana");
  expect(await room.stage()).toMatchObject({ stage: "talking", nudge: false, endsAt: Date.now() + 30 * SECOND });

  await wait(t, 15 * SECOND - 1);
  expect((await room.stage()).nudge).toBe(false);
  await wait(t, 1);
  expect((await room.stage()).nudge).toBe(true);
  await wait(t, 15 * SECOND);
  expect(await room.stage()).toMatchObject({ stage: "talking", nudge: false, endsAt: Date.now() });

  await wait(t, 4 * SECOND - 1);
  expect(await room.state("Ana")).toBe("talking");
  await wait(t, 1);
  expect(await room.state("Ana")).toBe("done");
  expect(await room.stage()).toMatchObject({ stage: "thanks", name: "Ana", question: null });

  await wait(t, 4 * SECOND - 1);
  expect((await room.stage()).stage).toBe("thanks");
  await wait(t, 1);
  expect((await room.stage()).stage).toBe("empty");
});

test("no nudge when there's a question, and nobody sees it until the turn ends", async () => {
  const t = startBackend();
  const room = await makeRoom(t, "real");
  await room.raise("Ana");
  await room.startTalking("Ana");
  await find(t);
  await wait(t, 15 * SECOND);
  expect(await room.stage()).toMatchObject({ nudge: false, question: null });
  await wait(t, 15 * SECOND);
  await wait(t, 4 * SECOND - 1);
  expect((await room.stage()).question).toBeNull();
  await wait(t, 1);
  expect(await room.stage()).toMatchObject({ stage: "question", question: QUESTION, words: [] });
  const saved = await t.run((ctx) => ctx.db.query("questions").collect());
  expect(saved).toMatchObject([{ name: "Ana", question: QUESTION, using: "spoken", shared: 0 }]);
});

test("finishing early keeps the 4 seconds, and finishing twice adds none", async () => {
  const t = startBackend();
  const room = await makeRoom(t, "real");
  await room.raise("Ana");
  await room.startTalking("Ana");
  await find(t);
  await wait(t, 7 * SECOND);
  await room.finish("Ana");
  const finished = Date.now();
  await wait(t, 3 * SECOND);
  await room.finish("Ana");
  await until(t, finished + 4 * SECOND - 1);
  expect((await room.stage()).stage).toBe("talking");
  await wait(t, 1);
  expect((await room.stage()).stage).toBe("question");
});

async function askedIn(kind: "sample" | "real") {
  const t = startBackend();
  const room = await makeRoom(t, kind);
  await room.raise("Ana");
  await room.startTalking("Ana");
  await find(t);
  await room.finish("Ana");
  await wait(t, 4 * SECOND);
  expect((await room.stage()).stage).toBe("question");
  return { t, room };
}

test("in a real room a question gives way after 3 minutes if someone's waiting", async () => {
  const { t, room } = await askedIn("real");
  const asked = Date.now();
  await wait(t, 60 * SECOND);
  await room.raise("Ben");
  expect(await room.state("Ben")).toBe("waiting");
  await until(t, asked + 180 * SECOND - 1);
  expect((await room.stage()).stage).toBe("question");
  await wait(t, 1);
  expect(await room.state("Ben")).toBe("up");
});

test("in a real room a question stays for good while nobody's waiting", async () => {
  const { t, room } = await askedIn("real");
  await wait(t, 180 * SECOND);
  await wait(t, 3600 * SECOND);
  expect((await room.stage()).question).toBe(QUESTION);
  await room.raise("Ben");
  expect(await room.state("Ben")).toBe("up");
});

test("in a real room Next moves on at once, and a double tap skips nobody", async () => {
  const { t, room } = await askedIn("real");
  await room.raise("Ben");
  await room.raise("Cam");
  const { step } = await room.stage();
  const tap = () => t.mutation(api.floor.goNext, { code: room.code, hostKey: room.hostKey, step });
  expect(await tap()).toBe(true);
  expect(await tap()).toBe(false);
  expect(await room.state("Ana")).toBe("done");
  expect(await room.state("Ben")).toBe("up");
  await room.next();
  expect(await room.state("Ben")).toBe("skipped");
  expect(await room.state("Cam")).toBe("up");
});

test("in a sample room the same person can go again at once", async () => {
  const { room } = await askedIn("sample");
  await room.raise("Ana");
  expect(await room.state("Ana")).toBe("up");
  expect(await room.stage()).toMatchObject({ stage: "waiting", question: null });
});

test("clearing hides everything, the turn goes on, and it can be put back", async () => {
  const { t, room } = await askedIn("real");
  const before = await room.stage();
  await room.clear(true);
  const hidden = await room.stage();
  expect(hidden).toMatchObject({ stage: "cleared", name: null, words: [], question: null });
  expect(JSON.stringify(hidden)).not.toContain(QUESTION);
  await room.clear(false);
  expect(await room.stage()).toEqual(before);

  await room.clear(true);
  await room.raise("Ben");
  await wait(t, 180 * SECOND);
  expect(await room.stage()).toMatchObject({ stage: "waiting", name: "Ben" });
  await room.startTalking("Ben");
  await room.clear(true);
  await wait(t, 30 * SECOND);
  await wait(t, 4 * SECOND);
  expect((await room.stage()).stage).toBe("cleared");
  await wait(t, 4 * SECOND);
  expect((await room.stage()).stage).toBe("empty");
});

test("a late timer from an old turn changes nothing", async () => {
  const t = startBackend();
  const room = await makeRoom(t, "real");
  await room.raise("Ana");
  await room.raise("Ben");
  const old = (await room.stage()).step;
  await room.next();
  await room.startTalking("Ben");
  await find(t);
  const id = (await t.run((ctx) => ctx.db.query("rooms").first()))!._id;
  const before = await t.run(async (ctx) => [
    await ctx.db.query("rooms").collect(),
    await ctx.db.query("live").collect(),
    await ctx.db.query("hands").collect(),
  ]);
  for (const then of [
    "too slow", "nudge", "time's up", "close", "move on", "move on if someone's waiting",
  ] as const) {
    for (let step = old; step < (await room.stage()).step; step++) {
      await t.mutation(internal.floor.onTime, { room: id, step, then });
    }
  }
  expect(await t.run(async (ctx) => [
    await ctx.db.query("rooms").collect(),
    await ctx.db.query("live").collect(),
    await ctx.db.query("hands").collect(),
  ])).toEqual(before);
});

test("lowering a hand, closing the page and coming back leave the line right", async () => {
  const t = startBackend();
  const room = await makeRoom(t, "real");
  for (const who of ["Ana", "Ben", "Cam", "Dee"]) await room.raise(who);
  await room.lower("Ana"); // had the floor
  expect(await room.state("Ben")).toBe("up");
  await room.lower("Cam"); // was in line
  expect((await room.mine("Dee"))?.place).toBe(1);

  await room.startTalking("Ben"); // then closes the page
  await room.lower("Ben");
  expect(await room.state("Ben")).toBe("talking");
  await wait(t, 30 * SECOND);
  await wait(t, 4 * SECOND);
  await wait(t, 4 * SECOND);
  expect(await room.state("Dee")).toBe("up");
  await room.raise("Ben"); // comes back
  expect(await room.mine("Ben")).toMatchObject({ state: "waiting", place: 1 });
  expect(await room.list()).toEqual({ waiting: 1, next: ["Ben"] });
});

test("only the person who's up can act, and only at the right moment", async () => {
  const t = startBackend();
  const room = await makeRoom(t, "real");
  await room.raise("Ana");
  await room.raise("Ben");
  for (const act of [room.talk, room.type, room.listening, room.finish, room.lastWordsSaved, room.skip]) {
    expect(await refusal(act("Ben"))).toEqual({ code: "not_your_turn" });
    expect(await refusal(act("a stranger"))).toEqual({ code: "not_your_turn" });
  }
  expect(await refusal(room.listening("Ana"))).toEqual({ code: "wrong_moment" });
  expect(await refusal(room.finish("Ana"))).toEqual({ code: "wrong_moment" });
});

test("nobody can use the host buttons without the key", async () => {
  const t = startBackend();
  const real = await makeRoom(t, "real");
  const other = await makeRoom(t, "real");
  const sample = await makeRoom(t, "sample");
  const { step } = await real.stage();
  for (const [code, hostKey] of [
    [real.code, ""], [real.code, "guess"], [real.code, other.hostKey], [sample.code, ""], [sample.code, "undefined"],
  ]) {
    const key = { code, hostKey };
    expect(await refusal(t.mutation(api.floor.goNext, { ...key, step }))).toEqual({ code: "not_host" });
    expect(await refusal(t.mutation(api.floor.clear, { ...key, cleared: true }))).toEqual({ code: "not_host" });
    expect(await refusal(t.mutation(api.floor.clear, { ...key, cleared: false }))).toEqual({ code: "not_host" });
  }
});

test("no screen is ever sent a browser id or the host key", async () => {
  const { t, room } = await askedIn("real");
  const sent = JSON.stringify([
    await room.stage(), await room.list(), await room.mine("Ana"), await t.query(api.rooms.open, { code: room.code }),
  ]);
  const [stored] = await t.run((ctx) => ctx.db.query("rooms").collect());
  for (const secret of ["browser-", room.hostKey, stored.hostKeyHash!]) expect(sent).not.toContain(secret);
});

test("someone the mic didn't hear can go back once, for a fresh 20 seconds and then 30", async () => {
  const t = startBackend();
  const room = await makeRoom(t, "real");
  await room.raise("Ana");
  await room.startTalking("Ana");
  await wait(t, 10 * SECOND);
  await room.talk("Ana");
  expect(await room.state("Ana")).toBe("opening");
  expect(await room.stage()).toMatchObject({ stage: "waiting", endsAt: Date.now() + 20 * SECOND });
  await room.listening("Ana");
  const { endsAt } = await room.stage();
  expect(endsAt).toBe(Date.now() + 30 * SECOND);
  // A third go only gets the time that's left.
  await wait(t, 10 * SECOND);
  await room.talk("Ana");
  await room.listening("Ana");
  expect(await room.stage()).toMatchObject({ stage: "talking", endsAt });
});

test("coming back after a dropped connection keeps the words and the clock", async () => {
  const t = startBackend();
  const room = await makeRoom(t, "real");
  await room.raise("Ana");
  await room.startTalking("Ana");
  await room.save("Ana", "So my neighbor's dog");
  const before = await room.stage();
  await wait(t, 5 * SECOND);
  await room.talk("Ana");
  await room.listening("Ana");
  expect(await room.stage()).toEqual(before);
});

test("typing is open the whole time they talk, and closed once time's up", async () => {
  const t = startBackend();
  const room = await makeRoom(t, "real");
  await room.raise("Ana");
  await room.startTalking("Ana");
  await room.save("Ana", "So my neighbor's dog");
  await room.type("Ana", true);
  expect(await room.stage()).toMatchObject({ stage: "waiting", words: [], typing: "something" });
  // They can go back to talking, once.
  await room.talk("Ana");
  await room.type("Ana");
  expect(await refusal(room.talk("Ana"))).toEqual({ code: "no_more_passes" });

  await room.raise("Ben");
  await room.next();
  await room.startTalking("Ben");
  await room.finish("Ben");
  expect(await refusal(room.type("Ben"))).toEqual({ code: "wrong_moment" });
});
