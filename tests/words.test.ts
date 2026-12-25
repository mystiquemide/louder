// @vitest-environment edge-runtime
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { api } from "../convex/_generated/api";
import { makeRoom, refusal, SECOND, startBackend, toWords, until, wait } from "./helpers";

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime("2026-12-24T12:00:00Z");
});
afterEach(() => vi.useRealTimers());

async function talking(who = "Ana") {
  const t = startBackend();
  const room = await makeRoom(t, "real");
  await room.raise(who);
  await room.startTalking(who);
  return { t, room };
}

test("a full spoken turn, second by second", async () => {
  const { t, room } = await talking();
  await room.raise("Ben");
  const ends = (await room.stage()).endsAt!;
  const starts = ends - 30 * SECOND;
  const speech =
    "So, um, I've been coming to these meetings for six years. The parking lot is huge and it's always empty. Why don't we let the farmers market use it?".split(" ");

  // A word a second for 29 seconds, so the question isn't finished at 15.
  for (let second = 1; second <= 29; second++) {
    await until(t, starts + second * SECOND - 5);
    const said = speech.slice(0, second).join(" ");
    expect(await room.save("Ana", said)).toBe("saved");
    const stage = await room.stage();
    expect(stage).toMatchObject({ stage: "talking", name: "Ana", question: null, endsAt: ends });
    expect(stage.words.map((one) => one.text).join(" ")).toBe(said);
    expect(stage.nudge).toBe(second >= 15 && second < speech.length);
  }
  expect(speech).toHaveLength(29);

  await until(t, ends);
  expect(await room.stage()).toMatchObject({ stage: "talking", question: null });
  await wait(t, 3 * SECOND);
  expect(await room.save("Ana", `${speech.join(" ")} Thanks.`)).toBe("saved");
  await until(t, ends + 4 * SECOND - 1);
  expect((await room.stage()).stage).toBe("talking");
  await until(t, ends + 4 * SECOND);
  expect(await room.stage()).toMatchObject({
    stage: "question",
    name: "Ana",
    question: "Why don't we let the farmers market use it?",
    words: [],
  });
  expect(await refusal(room.save("Ana", "One more thing"))).toEqual({ code: "wrong_moment" });
  expect(await room.mySentences("Ana")).toEqual({
    question: "Why don't we let the farmers market use it?",
    sentences: [
      "So, um, I've been coming to these meetings for six years.",
      "The parking lot is huge and it's always empty.",
      "Why don't we let the farmers market use it?",
      "Thanks.",
    ],
  });
  await until(t, ends + 184 * SECOND - 1);
  expect(await room.state("Ben")).toBe("waiting");
  await until(t, ends + 184 * SECOND);
  expect(await room.state("Ben")).toBe("up");
});

test("a full typed turn, second by second", async () => {
  const t = startBackend();
  const room = await makeRoom(t, "sample");
  await room.raise("Ana");
  await room.type("Ana");
  const ends = (await room.stage()).endsAt!;
  for (let left = 59; left >= 1; left--) {
    await until(t, ends - left * SECOND);
    await room.stillHere("Ana");
    expect(await room.stage()).toMatchObject({ stage: "waiting", name: "Ana", question: null });
  }
  const typed = "so  when does it open on <b>weekends</b>??";
  await room.ask("Ana", typed);
  expect(await room.stage()).toMatchObject({ stage: "question", name: "Ana", question: typed });
  expect(await room.state("Ana")).toBe("done");
  const saved = await t.run((ctx) => ctx.db.query("questions").collect());
  expect(saved).toMatchObject([{ question: typed, sentences: [typed], using: "typed" }]);
  await until(t, ends + SECOND);
  expect((await room.stage()).stage).toBe("question");
});

test("more than one typed sentence works like a speech", async () => {
  const t = startBackend();
  const room = await makeRoom(t, "sample");
  await room.raise("Ana");
  await room.type("Ana");
  const long = "I live on Oak Street. so, when does the bridge open? My bus was late.";
  await room.ask("Ana", long);
  expect(await room.stage()).toMatchObject({
    stage: "talking", words: toWords(long), question: null, typing: null,
  });
  await wait(t, 4 * SECOND);
  expect(await room.stage()).toMatchObject({
    stage: "question", question: "When does the bridge open?",
  });
  const sentences = ["I live on Oak Street.", "so, when does the bridge open?", "My bus was late."];
  expect(await room.mySentences("Ana")).toEqual({ sentences, question: "When does the bridge open?" });
  await room.same("Ben");
  await room.choose("Ana", 1);
  expect((await room.stage()).shared).toBe(1);
  await room.choose("Ana", 2);
  expect(await room.stage()).toMatchObject({ question: "My bus was late.", shared: 0 });
});

test("typing with no question in it leaves them to pick a line", async () => {
  const t = startBackend();
  const room = await makeRoom(t, "sample");
  await room.raise("Ana");
  await room.type("Ana");
  await room.ask("Ana", "The pancakes were great. Thank you.");
  await wait(t, 4 * SECOND);
  expect(await room.state("Ana")).toBe("picking");
  await room.choose("Ana", 0);
  expect((await room.stage()).question).toBe("The pancakes were great.");
  const saved = await t.run((ctx) => ctx.db.query("questions").collect());
  expect(saved).toMatchObject([{ using: "typed" }]);
});

