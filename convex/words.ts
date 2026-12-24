// The words as people talk, typed questions, picking a sentence, and Same question.
import { v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { mutation, query, type QueryCtx } from "./_generated/server";
import { liveIn, myTurn, showQuestion } from "./floor";
import { fail } from "./limits";
import { findHand } from "./line";
import { findQuestion, trimStart } from "./question";
import { checkBrowser, findRoom } from "./rooms";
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

/** Swaps the question for another of your own sentences, counted from 0. The count starts over, because people tapped for the old one. */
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
    if (question === asked.question) return null;
    for (const tap of await tapsOn(ctx, asked._id).collect()) {
      await ctx.db.delete("taps", tap._id);
    }
    await ctx.db.patch("questions", asked._id, { question, shared: 0 });
    await ctx.db.patch("live", live._id, { question });
    return null;
  },
});

/**
 * Counts this browser as having the same question, once. `step` is the one on
 * their screen, so a late tap never counts for the next person's question.
 */
export const same = mutation({
  args: { ...me, step: v.number(), leaveLine: v.boolean() },
  returns: v.null(),
  handler: async (ctx, { code, browser, step, leaveLine }) => {
    checkBrowser(browser);
    const { live, asked } = await questionUp(ctx, code);
    if (!asked || live.cleared || live.step !== step) fail("wrong_moment");
    if (asked.browser === browser) fail("your_own_question");
    if (!(await tapsOn(ctx, asked._id, browser).first())) {
      await ctx.db.insert("taps", { room: live.room, question: asked._id, browser });
      await ctx.db.patch("questions", asked._id, { shared: asked.shared + 1 });
    }
    const hand = leaveLine && (await findHand(ctx, live.room, browser));
    if (hand && hand.state === "waiting") await ctx.db.delete("hands", hand._id);
    return null;
  },
});

/** Whether this browser already tapped for the question that's up. */
export const tappedSame = query({
  args: me,
  returns: v.boolean(),
  handler: async (ctx, { code, browser }) => {
    const { asked } = await questionUp(ctx, code);
    return asked !== null && (await tapsOn(ctx, asked._id, browser).first()) !== null;
  },
});

function tapsOn(ctx: QueryCtx, question: Id<"questions">, browser?: string) {
  return ctx.db.query("taps").withIndex("by_question_and_browser", (q) => {
    const all = q.eq("question", question);
    return browser === undefined ? all : all.eq("browser", browser);
  });
}

async function questionUp(ctx: QueryCtx, code: string) {
  const live = await liveIn(ctx, (await findRoom(ctx, code))._id);
  const asked = live.asked && (await ctx.db.get("questions", live.asked));
  return { live, asked };
}
