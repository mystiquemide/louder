// Words that AssemblyAI leaves out of a later guess, and then brings back.
import { expect, test } from "vitest";
import { putTogether, type Message } from "../src/lib/listen";

const turn = (said: string, end_of_turn = false): Message => ({
  type: "Turn",
  turn_order: 0,
  end_of_turn,
  words: said.split(" ").map((text, i) => ({ text, start: i * 200, end: i * 200 + 160 })),
});

/** What's up after each guess. */
function shown(...guesses: string[]) {
  const put = putTogether();
  return guesses.map((said) => put(turn(said))!.map((word) => word.text).join(" ")).at(-1);
}

test("a word that vanishes with nothing in its place stays up", () => {
  const line = "there's a line out the door, which I'm not complaining about.";
  expect(
    shown(line, "there's a line the door, which I'm not complaining about. When you close the street"),
  ).toBe(`${line} When you close the street`);
  expect(shown("We open at 5, and by 7", "We open 5, and 7", "We open 5, and 7 there's a line")).toBe(
    "We open at 5, and by 7 there's a line",
  );
  expect(shown("I run the bakery on Main Street.", "I run the bakery on Street.")).toBe(
    "I run the bakery on Main Street.",
  );
});

test("it's held even when the same word comes again later", () => {
  // Two guesses from a real recording.
  expect(
    shown(
      "We open 5, 7, there's a line out the door, which I'm not complaining about.",
      "We open 5, 7, there's a line out door, which I'm not complaining about. When you closed the street last",
    ),
  ).toBe(
    "We open 5, 7, there's a line out the door, which I'm not complaining about. When you closed the street last",
  );
  expect(shown("I went to town to eat", "I went town to eat and then to bed")).toBe(
    "I went to town to eat and then to bed",
  );
  expect(shown("she has a cat a dog", "she has a cat dog and a bird")).toBe("she has a cat a dog and a bird");
});

test("a real correction still shows", () => {
  expect(shown("When you close the street", "When you closed the street")).toBe("When you closed the street");
  expect(shown("How do I", "How do my customers")).toBe("How do my customers");
  expect(shown("Hello, how are you?", "I'm a teacher")).toBe("I'm a teacher");
});

test("no word shows twice", () => {
  expect(shown("is there a line the door", "is there a line out the door")).toBe("is there a line out the door");
  // It came back, moved, or was only ever there twice by mistake.
  expect(shown("a line out the door", "a line the door", "a line out the door")).toBe("a line out the door");
  expect(shown("so nobody called", "so called nobody")).toBe("so called nobody");
  expect(shown("the the door", "the door")).toBe("the door");
});

test("two sentences never run together, and names stay whole", () => {
  expect(shown("I'm on Main Street.We open at 5")).toBe("I'm on Main Street. We open at 5");
  expect(shown("which I'm not complaining aboutWhen you close")).toBe("which I'm not complaining about When you close");
  // From a real recording.
  expect(shown("Thanks for TalkMy name is Sam")).toBe("Thanks for Talk My name is Sam");
  const names = "Ask McDonald about YouTube, LinkedIn, AssemblyAI and U.S. Node.js";
  expect(shown(names)).toBe(names);
});

test("what AssemblyAI settles on replaces everything, word for word", () => {
  const put = putTogether();
  put(turn("a line out the door"));
  put(turn("a line the door"));
  const settled = turn("There's a line the door.", true);
  expect(put(settled)).toEqual(settled.type === "Turn" && settled.words);
});
