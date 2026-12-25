import { expect, test } from "vitest";
import { findQuestion, splitSentences } from "../shared/question";
import { speeches } from "./speeches";

test("at least 55 of the 58 speeches leave the right question", () => {
  const misses = speeches.flatMap(({ said, question }, i) => {
    const got = findQuestion(said);
    return got === question ? [] : [{ speech: i + 1, got, question }];
  });
  console.log(`${speeches.length - misses.length} of ${speeches.length} right`, misses);
  expect(speeches).toHaveLength(58);
  expect(misses.length).toBeLessThanOrEqual(3);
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

test("short forms and initials don't end a sentence", () => {
  for (const whole of [
    "Does the 14 bus stop at St. Mary's on Sundays?",
    "Did Mr. Hall, Mrs. Diaz and Ms. Chen agree with Dr. Osei?",
    "Will Rev. Brown and Sam Jones Jr. be there?",
    "Is this the only one in the U.S. right now?",
    "Has J. Lopez or T. S. Reed signed it?",
  ]) {
    expect(findQuestion(`I live nearby. ${whole} Thanks.`)).toBe(whole);
  }
  for (const [said, first] of [
    ["So do I. Who pays?", "So do I."],
    ["It starts at 7 p.m. Who pays?", "It starts at 7 p.m."],
    ["I came in first. Who pays?", "I came in first."],
    ["We don't have WiFi or TVs. Who pays?", "We don't have WiFi or TVs."],
  ]) {
    expect(splitSentences(said)).toEqual([first, "Who pays?"]);
  }
});

test("I'm just wondering counts as asking", () => {
  expect(findQuestion("Hi. I'm just wondering who runs this.")).toBe("I'm just wondering who runs this.");
  expect(findQuestion("So I’m just wondering who runs this")).toBe("I’m just wondering who runs this");
});

test("mic checks and okays aren't questions", () => {
  for (const check of [
    "Hello?", "Hello? Hello?", "Is this thing on?", "Can everyone hear me?", "Um, can everyone hear me?",
    "I'll keep it short, okay?", "I'll keep it short, OK?",
  ]) {
    expect([check, findQuestion(check)]).toEqual([check, null]);
    expect(findQuestion(`Who pays? ${check}`)).toBe("Who pays?");
  }
  expect(findQuestion("Is the park okay?")).toBe("Is the park okay?");
  expect(findQuestion("Can everyone hear me out on the parking plan?")).toBe("Can everyone hear me out on the parking plan?");
});

test("short ways of asking are found in a ramble with no question mark", () => {
  for (const [said, question] of [
    ["hey so im new here and my kid loves the pool anyway what about the dogs", "What about the dogs"],
    ["hi ive lived here ten years and i read a lot any update on the library", "Any update on the library"],
    ["i pay my taxes i wonder if you could tell us what the budget is", "I wonder if you could tell us what the budget is"],
    ["it gets so cold in the hall can we get a text or something", "Can we get a text or something"],
    ["we put a tent up last year is that allowed", "Is that allowed"],
    ["i dont have any news on that and im fine", null],
    ["i think that is okay and we should do it", null],
    ["all we can get is a text", null],
    ["we do what we can we really do", null],
  ]) {
    expect(findQuestion(said!)).toBe(question);
  }
});
