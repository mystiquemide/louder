// @vitest-environment edge-runtime
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { makeRoom, refusal, SECOND, startBackend, until, wait } from "./helpers";

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime("2026-12-24T12:00:00Z");
});
afterEach(() => vi.useRealTimers());

const SAID = "So, I walk there at night. The lights are out. Nobody fixes them.";
const SENTENCES = ["So, I walk there at night.", "The lights are out.", "Nobody fixes them."];

/** Ana spoke and no question was found. Ben is in line. */
async function picking(said = SAID) {
  const t = startBackend();
  const room = await makeRoom(t, "real");
  await room.raise("Ana");
  await room.raise("Ben");
  await room.startTalking("Ana");
  if (said) await room.save("Ana", said);
  await room.finish("Ana");
  await wait(t, 4 * SECOND);
  return { t, room };
}

test("the stage says thanks for 10 seconds, and only the speaker sees their sentences", async () => {
  const { t, room } = await picking();
  const { endsAt } = await room.stage();
  expect(endsAt! - Date.now()).toBeGreaterThan(9.9 * SECOND);
  expect(endsAt! - Date.now()).toBeLessThanOrEqual(10 * SECOND);
  expect(await room.stage()).toMatchObject({ stage: "thanks", name: "Ana", words: [], question: null });
  expect(await room.state("Ana")).toBe("picking");
  expect(await room.mySentences("Ana")).toEqual({ sentences: SENTENCES, question: null });
  expect(await room.mySentences("Ben")).toBeNull();
  expect(await refusal(room.choose("Ben", 0))).toEqual({ code: "not_your_question" });
  expect(await refusal(room.skip("Ben"))).toEqual({ code: "not_your_turn" });
  expect(await refusal(room.choose("Ana", 3))).toEqual({ code: "no_sentence" });

  await until(t, endsAt! - 1);
  expect((await room.stage()).stage).toBe("thanks");
  await until(t, endsAt!);
  expect(await room.state("Ana")).toBe("done");
  expect(await room.state("Ben")).toBe("up");
  expect(await room.mySentences("Ana")).toBeNull();
  expect(await refusal(room.choose("Ana", 0))).toEqual({ code: "wrong_moment" });
  expect(await refusal(room.skip("Ana"))).toEqual({ code: "not_your_turn" });
});

test("a picked sentence goes up like any question", async () => {
  const { t, room } = await picking();
  await wait(t, 9 * SECOND);
  await room.choose("Ana", 0);
  const picked = Date.now();
  expect(await room.stage()).toMatchObject({ stage: "question", name: "Ana", question: "I walk there at night.", shared: 0 });
  expect(await room.state("Ana")).toBe("done");
  expect(await room.mySentences("Ana")).toEqual({ sentences: SENTENCES, question: "I walk there at night." });
  expect(await t.run((ctx) => ctx.db.query("questions").collect())).toMatchObject([
    { name: "Ana", question: "I walk there at night.", sentences: SENTENCES, using: "spoken" },
  ]);
  await room.same("Ben");
  expect((await room.stage()).shared).toBe(1);
  await room.choose("Ana", 1);
  expect(await room.stage()).toMatchObject({ question: "The lights are out.", shared: 0 });

  // The 10 seconds running out changes nothing, and the 3 minutes do.
  await until(t, picked + 180 * SECOND - 1);
  expect((await room.stage()).question).toBe("The lights are out.");
  await wait(t, 10);
  expect(await room.state("Ben")).toBe("up");
});

test("skipping moves on at once, and the old 10 seconds don't touch the next turn", async () => {
  const { t, room } = await picking();
  const { endsAt } = await room.stage();
  await wait(t, 2 * SECOND);
  await room.skip("Ana");
  expect(await room.state("Ana")).toBe("done");
  expect(await room.state("Ben")).toBe("up");
  await room.startTalking("Ben");
  const before = await room.stage();
  await until(t, endsAt! + 10);
  expect(await room.stage()).toEqual(before);
});

test("the host's Next works while they pick, and so does clearing", async () => {
  const { room } = await picking();
  await room.clear(true);
  expect((await room.stage()).stage).toBe("cleared");
  await room.clear(false);
  expect((await room.stage()).stage).toBe("thanks");
  await room.next();
  expect(await room.state("Ana")).toBe("done");
  expect(await room.state("Ben")).toBe("up");
});

test("raising a hand again while picking changes nothing", async () => {
  const { room } = await picking();
  await room.raise("Ana");
  expect(await room.state("Ana")).toBe("picking");
  expect((await room.list()).next).toEqual(["Ben"]);
});

test.each([["nothing", ""], ["only blanks", "  "]])("saying %s gets 4 seconds and nothing to pick", async (_, said) => {
  const { t, room } = await picking(said);
  const { stage, endsAt } = await room.stage();
  expect(stage).toBe("thanks");
  expect(endsAt! - Date.now()).toBeLessThanOrEqual(4 * SECOND);
  expect(await room.mySentences("Ana")).toBeNull();
  expect(await refusal(room.choose("Ana", 0))).toEqual({ code: "wrong_moment" });
  expect(await refusal(room.skip("Ana"))).toEqual({ code: "wrong_moment" });
  await until(t, endsAt!);
  expect(await room.state("Ben")).toBe("up");
});
