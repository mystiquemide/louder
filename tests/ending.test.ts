// @vitest-environment edge-runtime
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { makeRoom, refusal, SECOND, startBackend, until, wait } from "./helpers";

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime("2026-12-24T12:00:00Z");
});
afterEach(() => vi.useRealTimers());

/** Ana is talking, with Ben and Cam in line. */
async function talking() {
  const t = startBackend();
  const room = await makeRoom(t, "real");
  for (const who of ["Ana", "Ben", "Cam"]) await room.raise(who);
  await room.startTalking("Ana");
  await room.save("Ana", "Is it");
  return { t, room };
}

test("after Done, the last words land and the question goes up at once", async () => {
  const { room } = await talking();
  await room.finish("Ana");
  const done = Date.now();
  await room.save("Ana", "Is it safe at night?");
  await room.lastWordsSaved("Ana");
  expect(Date.now() - done).toBeLessThan(100);
  expect(await room.stage()).toMatchObject({ stage: "question", question: "Is it safe at night?" });
  expect(await refusal(room.lastWordsSaved("Ana"))).toEqual({ code: "wrong_moment" });
});

test("it works after the 30 seconds too, but never before the talking stops", async () => {
  const { t, room } = await talking();
  const { endsAt } = await room.stage();
  expect(await refusal(room.lastWordsSaved("Ana"))).toEqual({ code: "wrong_moment" });
  await until(t, endsAt! - 10);
  expect(await refusal(room.lastWordsSaved("Ana"))).toEqual({ code: "wrong_moment" });
  await until(t, endsAt!);
  await room.save("Ana", "Is it safe?");
  await room.lastWordsSaved("Ana");
  expect((await room.stage()).question).toBe("Is it safe?");
});

test("if the phone never says so, the 4 seconds still run", async () => {
  const { t, room } = await talking();
  await room.save("Ana", "Is it safe?");
  await room.finish("Ana");
  const done = Date.now();
  await until(t, done + 4 * SECOND - 1);
  expect((await room.stage()).stage).toBe("talking");
  await wait(t, 1);
  expect((await room.stage()).stage).toBe("question");
});

test("with no question, picking starts at once and gets its full 10 seconds", async () => {
  const { t, room } = await talking();
  await room.finish("Ana");
  await room.lastWordsSaved("Ana");
  const { endsAt } = await room.stage();
  expect(await room.state("Ana")).toBe("picking");
  await until(t, endsAt! - 1);
  expect(await room.state("Ana")).toBe("picking");
  await until(t, endsAt!);
  expect(await room.state("Ben")).toBe("up");
});

test("nobody can close someone else's turn", async () => {
  const { room } = await talking();
  await room.finish("Ana");
  for (const who of ["Ben", "a stranger"]) {
    expect(await refusal(room.lastWordsSaved(who))).toEqual({ code: "not_your_turn" });
  }
  expect((await room.stage()).stage).toBe("talking");
});

test("the old 4 seconds never touch the next turn, whatever it's doing", async () => {
  for (const next of ["waiting", "talking", "last words"]) {
    const { t, room } = await talking();
    await room.save("Ana", "Is it safe?");
    await room.finish("Ana");
    const done = Date.now();
    await room.lastWordsSaved("Ana");
    await room.next();
    if (next !== "waiting") await room.startTalking("Ben");
    if (next === "last words") {
      await room.save("Ben", "Who pays?");
      await wait(t, SECOND);
      await room.finish("Ben");
    }
    const before = await room.stage();
    expect(before.name).toBe("Ben");
    await until(t, done + 4 * SECOND + 5);
    expect(await room.stage()).toEqual(before);
    expect(await room.state("Cam")).toBe("waiting");
  }
});
