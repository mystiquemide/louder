import { expect, test } from "vitest";
import { ConvexError } from "convex/values";
import { readRefusal } from "../src/refusal";
import { whatNow, type Hand } from "../src/whatNow";
import { linesFor, WORDS } from "../src/words";

type Facts = Parameters<typeof whatNow>[0];
const quiet: Facts = {
  hand: null,
  view: { stage: "empty" },
  mine: false,
  tapped: false,
  named: false,
  naming: false,
  putAway: false,
  editing: false,
  after: null,
  mic: { is: "off", trouble: null },
};
const hand = (state: string, more: object = {}) =>
  ({ name: "Ana", state, using: null, place: null, ...more }) as Hand;
const now = (facts: Partial<Facts>) => whatNow({ ...quiet, ...facts });
const asking = { stage: "question" } as const;

test("asks a newcomer their name, and lets someone we know read along", () => {
  expect(now({})).toBe("name");
  expect(now({ view: { stage: "talking" } })).toBe("name");
  expect(now({ view: { stage: "talking" }, named: true })).toBe("along");
  expect(now({ view: { stage: "talking" }, named: true, naming: true })).toBe("name");
  expect(now({ named: true })).toBe("name");
});

test("follows a turn from the line to the question", () => {
  const talking = { stage: "talking" } as const;
  expect(now({ hand: hand("waiting", { place: 2 }), view: talking })).toBe("line");
  expect(now({ hand: hand("waiting", { place: 1 }), view: talking })).toBe("next");
  expect(now({ hand: hand("up") })).toBe("up");
  expect(now({ hand: hand("opening", { using: "typed" }) })).toBe("typing");
  expect(now({ hand: hand("talking", { using: "typed" }) })).toBe("sent");
  expect(now({ hand: hand("picking") })).toBe("picking");
  const mic = (is: "off" | "opening" | "on" | "closing") => ({ is, trouble: null });
  const spoken = { hand: hand("talking", { using: "spoken" }), view: talking };
  expect(now({ hand: hand("up"), mic: mic("opening") })).toBe("opening");
  expect(now({ ...spoken, mic: mic("on") })).toBe("listening");
  expect(now({ ...spoken, mic: mic("closing") })).toBe("listening");
  expect(now({ ...spoken, mic: { is: "off", trouble: "offline" } })).toBe("no-mic");
  // Reloaded halfway through, so the mic is off again.
  expect(now({ ...spoken, mic: mic("off") })).toBe("up");
  const done = { hand: hand("done"), view: asking, mine: true, named: true };
  expect(now(done)).toBe("sees");
  expect(now({ ...done, putAway: true })).toBe("along");
  expect(now({ ...done, view: { stage: "cleared" } })).toBe("cleared");
  expect(now({ ...done, hand: hand("waiting", { place: 1 }) })).toBe("next");
});

test("fixing a question lasts as long as it's up, and what comes after says so", () => {
  const up = { view: asking, mine: true, hand: hand("done"), named: true };
  expect(now({ ...up, editing: true })).toBe("editing");
  expect(now({ ...up, editing: true, putAway: true })).toBe("editing");
  expect(now({ ...up, editing: true, view: { stage: "cleared" } })).toBe("cleared");
  expect(now({ view: asking, hand: hand("done"), after: "off" })).toBe("off");
  expect(now({ hand: hand("done"), after: "down" })).toBe("down");
  expect(now({ hand: hand("waiting", { place: 1 }), after: "down" })).toBe("next");
  expect(now({ hand: hand("done"), after: "down", naming: true })).toBe("name");
});

test("offers Same question to everyone except the person who asked", () => {
  expect(now({ view: asking })).toBe("question");
  expect(now({ view: asking, hand: hand("waiting", { place: 3 }) })).toBe("question");
  expect(now({ view: asking, tapped: true })).toBe("counted");
  const stays = { view: asking, tapped: true, putAway: true };
  expect(now({ ...stays, hand: hand("waiting", { place: 3 }) })).toBe("line");
  expect(now({ view: asking, naming: true })).toBe("name");
  expect(now({ view: asking, mine: true, hand: hand("done") })).toBe("sees");
});

test("Ask another asks someone new for their name first", () => {
  const up = { view: asking, mine: true, hand: hand("done") };
  expect(now({ ...up, naming: true })).toBe("name");
  expect(now({ ...up, view: { stage: "cleared" }, naming: true })).toBe("name");
});

test("tells people when their turn went by", () => {
  expect(now({ hand: hand("missed") })).toBe("missed");
  expect(now({ hand: hand("skipped") })).toBe("skipped");
});

test("every refusal has its own lines, or says nothing", () => {
  for (const code of ["wrong_moment", "not_your_question", "no_sentence", "your_own_question", "empty"]) {
    expect(linesFor(code)).toBeNull();
  }
  expect(linesFor("not_your_turn")).toBe(WORDS.phone.missed);
  expect(linesFor("line_full")).toBe(WORDS.phone.lineFull);
  expect(linesFor("no_room")).toBe(WORDS.phone.ended);
  for (const code of ["bad_browser", "unknown", "something new", "constructor"]) {
    expect(linesFor(code)).toBe(WORDS.broke);
  }
});

test("reads a refusal without trusting its shape", () => {
  expect(readRefusal(new ConvexError({ code: "line_full" })).code).toBe("line_full");
  expect(readRefusal(new ConvexError("odd")).code).toBe("unknown");
  expect(readRefusal(new Error("Server Error")).code).toBe("unknown");
  const { until } = readRefusal(new ConvexError({ code: "too_many", seconds: 20 }));
  expect(until! - Date.now()).toBeGreaterThan(19_000);
});

test("a cleared screen says so at once, whatever they were doing", () => {
  const cleared = { view: { stage: "cleared" }, named: true } as const;
  for (const state of ["up", "opening", "talking", "picking"]) {
    expect(now({ ...cleared, hand: hand(state, { using: "typed" }) })).toBe("cleared");
  }
  expect(now({ ...cleared, hand: hand("waiting", { place: 2 }) })).toBe("line");
});
