// Where the question sits in what was said, and how big the words can be.

const bare = (word: string) => word.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

export const split = (text: string) => text.split(/\s+/).filter(Boolean);

/** The place where the question starts in the speech, or -1. The last match wins, like the question itself. */
export function findIn(spoken: string[], question: string[]) {
  const said = spoken.map(bare);
  const asked = question.map(bare);
  for (let at = said.length - asked.length; at >= 0; at--) {
    if (asked.every((word, i) => word === said[at + i])) return at;
  }
  return -1;
}

/** In units of 1% of the stage's width. */
export function talkSize(letters: number) {
  if (letters < 200) return 4.3;
  return letters < 300 ? 3.8 : 3.2;
}

export function questionSize(letters: number) {
  if (letters < 44) return 9;
  if (letters < 85) return 7;
  if (letters < 135) return 5.8;
  return letters < 210 ? 4.7 : 3.8;
}
