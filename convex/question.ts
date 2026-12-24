// Finds the question in what someone said, with plain rules and no outside service.

/** Sentences that end like a question but aren't asking anything. */
const TAGS = [
  "right",
  "you know",
  "okay",
  "you know what i mean",
  "does that make sense",
  "can you hear me",
  "is this on",
];
const TAG_ENDING = /, (right|you know)\?$/i;

/** How people ask without a question mark. */
const OPENERS =
  /\b(i was wondering|i was just wondering|i'm wondering|i wanted to ask|i want to ask|i'd like to ask|i'd like to know|i want to know|my question is|can you tell|could you tell|does anyone know)\b/i;

const FILLERS = /^((so|um|uh|er|well|okay|like|hi|hey),?\s+)+/i;

/** The last real question they asked, in their own words. */
export function findQuestion(said: string): string | null {
  const sentences = splitSentences(said).reverse();
  const found =
    sentences.find((one) => /\?["”’]?$/.test(one) && !isTag(one)) ??
    sentences.find((one) => OPENERS.test(one.replaceAll("’", "'")));
  return found ? trimStart(found) : null;
}

export function splitSentences(said: string): string[] {
  return said
    .trim()
    .split(/(?<=[.?!]["”’]?)\s+/)
    .filter(Boolean);
}

/** Drops the "so, um" from the front and changes nothing else. */
export function trimStart(sentence: string): string {
  const rest = sentence.replace(FILLERS, "");
  return rest.charAt(0).toUpperCase() + rest.slice(1);
}

function isTag(sentence: string) {
  const bare = trimStart(sentence).toLowerCase().replace(/[^a-z' ]/g, "").trim();
  return TAGS.includes(bare) || TAG_ENDING.test(sentence);
}
