import { expect, test } from "vitest";
import { findIn, split } from "../src/parts/speech";
import { nth, WORDS } from "../src/words";

const said = split("So, I ran the booth. Where do we park? so, Where do we park?");

test("finds the question in the speech, the last time it was said", () => {
  expect(findIn(said, split("Where do we park?"))).toBe(10);
  expect(findIn(said, split("I ran the booth."))).toBe(1);
});

test("finds nothing when the question was never said out loud", () => {
  expect(findIn(said, split("When does the bridge open?"))).toBe(-1);
  expect(findIn([], split("When does the bridge open?"))).toBe(-1);
});

test("counts places and people the way people say them", () => {
  expect([1, 2, 3, 4, 11, 12, 13, 21, 102, 111].map(nth)).toEqual([
    "1st", "2nd", "3rd", "4th", "11th", "12th", "13th", "21st", "102nd", "111th",
  ]);
  expect(WORDS.stage.same(1)).toBe("1 person has the same question");
  expect(WORDS.stage.same(499)).toBe("499 people have the same question");
  expect(WORDS.stage.same(500)).toBe("500+ people have the same question");
});
