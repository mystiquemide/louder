// The words as people talk, typed questions, picking a sentence, and Same question.
import { v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { mutation, query, type MutationCtx, type QueryCtx } from "./_generated/server";
import { liveIn, moveOn, myTurn, sentencesIn, showQuestion, showTyped } from "./floor";
import { fail } from "./limits";
import { findHand } from "./line";
import { findQuestion, splitSentences, trimStart } from "../shared/question";
import { askedIn, checkBrowser, clean, findRoom, keyFits, roomByCode } from "./rooms";
import { word } from "./schema";

const SAVES_A_SECOND = 4;
const LETTERS_A_TURN = 2000;
const LETTERS_TYPED = 1000;
const MOST_SHARED = 500;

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
    const question = findQuestion(words.map((one) => one.text).join(" "), false);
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

/** Puts a typed question up. One sentence goes up exactly as typed. More of them work like a speech. */
export const ask = mutation({
  args: { ...me, question: v.string() },
  returns: v.null(),
  handler: async (ctx, { question: typed, ...me }) => {
    const question = clean(typed);
    const { hand, live } = await myTurn(ctx, me, "opening");
    if (hand.using !== "typed") fail("wrong_moment");
    checkTyped(question);
    if (splitSentences(question).length > 1) {
      await showTyped(ctx, live, hand, question);
      return null;
    }
    await showQuestion(ctx, live, hand, {
      question,
      sentences: [question],
      using: "typed",
    });
    return null;
  },
});

function checkTyped(question: string) {
  if (!question.trim()) fail("empty");
  if (Array.from(question).length > LETTERS_TYPED) fail("too_long");
}

/** Your own question that's up, in better words. Until this lands the room keeps the old ones. */
export const edit = mutation({
  args: { ...me, question: v.string() },
  returns: v.null(),
  handler: async (ctx, { code, browser, question: typed }) => {
    const question = clean(typed);
    checkTyped(question);
    const { live, asked } = await myQuestionUp(ctx, await findRoom(ctx, code), browser);
    const split = splitSentences(question);
    if (split.length === 1) await swap(ctx, live, asked, question, [question]);
    else await swap(ctx, live, asked, findQuestion(question) ?? trimStart(split.at(-1)!), split);
    return null;
  },
});

/** Takes your own question off the screen, and the next person is up. */
export const takeDown = mutation({
  args: me,
  returns: v.null(),
  handler: async (ctx, { code, browser }) => {
    const room = await findRoom(ctx, code);
    const { asked } = await myQuestionUp(ctx, room, browser);
    await ctx.db.patch("questions", asked._id, { takenDown: true });
    await moveOn(ctx, room, "missed");
    return null;
  },
});

/** Host: every question that went up, in order and in its last words, for the host's own browser. No names. */
export const allAsked = query({
  args: { code: v.string(), hostKey: v.string() },
  returns: v.union(v.array(v.string()), v.null()),
  handler: async (ctx, { code, hostKey }) => {
    const room = await roomByCode(ctx, code);
    if (!room || !(await keyFits(room, hostKey))) return null;
    return await askedIn(ctx, room._id);
  },
});

/**
 * Every sentence you said: right after sending what you typed, while you pick
 * one, and while your question is up. The question is null until it's up.
 */
export const mySentences = query({
  args: me,
  returns: v.union(
    v.object({ sentences: v.array(v.string()), question: v.union(v.string(), v.null()) }),
    v.null(),
  ),
  handler: async (ctx, { code, browser }) => {
    const room = await roomByCode(ctx, code);
    if (!room) return null;
    const { live, asked, picking, sent } = await questionUp(ctx, room);
    const choosing = picking ?? sent;
    if (choosing?.browser === browser) return { sentences: sentencesIn(live), question: null };
    if (asked?.browser !== browser) return null;
    return { sentences: asked.sentences, question: asked.question };
  },
});

/** Puts up one of your own sentences, counted from 0, or swaps the question for it. */
export const choose = mutation({
  args: { ...me, sentence: v.number() },
  returns: v.null(),
  handler: async (ctx, { code, browser, sentence }) => {
    const { live, asked, picking } = await questionUp(ctx, await findRoom(ctx, code));
    const speaker = picking ?? asked;
    if (!speaker) fail("wrong_moment");
    if (speaker.browser !== browser) fail("not_your_question");
    const sentences = asked?.sentences ?? sentencesIn(live);
    const picked = sentences[sentence];
    if (picked === undefined) fail("no_sentence");
    // A single typed sentence is up exactly as typed.
    const question = asked && sentences.length === 1 ? asked.question : trimStart(picked);
    if (picking) {
      const using = picking.using ?? "spoken";
      await showQuestion(ctx, live, picking, { question, sentences, using });
      return null;
    }
    if (!asked) fail("wrong_moment");
    await swap(ctx, live, asked, question, sentences);
    return null;
  },
});

/** Other words for the question that's up. Its count starts over, because people tapped for the old ones. */
async function swap(
  ctx: MutationCtx,
  live: Doc<"live">,
  asked: Doc<"questions">,
  question: string,
  sentences: string[],
) {
  await ctx.db.patch("questions", asked._id, { sentences });
  if (question === asked.question) return;
  for (const tap of await tapsOn(ctx, asked._id).collect()) {
    await ctx.db.delete("taps", tap._id);
  }
  await ctx.db.patch("questions", asked._id, { question, shared: 0 });
  await ctx.db.patch("live", live._id, { question });
}

/**
 * Counts this browser as having the same question, once. `step` is the one on
 * their screen, so a late tap never counts for the next person's question.
 */
export const same = mutation({
  args: { ...me, step: v.number(), leaveLine: v.boolean() },
  returns: v.null(),
  handler: async (ctx, { code, browser, step, leaveLine }) => {
    checkBrowser(browser);
    const { live, asked } = await questionUp(ctx, await findRoom(ctx, code));
    if (!asked || live.cleared || live.step !== step) fail("wrong_moment");
    if (asked.browser === browser) fail("your_own_question");
    // Taps past 500 are let go quietly, and nothing's kept for them.
    const full = asked.shared >= MOST_SHARED;
    if (!full && !(await tapsOn(ctx, asked._id, browser).first())) {
      await ctx.db.insert("taps", { room: live.room, question: asked._id, browser });
      await ctx.db.patch("questions", asked._id, { shared: asked.shared + 1 });
    }
    const hand = leaveLine && (await findHand(ctx, live.room, browser));
    if (hand && hand.state === "waiting") await ctx.db.delete("hands", hand._id);
    return null;
  },
});

/** Whether this browser already tapped for the question that's up. Null once the room is gone. */
export const tappedSame = query({
  args: me,
  returns: v.union(v.boolean(), v.null()),
  handler: async (ctx, { code, browser }) => {
    const room = await roomByCode(ctx, code);
    if (!room) return null;
    const { asked } = await questionUp(ctx, room);
    return asked !== null && (await tapsOn(ctx, asked._id, browser).first()) !== null;
  },
});

function tapsOn(ctx: QueryCtx, question: Id<"questions">, browser?: string) {
  return ctx.db.query("taps").withIndex("by_question_and_browser", (q) => {
    const all = q.eq("question", question);
    return browser === undefined ? all : all.eq("browser", browser);
  });
}

async function questionUp(ctx: QueryCtx, room: Doc<"rooms">) {
  const live = await liveIn(ctx, room._id);
  const asked = live.asked && (await ctx.db.get("questions", live.asked));
  const hand = room.floor && (await ctx.db.get("hands", room.floor));
  const picking = hand?.state === "picking" ? hand : null;
  const sent = hand?.state === "talking" && hand.using === "typed" ? hand : null;
  return { live, asked, picking, sent };
}

async function myQuestionUp(ctx: QueryCtx, room: Doc<"rooms">, browser: string) {
  const { live, asked } = await questionUp(ctx, room);
  if (!asked || live.cleared) fail("wrong_moment");
  if (asked.browser !== browser) fail("not_your_question");
  return { live, asked };
}
