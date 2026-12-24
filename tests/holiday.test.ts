import { expect, test } from "vitest";
import { inSeason } from "../src/holiday";

test("the holiday look is on from December 1 to January 6", () => {
  const on = (month: number, day: number) => inSeason(new Date(2027, month - 1, day));
  expect([on(11, 30), on(12, 1), on(1, 6), on(1, 7)]).toEqual([false, true, true, false]);
});