test("typed questions stop at 1,000 letters and can't be blank", async () => {
  const room = await makeRoom(startBackend(), "sample");
  await room.raise("Ana");
  expect(await refusal(room.ask("Ana", "Why?"))).toEqual({ code: "wrong_moment" });
  await room.talk("Ana");
  expect(await refusal(room.ask("Ana", "Why?"))).toEqual({ code: "wrong_moment" });
  await room.type("Ana");
  expect(await refusal(room.ask("Ana", " \n "))).toEqual({ code: "empty" });
  expect(await refusal(room.ask("Ana", "é".repeat(1001)))).toEqual({ code: "too_long" });
  await room.ask("Ana", "é".repeat(1000));
  expect((await room.stage()).question).toHaveLength(1000);
});

test("an older save never replaces a newer one, and each turn starts over", async () => {
  const { t, room } = await talking();
  expect(await room.save("Ana", "one two three", 7)).toBe("saved");
  expect(await room.save("Ana", "one", 6)).toBe("older");
  expect(await room.save("Ana", "one two", 7)).toBe("older");
  expect((await room.stage()).words).toEqual(toWords("one two three"));
  await room.finish("Ana");
  await wait(t, 4 * SECOND);
  await room.skip("Ana");
  await room.raise("Ben");
  await room.startTalking("Ben");
  expect(await room.save("Ben", "hello", 1)).toBe("saved");
});

test("at most 4 saves land in any second", async () => {
  const { t, room } = await talking();
  await room.save("Ana", "1");
  const first = Date.now();
  await wait(t, 800);
  for (const said of ["1 2", "1 2 3", "1 2 3 4"]) expect(await room.save("Ana", said)).toBe("saved");
  expect(await room.save("Ana", "1 2 3 4 5")).toBe("too fast");
  const again = (save: number) =>
    t.mutation(api.words.save, { ...room.as("Ana"), words: toWords("1 2 3 4 5"), save });
  await until(t, first + SECOND - 1);
  expect(await again(Date.now())).toBe("too fast");
  await until(t, first + SECOND);
  expect(await again(Date.now())).toBe("saved");
  expect(await room.save("Ana", "1 2 3 4 5 6", Date.now() + 1)).toBe("too fast");
});

test("a turn holds 2,000 letters", async () => {
  const { room } = await talking();
  expect(await room.save("Ana", "x".repeat(2000))).toBe("saved");
  expect(await room.save("Ana", "x".repeat(2001))).toBe("too long");
  expect((await room.stage()).words[0].text).toHaveLength(2000);
});

test("the nudge goes away once there's a question", async () => {
  const { t, room } = await talking();
  await room.save("Ana", "I just moved here.");
  await wait(t, 15 * SECOND);
  expect((await room.stage()).nudge).toBe(true);
  await room.save("Ana", "I just moved here. Who picks up the trash?");
  expect(await room.stage()).toMatchObject({ nudge: false, question: null });
});

test("whoever asked can pick another of their sentences, and nobody else can", async () => {
  const { t, room } = await talking();
  expect(await refusal(room.choose("Ana", 0))).toEqual({ code: "wrong_moment" });
  await room.save("Ana", "Well, is it safe? I walk there. Who decides?");
  await room.finish("Ana");
  await wait(t, 4 * SECOND);
  expect((await room.stage()).question).toBe("Who decides?");
  await room.choose("Ana", 0);
  expect((await room.stage()).question).toBe("Is it safe?");
  await room.choose("Ana", 1);
  expect((await room.stage()).question).toBe("I walk there.");

  await room.raise("Ben");
  expect(await room.mySentences("Ben")).toBeNull();
  expect(await refusal(room.choose("Ben", 0))).toEqual({ code: "not_your_question" });
  for (const nowhere of [3, -1, 0.5, NaN]) {
    expect(await refusal(room.choose("Ana", nowhere))).toEqual({ code: "no_sentence" });
  }
  expect((await room.stage()).question).toBe("I walk there.");
  await room.next();
  expect(await refusal(room.choose("Ana", 0))).toEqual({ code: "wrong_moment" });
  expect(await room.mySentences("Ana")).toBeNull();
});

test("only the person talking can save words", async () => {
  const { t, room } = await talking();
  await room.raise("Ben");
  await room.save("Ana", "Ana's words");
  for (const who of ["Ben", "a stranger"]) {
    expect(await refusal(room.save(who, "mine now"))).toEqual({ code: "not_your_turn" });
    expect(await refusal(room.ask(who, "Mine now?"))).toEqual({ code: "not_your_turn" });
  }
  const other = await makeRoom(t, "real");
  const sneaky = t.mutation(api.words.save, { ...room.as("Ana"), code: other.code, words: [], save: 1 });
  expect(await refusal(sneaky)).toEqual({ code: "not_your_turn" });
  expect((await room.stage()).words).toEqual(toWords("Ana's words"));
});
