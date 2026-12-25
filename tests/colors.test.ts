// @vitest-environment edge-runtime
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { api, internal } from "../convex/_generated/api";
import { SETS } from "../shared/colorSets";
import { COLORS, contrast, setFrom, valuesFor, wordsOn } from "../src/colors";
import { makeRoom, refusal, SECOND, startBackend } from "./helpers";

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime("2026-12-24T12:00:00Z");
});
afterEach(() => vi.useRealTimers());

test("a host picks the event's colors, and they stay a week after it ends", async () => {
  const t = startBackend();
  const { code, hostKey } = await makeRoom(t, "real");
  const shown = async () => (await t.query(api.rooms.open, { code }))?.colors;
  expect(await shown()).toBe("louder");
  for (const colors of SETS) {
    await t.mutation(api.rooms.setColors, { code, hostKey: hostKey!, colors });
    expect(await shown()).toBe(colors);
  }
  await t.mutation(api.rooms.setColors, { code, hostKey: hostKey!, colors: "#A1b2C3" });
  expect(await shown()).toBe("#A1b2C3");
  await t.mutation(api.rooms.setColors, { code, hostKey: hostKey!, colors: "ink" });
  vi.advanceTimersByTime(24 * 3600 * SECOND);
  await t.mutation(internal.crons.deleteOld, {});
  expect(await shown()).toBe("ink");
});

test("only the host picks, and only colors we know", async () => {
  const t = startBackend();
  const { code, hostKey } = await makeRoom(t, "real");
  const pick = (hostKey: string, colors: string) =>
    refusal(t.mutation(api.rooms.setColors, { code, hostKey, colors }));
  expect((await pick("not the key", "cherry")).code).toBe("not_host");
  for (const colors of [
    "",
    "red",
    "Cherry",
    "toString",
    "url(//x.y)",
    "#fff",
    "#12345g",
    "#1234567",
    "1c6a52",
    "#1c6a52;",
  ]) {
    expect((await pick(hostKey!, colors)).code).toBe("bad_colors");
  }
});

const HARD = {
  white: "#ffffff",
  black: "#000000",
  "bright yellow": "#ffff00",
  "mid gray": "#808080",
  "pale pink": "#ffd1dc",
  "pure red": "#ff0000",
  "neon green": "#00ff66",
  "deep blue": "#0000ff",
  orange: "#ff7a00",
  "the hardest gray": "#949494",
};
const EVERY = [
  ...Object.entries(COLORS),
  ...Object.entries(HARD).map(([name, color]) => [name, setFrom(color)] as const),
];

test.each(EVERY)("words read on everything in %s", (_, set) => {
  const its = valuesFor(set);
  const pairs = [
    ["--onmain", "--cobalt"],
    ["--onmain", "--lift"],
    ["--onmain", "--press"],
    ["--ink", "--pink"],
    ["--ink", "--sky"],
    ["--ink", "--blue"],
    ["--ink", "--ice"],
    ["--ink", "--bone"],
    ["--quiet", "--ice"],
    ["--ghost", "--ice"],
    ["--mark", "--snow"],
    ["--snow", "--night"],
    ["--nmute", "--night"],
  ] as const;
  for (const [words, behind] of pairs) {
    expect(contrast(its[words], its[behind]), `${words} on ${behind}`).toBeGreaterThanOrEqual(4.5);
  }
  expect(contrast("#ffffff", its["--pine"])).toBeGreaterThanOrEqual(4.5);
});

test("words read on any color someone could pick", () => {
  for (let i = 0; i < 4096; i++) {
    const color = `#${[i >> 8, (i >> 4) & 15, i & 15].map((part) => (part * 17).toString(16).padStart(2, "0")).join("")}`;
    const set = setFrom(color);
    expect(contrast(wordsOn(set), set.main), color).toBeGreaterThanOrEqual(4.5);
    const its = valuesFor(set);
    expect(contrast(its["--ghost"], its["--ice"]), color).toBeGreaterThanOrEqual(4.5);
    expect(contrast(its["--ice"], its["--snow"]), color).toBeGreaterThan(1.05);
    expect(contrast(its["--bone"], its["--snow"]), color).toBeGreaterThan(1.11);
    expect(contrast(its["--ink"], its["--bone"]), color).toBeGreaterThanOrEqual(4.5);
    // Whatever's picked shows, on white and on the next-up color
    for (const behind of ["--snow", "--pink"] as const) {
      expect(contrast(its["--mark"], its[behind]), color).toBeGreaterThanOrEqual(3);
    }
  }
});
