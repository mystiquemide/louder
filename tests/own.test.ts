// @vitest-environment edge-runtime
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { makeRoom, refusal, startBackend } from "./helpers";

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime("2026-12-25T12:00:00Z");
});
afterEach(() => vi.useRealTimers());

/** Ana's typed question is up, and Ben is in line. */
async function asked(question: string) {
  const t = startBackend();
  const room = await makeRoom(t, "real");
  await room.raise("Ana");
  await room.raise("Ben");
  await room.type("Ana");
  await room.ask("Ana", question);
  return { t, room };
}

test("only the person who asked can fix it, and the count starts over", async () => {
  const { room } = await asked("Is the poool open?");
  await room.same("Ben");
  expect((await room.stage()).shared).toBe(1);
  expect(await refusal(room.edit("Ben", "Mine now?"))).toEqual({ code: "not_your_question" });
  expect(await refusal(room.edit("Ana", "  "))).toEqual({ code: "empty" });
  expect(await refusal(room.edit("Ana", "a".repeat(1001)))).toEqual({ code: "too_long" });
  expect((await room.stage()).question).toBe("Is the poool open?");
  await room.edit("Ana", "Is the pool open?");
  expect(await room.stage()).toMatchObject({ stage: "question", question: "Is the pool open?", shared: 0 });
  await room.same("Ben");
  await room.edit("Ana", "Is the pool open?");
  expect((await room.stage()).shared).toBe(1);
});

test("a longer fix leaves its question, and every line can still be picked", async () => {
  const { room } = await asked("Is the pool open?");
  await room.edit("Ana", "The kids love it. When does the pool open? Thanks.");
  expect((await room.stage()).question).toBe("When does the pool open?");
  expect((await room.mySentences("Ana"))!.sentences).toHaveLength(3);
  await room.edit("Ana", "I love it. The pool is great.");
  expect((await room.stage()).question).toBe("The pool is great.");
});

test("taking it down calls the next person", async () => {
  const { room } = await asked("Is the pool open?");
  expect(await refusal(room.takeDown("Ben"))).toEqual({ code: "not_your_question" });
  await room.takeDown("Ana");
  expect(await room.stage()).toMatchObject({ stage: "waiting", name: "Ben", question: null });
  expect(await room.mySentences("Ana")).toBeNull();
  expect(await refusal(room.takeDown("Ana"))).toEqual({ code: "wrong_moment" });
  expect(await refusal(room.edit("Ana", "Still there?"))).toEqual({ code: "wrong_moment" });
});

test("what they typed shows on their own phone the moment it's sent", async () => {
  const { room } = await asked("I love the pool. When does it open?");
  expect((await room.stage()).stage).toBe("talking");
  expect(await room.mySentences("Ana")).toEqual({
    sentences: ["I love the pool.", "When does it open?"],
    question: null,
  });
  expect(await room.mySentences("Ben")).toBeNull();
});

test("hidden characters never reach the screen, and joined emoji still do", async () => {
  const t = startBackend();
  const room = await makeRoom(t, "real");
  await room.raise("Ana", "\u202eKid is typing");
  await room.type("Ana");
  await room.ask("Ana", "\u202eIs it open \u{1F468}\u200d\u{1F469}\u200d\u{1F467}?");
  expect(await room.stage()).toMatchObject({
    name: "Kid is typing",
    question: "Is it open \u{1F468}\u200d\u{1F469}\u200d\u{1F467}?",
  });
});
