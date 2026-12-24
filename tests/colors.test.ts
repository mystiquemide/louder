// @vitest-environment edge-runtime
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { api, internal } from "../convex/_generated/api";
import { SETS } from "../convex/colors";
import { COLORS, contrast, valuesFor } from "../src/colors";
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
    await t.mutation(api.colors.pick, { code, hostKey: hostKey!, colors });
    expect(await shown()).toBe(colors);
  }
  vi.advanceTimersByTime(24 * 3600 * SECOND);
  await t.mutation(internal.crons.deleteOld, {});
  expect(await shown()).toBe("ink");
});

test("only the host picks, and only colors we know", async () => {
  const t = startBackend();
  const { code, hostKey } = await makeRoom(t, "real");
  const pick = (hostKey: string, colors: string) =>
    refusal(t.mutation(api.colors.pick, { code, hostKey, colors }));
  expect((await pick("not the key", "cherry")).code).toBe("not_host");
  for (const colors of ["", "red", "Cherry", "toString", "url(//x.y)"]) {
    expect((await pick(hostKey!, colors)).code).toBe("bad_colors");
  }
});

test.each(Object.entries(COLORS))("words read on everything in %s", (_, set) => {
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
    ["--nmute", "--raise"],
  ] as const;
  for (const [words, behind] of pairs) {
    expect(contrast(its[words], its[behind]), `${words} on ${behind}`).toBeGreaterThanOrEqual(4.5);
  }
  expect(contrast("#ffffff", its["--pine"])).toBeGreaterThanOrEqual(4.5);
});
