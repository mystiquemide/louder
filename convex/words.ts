// The words as people talk, typed questions, and picking a different sentence.
import { v } from "convex/values";
import { mutation, query, type QueryCtx } from "./_generated/server";
import { liveIn, myTurn, showQuestion } from "./floor";
import { fail } from "./limits";
import { findQuestion, trimStart } from "./question";
import { findRoom } from "./rooms";
import { word } from "./schema";

const SAVES_A_SECOND = 4;
const LETTERS_A_TURN = 2000;
const LETTERS_TYPED = 280;

const me = { code: v.string(), browser: v.string() };

/**
 * Saves everything heard so far this turn, replacing what was there.
 * `save` can be any number that goes up, like the time. After "too fast",
 * send the newest words again a moment later.
 */
export const save = mutation({
  args: { ...me, words: v.array(word), save: v.number() },
  returns: v.union(
    v.literal("saved"),
    v.literal("too fast"),
    v.literal("too long"),
    v.literal("older"),
  ),
  handler: async (ctx, { words, save, ...me }) => {
    const { live } = await myTurn(ctx, me, "talking");
    if (!(save > live.save)) return "older";
    const letters = words.reduce((sum, one) => sum + one.text.length, 0);
    if (letters > LETTERS_A_TURN || words.length > LETTERS_A_TURN) return "too long";
    const now = Date.now();
    const lastSecond = live.savedAt.filter((at) => now - at < 1000);
    if (lastSecond.length >= SAVES_A_SECOND) return "too fast";
    const question = findQuestion(words.map((one) => one.text).join(" "));
    await ctx.db.patch("live", live._id, {
      words,
      save,
      savedAt: [...lastSecond, now],
      question,
      nudge: live.nudge && !question,
    });
    return "saved";
  },
});

/** Puts a typed question up, exactly as typed. */
export const ask = mutation({
  args: { ...me, question: v.string() },
  returns: v.null(),
  handler: async (ctx, { question, ...me }) => {
    const { hand, live } = await myTurn(ctx, me, "opening");
    if (hand.using !== "typed") fail("wrong_moment");
    if (!question.trim()) fail("empty");
    if (Array.from(question).length > LETTERS_TYPED) fail("too_long");
    await showQuestion(ctx, live, hand, {
      question,
      sentences: [question],
      using: "typed",
    });
    return null;
  },
});

/** Every sentence you said, while your question is up. */
export const mySentences = query({
  args: me,
  returns: v.union(
    v.object({ sentences: v.array(v.string()), question: v.string() }),
    v.null(),
  ),
  handler: async (ctx, { code, browser }) => {
    const { asked } = await questionUp(ctx, code);
    if (asked?.browser !== browser) return null;
    return { sentences: asked.sentences, question: asked.question };
  },
});

/** Swaps the question for another of your own sentences, counted from 0. */
export const choose = mutation({
  args: { ...me, sentence: v.number() },
  returns: v.null(),
  handler: async (ctx, { code, browser, sentence }) => {
    const { live, asked } = await questionUp(ctx, code);
    if (!asked) fail("wrong_moment");
    if (asked.browser !== browser) fail("not_your_question");
    const picked = asked.sentences[sentence];
    if (picked === undefined) fail("no_sentence");
    const question = asked.using === "typed" ? picked : trimStart(picked);
    await ctx.db.patch("questions", asked._id, { question });
    await ctx.db.patch("live", live._id, { question });
    return null;
  },
});

async function questionUp(ctx: QueryCtx, code: string) {
  const live = await liveIn(ctx, (await findRoom(ctx, code))._id);
  const asked = live.asked && (await ctx.db.get("questions", live.asked));
  return { live, asked };
}
