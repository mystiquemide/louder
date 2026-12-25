// @vitest-environment edge-runtime
// Whole spoken turns, from what AssemblyAI really answered in tests/voice. The live service is never called.
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { api } from "../convex/_generated/api";
import { putTogether, type listen, type Message } from "../src/lib/listen";
import { makeMic, type Trouble } from "../src/lib/talk";
import { makeRoom, SECOND, startBackend, toWords, until, wait } from "./helpers";

type Saved = { messages: { at: number; message: Message }[] };
const voices = import.meta.glob<Saved>("./voice/*.json", { import: "default", eager: true });
const voice = (name: string) => voices[`./voice/${name}.json`].messages;

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime("2026-12-24T12:00:00Z");
  vi.stubEnv("ASSEMBLYAI_API_KEY", "pretend-key");
  vi.stubGlobal("fetch", async () => Response.json({ token: "one-time-pass" }));
  vi.stubGlobal("navigator", { onLine: true, userAgent: "", mediaDevices: { getUserMedia() {} } });
  vi.stubGlobal("AudioWorkletNode", class {});
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

type Open = typeof listen;

/** Stands in for the mic and AssemblyAI, and plays a saved answer back at the speed it came. */
function playing(messages: Saved["messages"] = []) {
  const calls = { stopped: 0, end: () => {} };
  const open: Open = async ({ getPass, onWords, onEnd, signal }) => {
    await getPass();
    const put = putTogether();
    const left = [...messages];
    const say = () => {
      const words = put(left.shift()!.message);
      if (words) onWords(words);
    };
    const timers = messages.map(({ at }) => setTimeout(say, at));
    const stop = async () => {
      calls.stopped++;
      timers.forEach(clearTimeout);
      while (left.length > 0) say();
    };
    signal?.addEventListener("abort", stop);
    calls.end = () => onEnd?.();
    return { stop, loudness: [], startedAt: () => 0, settings: {} };
  };
  return { open, calls };
}

/** Ana's phone, in a real room with a pretend mic. */
async function phone(open: Open, more: Partial<Parameters<typeof makeMic>[0]> = {}) {
  const t = startBackend();
  const room = await makeRoom(t, "real");
  await room.raise("Ana");
  const me = room.as("Ana");
  const told: Trouble[] = [];
  const mic = makeMic(
    {
      open: (asked) => now.open(asked),
      talk: () => t.mutation(api.floor.talk, me),
      getPass: () => t.action(api.mic.getPass, me),
      listening: () => t.mutation(api.floor.listening, me),
      save: (said) => t.mutation(api.words.save, { ...me, words: toWords(said.join(" ")), save: Date.now() }),
      finish: () => t.mutation(api.floor.finish, me),
      lastWordsSaved: () => t.mutation(api.floor.lastWordsSaved, me),
      ...more,
    },
    (trouble) => told.push(trouble),
  );
  const now = { open };
  const start = async (kept?: string[]) => {
    void mic.start(kept);
    await wait(t, 50);
  };
  /** The page does this when the clock or the room says so. */
  const finish = async () => {
    void mic.finish();
    await wait(t, 600);
  };
  return { t, room, mic, told, now, start, finish };
}

for (const kind of ["clean", "noisy"]) {
  test(`a turn with a question leaves only the question (${kind})`, async () => {
    const { room, mic, start, finish, t } = await phone(playing(voice(`2-${kind}-b`)).open);
    await start();
    expect(mic.now().is).toBe("on");
    expect(await room.state("Ana")).toBe("talking");
    await wait(t, 9 * SECOND);
    expect((await room.stage()).words.length).toBeGreaterThan(8);
    await wait(t, 9 * SECOND);
    await finish();
    expect(await room.stage()).toMatchObject({
      stage: "question",
      question: "Is there a number we can call at night?",
    });
    expect(await room.state("Ana")).toBe("done");
  });
}

test("the turn closes as soon as the last words are saved, not 4 seconds later", async () => {
  const { room, start, finish, t } = await phone(playing(voice("1-clean-b")).open);
  await start();
  await wait(t, 7 * SECOND);
  const done = Date.now();
  await finish();
  expect((await room.stage()).question).toBe("Can my son bring his own lunch on field day?");
  expect(Date.now() - done).toBeLessThan(SECOND);
});

test("stray words before anyone talks never reach the room", async () => {
  for (const name of ["2-noisy-b", "3-noisy-c", "4-noisy-c", "5-noisy-c"]) {
    const put = putTogether();
    const [first, second] = voice(name)
      .map(({ message }) => put(message))
      .filter((words) => words !== null);
    expect(first).toEqual([]);
    expect(second.length === 0 || second.length > 1).toBe(true);
  }
});

test("a stray word doesn't count as having spoken", async () => {
  const stray = voice("4-noisy-c").filter(({ at }) => at < 2 * SECOND);
  const { room, mic, start, t } = await phone(playing(stray).open);
  await start();
  await wait(t, 9 * SECOND);
  expect((await room.stage()).words).toEqual([]);
  expect(mic.now().trouble).toBe(null);
  await wait(t, SECOND);
  expect(mic.now()).toMatchObject({ is: "off", trouble: "nothing_heard" });
});

test("one word they really said still counts once AssemblyAI settles on it", () => {
  const put = putTogether();
  const words = [{ text: "Why?", start: 0, end: 300 }];
  const why = { type: "Turn", turn_order: 0, end_of_turn: false, words } as const;
  expect(put({ ...why, words: [...words] })).toEqual([]);
  expect(put({ ...why, end_of_turn: true, words: [...words] })).toEqual(words);
});

test("the mic stops when the turn ends some other way", async () => {
  const { open, calls } = playing(voice("2-clean-b"));
  const { room, mic, start, t } = await phone(open);
  await start();
  await wait(t, 6 * SECOND);
  await room.next();
  mic.reset(); // the page does this once the turn isn't theirs
  expect(calls.stopped).toBe(1);
  expect(mic.now()).toMatchObject({ is: "off", words: [], trouble: null });
  await until(t, Date.now() + 20 * SECOND);
  expect(mic.now().is).toBe("off");
});
