// @vitest-environment edge-runtime
// Whole spoken turns, from what AssemblyAI really answered in tests/voice. The live service is never called.
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { api } from "../convex/_generated/api";
import { putTogether, type listen, type Message } from "../src/lib/listen";
import { makeMic, type Trouble } from "../src/lib/talk";
import { makeRoom, SECOND, startBackend, toWords, wait as jump, type Backend } from "./helpers";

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

/** The real clock's, from before the tests take over the time. */
const realTimeout = setTimeout;

/** The backend takes a little real time to answer, so pretend time goes by in small steps around it. */
async function step(t: Backend, ms: number) {
  await new Promise((done) => realTimeout(done, 0));
  await jump(t, ms);
}
async function wait(t: Backend, ms: number) {
  for (let left = ms; left > 0; left -= 50) await step(t, Math.min(50, left));
}
const until = (t: Backend, moment: number) => wait(t, moment - Date.now());

/** Lets the clock run a little at a time until it's done. */
async function inSteps(doing: Promise<unknown>, t: Backend) {
  let done = false;
  void doing.finally(() => (done = true));
  while (!done) await step(t, 10);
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
    await inSteps(mic.start(kept), t);
  };
  /** The page does this when the clock or the room says so. */
  const finish = async () => {
    await inSteps(mic.finish(), t);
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

/** The same story, stopped before the question comes. */
const noQuestion = () => voice("2-clean-b").filter(({ at }) => at < 11 * SECOND);

test("the nudge comes at 15 seconds with no question, and goes once there's one", async () => {
  const { room, start, finish, t } = await phone(playing(noQuestion()).open);
  await start();
  const { endsAt } = await room.stage();
  await until(t, endsAt! - 15 * SECOND - 1);
  expect((await room.stage()).nudge).toBe(false);
  await until(t, endsAt! - 15 * SECOND);
  expect((await room.stage()).nudge).toBe(true);
  await finish();

  const late = voice("2-clean-b").map(({ at, message }) => ({ at: at + 5 * SECOND, message }));
  const other = await phone(playing(late).open);
  await other.start();
  await wait(other.t, 15.5 * SECOND);
  expect((await other.room.stage()).nudge).toBe(true);
  await wait(other.t, 8 * SECOND);
  expect((await other.room.stage()).nudge).toBe(false);
});

test("with no question they get 10 seconds to tap one of their own lines", async () => {
  const { room, start, finish, t } = await phone(playing(noQuestion()).open);
  await start();
  await wait(t, 12 * SECOND);
  await finish();
  expect(await room.state("Ana")).toBe("picking");
  const { endsAt } = await room.stage();
  expect(endsAt! - Date.now()).toBeGreaterThan(9 * SECOND);
  expect((await room.mine("Ana"))?.using).toBe("spoken");
  const lines = (await room.mySentences("Ana"))!.sentences;
  expect(lines.length).toBeGreaterThan(1);
  await room.choose("Ana", 1);
  expect(await room.stage()).toMatchObject({ stage: "question", question: lines[1] });
});

test("someone who doesn't pick lets the next person go", async () => {
  const { room, start, finish, t } = await phone(playing(noQuestion()).open);
  await room.raise("Ben");
  await start();
  await wait(t, 12 * SECOND);
  await finish();
  await until(t, (await room.stage()).endsAt! + SECOND);
  expect(await room.state("Ben")).toBe("up");
});

test("tapping another line swaps the question that was kept", async () => {
  const { room, start, finish, t } = await phone(playing(voice("4-clean-c")).open);
  await start();
  await wait(t, 15 * SECOND);
  await finish();
  expect((await room.stage()).question).toBe("What time are they allowed to start?");
  const { sentences } = (await room.mySentences("Ana"))!;
  await room.choose("Ana", 0);
  expect((await room.stage()).question).toBe(sentences[0]);
});
