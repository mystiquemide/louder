import { expect, test } from "vitest";
import { findQuestion, splitSentences } from "../convex/question";
import { speeches } from "./speeches";

test("at least 36 of the 40 speeches leave the right question", () => {
  const misses = speeches.flatMap(({ said, question }, i) => {
    const got = findQuestion(said);
    return got === question ? [] : [{ speech: i + 1, got, question }];
  });
  console.log(`${speeches.length - misses.length} of ${speeches.length} right`, misses);
  expect(speeches).toHaveLength(40);
  expect(misses.length).toBeLessThanOrEqual(4);
});

test("fillers go from the front only, and nothing else changes", () => {
  expect(findQuestion("so, UM, well okay why is it, like, so loud?")).toBe("Why is it, like, so loud?");
  expect(findQuestion("Sort of like that, or not?")).toBe("Sort of like that, or not?");
  expect(findQuestion("Hi, is this on?")).toBeNull();
  expect(findQuestion("So, right?")).toBeNull();
  expect(findQuestion("I’d like to know who pays")).toBe("I’d like to know who pays");
  expect(findQuestion("")).toBeNull();
});

test("numbers and addresses don't split a sentence", () => {
  expect(splitSentences("It's 3.5 miles to example.com today. Why? Go!")).toEqual([
    "It's 3.5 miles to example.com today.", "Why?", "Go!",
  ]);
});
