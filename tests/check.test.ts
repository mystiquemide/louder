import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { makeCheck } from "../src/lib/check";
import { tall } from "../src/lib/loudness";

const QUIET = -60;
const TALKING = -25;
let loud = QUIET;
let signal: AbortSignal;
let end: () => void;
const opened = async (how: { signal: AbortSignal; onEnd: () => void }) => {
  signal = how.signal;
  end = how.onEnd;
  return () => loud;
};

beforeEach(() => {
  vi.useFakeTimers();
  loud = QUIET;
  vi.stubGlobal("navigator", { onLine: true, userAgent: "", mediaDevices: { getUserMedia() {} } });
  vi.stubGlobal("AudioWorkletNode", class {});
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test("it says it can hear you only once real sound comes in", async () => {
  const check = makeCheck(opened);
  expect(check.now().is).toBe("off");
  await check.start();
  await vi.advanceTimersByTimeAsync(20_000);
  expect(check.now().is).toBe("listening");
  loud = TALKING;
  await vi.advanceTimersByTimeAsync(140);
  expect(check.now().is, "a click isn't a voice").toBe("listening");
  await vi.advanceTimersByTimeAsync(500);
  expect(check.now().is).toBe("heard");
  expect(signal.aborted).toBe(false);
  check.close();
  expect(signal.aborted, "Done turns the mic off").toBe(true);
  expect(check.now().is).toBe("off");
});

test("it turns itself off after 30 seconds, heard or not", async () => {
  for (loud of [QUIET, TALKING]) {
    const check = makeCheck(opened);
    await check.start();
    await vi.advanceTimersByTimeAsync(29_900);
    expect(signal.aborted).toBe(false);
    await vi.advanceTimersByTimeAsync(200);
    expect(signal.aborted).toBe(true);
    expect(check.now().is).toBe("off");
  }
});

test("a blocked mic, or one that isn't moving, opens the steps with the mic off", async () => {
  const blocked = makeCheck(async () => {
    throw new DOMException("", "NotAllowedError");
  });
  await blocked.start();
  expect(blocked.now()).toEqual({ is: "steps", trouble: "blocked" });

  const still = makeCheck(opened);
  await still.start();
  still.notMoving();
  expect(still.now()).toEqual({ is: "steps", trouble: null });
  expect(signal.aborted).toBe(true);
  await still.start();
  expect(still.now().is).toBe("listening");
});

test("closing it while the browser is still asking never leaves the mic on", async () => {
  let answer: (level: () => number) => void = () => {};
  const check = makeCheck((how) => {
    signal = how.signal;
    return new Promise((yes) => (answer = yes));
  });
  const starting = check.start();
  check.close();
  answer(() => TALKING);
  await starting;
  await vi.advanceTimersByTimeAsync(1000);
  expect(signal.aborted).toBe(true);
  expect(check.now().is).toBe("off");
});

test("it closes when the mic is pulled out, or nobody's looking any more", async () => {
  const check = makeCheck(opened);
  await check.start();
  end();
  expect(check.now().is).toBe("off");
  const leave = check.watch(() => {});
  await check.start();
  leave();
  await vi.advanceTimersByTimeAsync(1);
  expect(signal.aborted).toBe(true);
});

test("the mic check has no way to reach AssemblyAI, Convex or anything else", async () => {
  const files = import.meta.glob<string>("../src/lib/check.ts", { query: "?raw", import: "default", eager: true });
  const [code] = Object.values(files);
  expect(code).not.toMatch(/WebSocket|fetch\(|convex|assemblyai|listen"|MediaRecorder|XMLHttpRequest|sendBeacon/i);
});

test("a quiet room rests the bars, and a voice moves them", () => {
  expect(tall(QUIET)).toBe(tall(-100));
  expect(tall(TALKING)).toBeGreaterThan(tall(QUIET));
});
