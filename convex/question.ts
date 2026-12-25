// Finds the question in what someone said, with plain rules and no outside service.

/** Sentences that end like a question but aren't asking anything. */
const TAGS = [
  "right",
  "you know",
  "okay",
  "you know what i mean",
  "know what i mean",
  "do you know what i mean",
  "do you see what i mean",
  "does that make sense",
  "can you hear me",
  "can everyone hear me",
  "is this on",
  "is this thing on",
  "hello",
];
const TAG_ENDING = /, ((do )?(you )?(know|see) what i mean|right|you know|okay|ok)\?$/i;

/** How people ask without a question mark. Read without apostrophes, because plenty of people skip them. */
const ASKING =
  "i was (just )?wondering|im (just )?wondering|i (just )?wanted to ask|i want to ask|id like to ask|i would like to ask|" +
  "i wonder if|id like to know|i would like to know|i want to know|my question is|does any(one|body) know|" +
  "(can|could) (you|some(one|body)|any(one|body)) (please )?tell";
const OPENERS = new RegExp(`\\b(${ASKING})\\b`, "i");

const HELPS =
  "is|are|was|were|do|does|did|can|could|will|would|should|has|have|isnt|arent|dont|doesnt|didnt|cant|wont|wouldnt|shouldnt|couldnt";
const PEOPLE = "i|you|we|they|he|she|it|there|someone|somebody|anyone|anybody|people|my|our|your|their";
const THINGS = `${PEOPLE}|the|a|an|this|that|these|those`;
/** "When are you", "how much is this", "what time does the". */
const TURNED = `(when|where|why|who|(how|what|which|whose)( (?!(${PEOPLE}) )\\w+){0,3}?) (${HELPS}) (${THINGS})`;
/** "What's the", "how's it", "who's paying". */
const SHORT = `(whens|wheres|whys|hows|whats) (${THINGS})|whos \\w+ing|how come`;
/** "What about the dogs", "any update on the library". */
const ABOUT = "(what|how) about|any (update|updates|news) on";
/** "I don't have any news on that" isn't asking. */
const NOT_AFTER = "\\b(know|knows|is|thats|was|have|had|got|get|see|seen|hear|heard|there|without|for|want|need) ";
const YES_OR_NO =
  `(is|are|was|were|will|does|did|can|could|would|should|has) (${THINGS})|do (${PEOPLE})`;

/** A sentence that asks, whatever it ends with. */
const ASKS = new RegExp(`^(and |but )?((if .+ )?(${TURNED}|${SHORT}|${ABOUT})|${YES_OR_NO}|who (?!knows|cares)\\w+)\\b`, "i");
/** The same in the middle of a ramble. "Who is" only counts after a pause word, because "my son who is six" isn't asking. */
const TURNS_TO = new RegExp(
  `\\b(${ASKING}|(?<!\\b(is|thats|was) )${TURNED}|(?<!${NOT_AFTER})(${ABOUT})|${SHORT}|(?<!\\bwe )(can|could) (we|you|someone|somebody|anyone|anybody)|(is|are) there|` +
    `is (this|that|it) (allowed|okay|ok|possible)|` +
    `(?<=\\b(so|and|but|anyway|like|um|uh|well|okay|ok|just|basically) )who (is|are|was|will|does|do|decides|pays|gets|runs) )\\b`,
  "gi",
);

const FILLERS = /^((so|um|uh|er|well|okay|like|hi|hey),?\s+)+/i;
const plain = (text: string) => text.replace(/['’]/g, "");

/** The last real question they asked, in their own words. Until they've finished, half a sentence like "is it" doesn't count. */
export function findQuestion(said: string, finished = true): string | null {
  const sentences = splitSentences(said).reverse();
  const found =
    sentences.find((one) => /\?["”’]?$/.test(one) && !isTag(one)) ??
    sentences.find((one) => OPENERS.test(plain(one))) ??
    (finished ? sentences : []).find((one) => ASKS.test(plain(trimStart(one))) && !isTag(one));
  return found ? trimStart(found) : null;
}

/**
 * Dots that don't end a sentence: "St. Mary's", and single letters like
 * "J. Lopez" or "U.S.". Capitals only, so "7 p.m." can end one, and so can "So do I."
 */
const NOT_AN_END = /(?<![\p{L}\p{N}'’])(?:St|Mrs?|Ms|Dr|Rev|Jr|[A-HJ-Z])\.$/u;

export function splitSentences(said: string): string[] {
  const sentences: string[] = [];
  for (const part of said.trim().split(/(?<=[.?!]["”’]?)\s+/).filter(Boolean)) {
    const last = sentences.at(-1);
    if (last && NOT_AN_END.test(last)) sentences[sentences.length - 1] = `${last} ${part}`;
    else sentences.push(part);
  }
  return sentences.flatMap(splitRamble);
}

/** With no full stops, the question starts wherever the ramble turns into one. */
function splitRamble(sentence: string): string[] {
  const words = sentence.split(/\s+/);
  const bare = words.map((word) => plain(word).toLowerCase().replace(/[^\p{L}\p{N}]+$/u, ""));
  if (ASKS.test(plain(trimStart(sentence)))) return [sentence];
  const text = bare.join(" ");
  const wordAt = (at: number) => text.slice(0, at).split(" ").length - 1;
  const starts = [...text.matchAll(TURNS_TO)].map((match) => wordAt(match.index));
  let start = starts.pop();
  if (start === undefined) return [sentence];
  // "I want to know when are you" is one question, and so is "when is it and who pays".
  for (const before of starts.reverse()) {
    const joined = /^(and|or)$/.test(bare[start - 1]);
    if (!joined && start - before > 6) break;
    start = before;
  }
  // "If the road is closed where do we park" starts at the if.
  const lead = bare.slice(0, start);
  const when = lead.lastIndexOf("if");
  const sure = !/^(know|knows|wonder|wondering|see|sure|ask|as)$/.test(bare[when - 1] ?? "");
  if (when >= 0 && sure && !lead.slice(when).some((word) => /^(but|so|anyway)$/.test(word))) start = when;
  // "After the storm, what are you doing about the trees?" reads better whole.
  if (sentence.includes(",") && (OPENERS.test(text) || (sentence.endsWith("?") && start < 8))) return [sentence];
  const before = words.slice(0, start).join(" ");
  if (trimStart(`${before} `).trim() === "") return [sentence];
  return [before, words.slice(start).join(" ")];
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
