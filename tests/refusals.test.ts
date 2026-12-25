// Every refusal the backend can give has its own line, stays quiet, or falls back to a friendly one.
import { expect, test } from "vitest";
import { linesFor, WORDS } from "../src/words";

const sources = import.meta.glob<string>("../convex/*.ts", {
  query: "?raw",
  import: "default",
  eager: true,
});
const codes = new Set(
  Object.values(sources).flatMap((text) =>
    [...text.matchAll(/fail\("([a-z_]+)"/g)].map((found) => found[1]),
  ),
);

// Nobody can cause these by tapping, or the screen that would is a host's. The mic's have their own lines.
// too_many has its own lines on the page that can meet it, because it counts down.
const FALLS_BACK = [
  "bad_browser",
  "bad_colors",
  "bad_picture",
  "bad_title",
  "mic_done_today",
  "mic_no_answer",
  "mic_not_working",
  "no_more_passes",
  "no_more_pictures",
  "not_host",
  "too_many",
];

test("a new refusal can't slip in without a decision about its line", () => {
  expect(codes.size).toBeGreaterThan(10);
  const fellBack = [...codes].filter((code) => linesFor(code) === WORDS.broke);
  expect(fellBack.sort()).toEqual(FALLS_BACK);
});

test("an unknown code gets the friendly line, never the code", () => {
  expect(linesFor("something_new")).toBe(WORDS.broke);
  expect(linesFor("toString")).toBe(WORDS.broke);
});
