// AssemblyAI guesses again and again while someone talks, and a later guess can leave out small words
// it already had. Once a word is up it stays, until AssemblyAI settles on the sentence.
import type { Heard } from "./listen";

/** The same word, whatever its capitals and commas. */
const plain = ({ text }: Heard) => text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

/** The next guess, with any word put back that went missing with nothing in its place. */
export function steady(shown: Heard[], guess: Heard[]): Heard[] {
  const next = guess.flatMap(apart);
  const before = shown.map(plain);
  const after = next.map(plain);
  const same = matches(before, after);
  const isNew = (at: number) => !same.some(([, b]) => b === at);
  const words: Heard[] = [];
  let [a, b] = [0, 0];
  for (const [toA, toB] of [...same, [before.length, after.length]]) {
    // Something else came in its place, so that's a correction.
    if (toB > b) words.push(...next.slice(b, toB));
    else {
      for (; a < toA; a++) {
        const last = words.at(-1);
        // Right beside the gap it's the same word, moved. Further on it's another one, like a second "the".
        const moved = [toB - 2, toB + 1].some((at) => after[at] === before[a] && isNew(at));
        const twice = moved || before[a] === after[toB] || (last && plain(last) === before[a]);
        if (before[a] && !twice) words.push(shown[a]);
      }
    }
    if (toB < next.length) words.push(next[toB]);
    [a, b] = [toA + 1, toB + 1];
  }
  return words;
}

/** The longest run of words both have in the same order, as pairs of places. */
function matches(before: string[], after: string[]) {
  const longest = Array.from({ length: before.length + 1 }, () => new Array<number>(after.length + 1).fill(0));
  for (let a = before.length - 1; a >= 0; a--) {
    for (let b = after.length - 1; b >= 0; b--) {
      longest[a][b] =
        before[a] === after[b]
          ? longest[a + 1][b + 1] + 1
          : Math.max(longest[a + 1][b], longest[a][b + 1]);
    }
  }
  const pairs: [number, number][] = [];
  for (let a = 0, b = 0; a < before.length && b < after.length; ) {
    if (before[a] === after[b]) pairs.push([a++, b++]);
    else if (longest[a + 1][b] >= longest[a][b + 1]) a++;
    else b++;
  }
  return pairs;
}

/** Guesses can also stick two sentences together, like "Street.We" or "aboutWhen". Names like YouTube stay whole. */
const STUCK =
  /(?<=\p{L}{2}[.?!])(?=I\b|\p{Lu}\p{Ll})|(?<=\p{Ll})(?=(?:What|When|Where|Why|Who|How|Is|Are|Was|Can|Could|Would|Should|Do|Does|Did|Will|I|We|You|They|He|She|It|My|Our|The|This|That|There|These|So|But|And|If|Then|Now|Also)$)/u;

function apart(word: Heard): Heard[] {
  const { start, end } = word;
  const texts = word.text.split(STUCK);
  const each = (end - start) / texts.length;
  return texts.map((text, i) => ({ text, start: start + i * each, end: start + (i + 1) * each }));
}
