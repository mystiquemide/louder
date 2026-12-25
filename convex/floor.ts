// Who has the floor. One person at a time, and every step on a clock.
import { v, type Infer } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import {
  internalMutation,
  mutation,
  query,
  type MutationCtx,
  type QueryCtx,
} from "./_generated/server";
import { fail } from "./limits";
import { findHand, waiting } from "./line";
import { findQuestion, splitSentences } from "../shared/question";
import { findRoom, findRoomAsHost, FRESH_TURN, roomByCode } from "./rooms";
import schema, { word } from "./schema";

/** In seconds. */
const TO_ANSWER = 20;
const TO_OPEN_MIC = 20;
// The minute starts with their first letter, or after 20 seconds without one.
const TO_START = 20;
const TO_TYPE = 60;
// Each time they type they get at least 30 more. The phone only says so every 5.
const STILL_TYPING = 35;
const MOST_TYPING = 180;
// Their phone says it's here every 5. This long without a word and they've left, or it's offline for good.
const GONE = 30;
const TO_TALK = 30;
const TO_NUDGE = 15;
const LAST_WORDS = 4;
const THANKS = 4;
const TO_PICK = 10;
const QUESTION_STAYS = 180;

const timer = v.union(
  v.literal("too slow"),
  v.literal("nudge"),
  v.literal("time's up"),
  v.literal("close"),
  v.literal("move on"),
  v.literal("move on if someone's waiting"),
);

const me = { code: v.string(), browser: v.string() };
const host = { code: v.string(), hostKey: v.string() };
const live = schema.tables.live.validator.fields;

/** What every screen shows, or null once the room is gone. A cleared stage sends nothing about the turn. */
export const stage = query({
  args: { code: v.string() },
  returns: v.union(
    v.object({
      stage: v.union(live.stage, v.literal("cleared")),
      name: live.name,
      words: v.array(word),
      question: live.question,
      shared: v.number(),
      nudge: v.boolean(),
      endsAt: live.endsAt,
      typing: v.union(v.literal("nothing yet"), v.literal("something"), v.null()),
      step: v.number(),
    }),
    v.null(),
  ),
  handler: async (ctx, { code }) => {
    const room = await roomByCode(ctx, code);
    if (!room) return null;
    const now = await liveIn(ctx, room._id);
    const { step } = now;
    if (now.cleared) {
      const nothing = { name: null, words: [], question: null, shared: 0, nudge: false, typing: null };
      return { stage: "cleared" as const, ...nothing, endsAt: null, step };
    }
    const { stage, name, nudge, endsAt } = now;
    // While they pick a sentence the words are still kept, for their phone only.
    const words = stage === "talking" ? now.words : [];
    const question = stage === "question" ? now.question : null;
    const asked = now.asked && (await ctx.db.get("questions", now.asked));
    const shared = asked?.shared ?? 0;
    const box = now.typing?.begun ? ("something" as const) : ("nothing yet" as const);
    const typing = now.typing ? box : null;
    return { stage, name, words, question, shared, nudge, endsAt, typing, step };
  },
});

/**
 * Tapping Talk. The clock waits for `listening`. Once a turn they can start over,
 * after typing first, or when the mic heard nothing.
 */
export const talk = mutation({
  args: me,
  returns: v.null(),
  handler: async (ctx, args) => {
    const { hand, live } = await myTurn(ctx, args, "up", "opening", "talking");
    const again = hand.state !== "up";
    const typed = hand.using === "typed";
    if (hand.state === "talking" && (typed || live.endsAt! <= Date.now())) fail("wrong_moment");
    if (typed && live.again) fail("no_more_passes");
    // Trying the mic again on the time they have left.
    if (again && !typed && (hand.state === "opening" || live.again || live.words.length > 0)) return null;
    await ctx.db.patch("hands", hand._id, { state: "opening", using: "spoken" });
    const fresh = { stage: "waiting" as const, typing: null, nudge: false, again };
    await next(ctx, live, fresh, TO_OPEN_MIC, "too slow");
    return null;
  },
});

/** Tapping Type, or falling back to it when the mic won't work. What they'd said so far is in their box. `begun` is true if words from last time are still in the box. */
export const type = mutation({
  args: { ...me, begun: v.boolean() },
  returns: v.null(),
  handler: async (ctx, { begun, ...args }) => {
    const { hand, live } = await myTurn(ctx, args, "up", "opening", "talking");
    if (hand.using === "typed") return null;
    if (hand.state === "talking" && live.endsAt! <= Date.now()) fail("wrong_moment");
    await ctx.db.patch("hands", hand._id, { state: "opening", using: "typed" });
    const typing = { since: Date.now() + TO_START * 1000, begun };
    const change = { stage: "waiting" as const, typing, words: [], question: null, nudge: false };
    const step = await next(ctx, live, change, TO_START + TO_TYPE);
    await hear(ctx, live.room);
    await runLater(ctx, live.room, step, GONE, "too slow");
    return null;
  },
});

/** Their phone is still on the typing screen, whether or not they've typed anything. */
export const stillHere = mutation({
  args: me,
  returns: v.null(),
  handler: async (ctx, args) => {
    const { hand, live } = await myTurn(ctx, args, "opening");
    if (hand.using === "typed") await hear(ctx, live.room);
    return null;
  },
});

/** They're still typing, so the turn waits for them, up to 3 minutes in all. What they typed never comes along. */
export const stillTyping = mutation({
  args: { ...me, begun: v.boolean() },
  returns: v.null(),
  handler: async (ctx, { begun, ...args }) => {
    const { live } = await myTurn(ctx, args, "opening");
    if (!live.typing) fail("wrong_moment");
    const now = Date.now();
    const first = now < live.typing.since;
    const since = first ? now : live.typing.since;
    const more = first ? now + TO_TYPE * 1000 : Math.max(live.endsAt!, now + STILL_TYPING * 1000);
    const endsAt = Math.min(more, since + MOST_TYPING * 1000);
    await ctx.db.patch("live", live._id, { typing: { since, begun }, endsAt });
    return null;
  },
});

/** The phone is really hearing them now, so the 30 seconds start. */
export const listening = mutation({
  args: me,
  returns: v.null(),
  handler: async (ctx, args) => {
    const { hand, live } = await myTurn(ctx, args, "opening", "talking");
    if (hand.using !== "spoken") fail("wrong_moment");
    if (hand.state === "talking") return null;
    await ctx.db.patch("hands", hand._id, { state: "talking" });
    const step = await next(ctx, live, { stage: "talking" }, TO_TALK, "time's up");
    await runLater(ctx, live.room, step, TO_NUDGE, "nudge");
    return null;
  },
});

/** Done talking early. The last words still get up to 4 seconds. */
export const finish = mutation({
  args: me,
  returns: v.null(),
  handler: async (ctx, args) => {
    const { live } = await myTurn(ctx, args, "talking");
    if (live.endsAt! > Date.now()) await stopTalking(ctx, live);
    return null;
  },
});

/**
 * The phone has saved the last words, so the turn closes now. If it never says
 * so, the 4 seconds still run out by themselves.
 */
export const lastWordsSaved = mutation({
  args: me,
  returns: v.null(),
  handler: async (ctx, args) => {
    const { room, live } = await myTurn(ctx, args, "talking");
    if (live.endsAt! > Date.now()) fail("wrong_moment");
    await close(ctx, room, live);
    return null;
  },
});

/** No question was found and they don't want to pick a sentence. */
export const skip = mutation({
  args: me,
  returns: v.null(),
  handler: async (ctx, args) => {
    const { room } = await myTurn(ctx, args, "picking");
    await moveOn(ctx, room, "skipped");
    return null;
  },
});

/** Host: on to the next person. `step` is the one on their screen, so a double tap skips nobody. False means the room had already moved. */
export const goNext = mutation({
  args: { ...host, step: v.number() },
  returns: v.boolean(),
  handler: async (ctx, { code, hostKey, step }) => {
    const room = await findRoomAsHost(ctx, code, hostKey);
    const live = await liveIn(ctx, room._id);
    if (live.step !== step) return false;
    await moveOn(ctx, room, "skipped");
    return true;
  },
});

/** Host: hide what's on the stage, or put it back. The turn goes on underneath. */
export const clear = mutation({
  args: { ...host, cleared: v.boolean() },
  returns: v.null(),
  handler: async (ctx, { code, hostKey, cleared }) => {
    const room = await findRoomAsHost(ctx, code, hostKey);
    const live = await liveIn(ctx, room._id);
    if (live.stage !== "empty") await ctx.db.patch("live", live._id, { cleared });
    return null;
  },
});

/** Every timed step lands here, and does nothing if its turn is over. */
export const onTime = internalMutation({
  args: { room: v.id("rooms"), step: v.number(), then: timer },
  returns: v.null(),
  handler: async (ctx, args) => {
    const room = await ctx.db.get("rooms", args.room);
    // An expired room may be half deleted already.
    if (!room || room.expiresAt <= Date.now()) return null;
    const live = await liveIn(ctx, room._id);
    if (live.step !== args.step) return null;
    switch (args.then) {
      case "too slow":
        if (live.typing) {
          // Still time left and still here, so look again when either could run out.
          const heard = await heardFrom(ctx, room._id);
          const until = Math.min(live.endsAt!, (heard?.at ?? 0) + GONE * 1000);
          if (until > Date.now()) {
            await runLater(ctx, room._id, live.step, (until - Date.now()) / 1000, "too slow");
            break;
          }
        }
        await moveOn(ctx, room, "missed");
        break;
      case "nudge":
        if (!live.question) await ctx.db.patch("live", live._id, { nudge: true });
        break;
      case "time's up":
        await stopTalking(ctx, live);
        break;
      case "close":
        await close(ctx, room, live);
        break;
      case "move on":
        await moveOn(ctx, room, "missed");
        break;
      case "move on if someone's waiting":
        if (await waiting(ctx, room._id).first()) await moveOn(ctx, room, "missed");
        break;
    }
    return null;
  },
});

/** Gives the floor to the first hand waiting, if it's free. */
export async function fillFloor(ctx: MutationCtx, room: Doc<"rooms">) {
  if (room.floor) {
    const live = await liveIn(ctx, room._id);
    if (live.stage !== "question") return;
    // A sample room can go again at once. A real one waits its 3 minutes.
    if (room.kind === "real" && Date.now() < live.endsAt!) return;
  }
  await moveOn(ctx, room, "missed");
}

/** Ends this turn, whatever it was doing, and starts the next one. */
export async function moveOn(
  ctx: MutationCtx,
  room: Doc<"rooms">,
  unfinished: "missed" | "skipped",
) {
  const last = room.floor && (await ctx.db.get("hands", room.floor));
  if (last && ["up", "opening", "talking"].includes(last.state)) {
    await ctx.db.patch("hands", last._id, { state: unfinished });
  }
  if (last?.state === "picking") {
    await ctx.db.patch("hands", last._id, { state: "done" });
  }
  const live = await liveIn(ctx, room._id);
  const hand = await waiting(ctx, room._id).first();
  await ctx.db.patch("rooms", room._id, { floor: hand?._id ?? null });
  if (!hand) {
    await next(ctx, live, { ...FRESH_TURN, stage: "empty", name: null });
    return;
  }
  await ctx.db.patch("hands", hand._id, { state: "up" });
  const shown = { ...FRESH_TURN, stage: "waiting" as const, name: hand.name };
  await next(ctx, live, shown, TO_ANSWER, "too slow");
}

/** This browser's turn, or a stop if it isn't theirs or not the moment. */
export async function myTurn(
  ctx: QueryCtx,
  { code, browser }: { code: string; browser: string },
  ...states: Doc<"hands">["state"][]
) {
  const room = await findRoom(ctx, code);
  const hand = await findHand(ctx, room._id, browser);
  if (!hand || room.floor !== hand._id) fail("not_your_turn");
  if (!states.includes(hand.state)) fail("wrong_moment");
  return { room, hand, live: await liveIn(ctx, room._id) };
}

export async function liveIn(ctx: QueryCtx, room: Id<"rooms">) {
  const live = await ctx.db
    .query("live")
    .withIndex("by_room", (q) => q.eq("room", room))
    .unique();
  return live ?? fail("no_room");
}

const heardFrom = (ctx: QueryCtx, room: Id<"rooms">) =>
  ctx.db
    .query("heard")
    .withIndex("by_room", (q) => q.eq("room", room))
    .unique();

async function hear(ctx: MutationCtx, room: Id<"rooms">) {
  const at = Date.now();
  const heard = await heardFrom(ctx, room);
  if (heard) await ctx.db.patch("heard", heard._id, { at });
  else await ctx.db.insert("heard", { room, at });
}

async function stopTalking(ctx: MutationCtx, live: Doc<"live">) {
  const step = await next(ctx, live, { nudge: false });
  await ctx.db.patch("live", live._id, { endsAt: Date.now() });
  await runLater(ctx, live.room, step, LAST_WORDS, "close");
}

/** Everything said this turn, sentence by sentence. */
export function sentencesIn(live: Doc<"live">) {
  return splitSentences(live.words.map((one) => one.text).join(" "));
}

/**
 * The speech is over. Keep the question, or thank them and move on. If they
 * said something with no question in it, they get time to pick a sentence.
 */
async function close(ctx: MutationCtx, room: Doc<"rooms">, live: Doc<"live">) {
  const hand = room.floor && (await ctx.db.get("hands", room.floor));
  if (!hand) return;
  const sentences = sentencesIn(live);
  if (!live.question) {
    const spoke = sentences.length > 0;
    await ctx.db.patch("hands", hand._id, { state: spoke ? "picking" : "done" });
    await next(ctx, live, { stage: "thanks" }, spoke ? TO_PICK : THANKS, "move on");
    return;
  }
  await showQuestion(ctx, live, hand, {
    question: live.question,
    sentences,
    using: hand.using ?? "spoken",
  });
}

/** A long typed question goes up whole for a moment, then ends the way a speech does. */
export async function showTyped(ctx: MutationCtx, live: Doc<"live">, hand: Doc<"hands">, said: string) {
  await ctx.db.patch("hands", hand._id, { state: "talking" });
  const words = said.trim().split(/\s+/).map((text) => ({ text, size: 0 as const }));
  const shown = { stage: "talking" as const, words, question: findQuestion(said), typing: null };
  await next(ctx, live, shown, LAST_WORDS, "close");
}

/** Leaves only the question on the stage. */
export async function showQuestion(
  ctx: MutationCtx,
  live: Doc<"live">,
  hand: Doc<"hands">,
  asked: Pick<Doc<"questions">, "question" | "sentences" | "using">,
) {
  const { room, browser, name } = hand;
  const { question } = asked;
  const id = await ctx.db.insert("questions", { room, browser, name, ...asked, shared: 0 });
  await ctx.db.patch("hands", hand._id, { state: "done" });
  await next(
    ctx,
    live,
    { stage: "question", question, asked: id, words: [], typing: null },
    QUESTION_STAYS,
    "move on if someone's waiting",
  );
}

/** Moves the room to its next step, which makes every older timer too late. */
async function next(
  ctx: MutationCtx,
  live: Doc<"live">,
  change: Partial<Doc<"live">>,
  seconds?: number,
  then?: Infer<typeof timer>,
) {
  const step = live.step + 1;
  const endsAt = seconds ? Date.now() + seconds * 1000 : null;
  await ctx.db.patch("live", live._id, { ...change, step, endsAt });
  if (seconds && then) await runLater(ctx, live.room, step, seconds, then);
  return step;
}

async function runLater(
  ctx: MutationCtx,
  room: Id<"rooms">,
  step: number,
  seconds: number,
  then: Infer<typeof timer>,
) {
  await ctx.scheduler.runAfter(seconds * 1000, internal.floor.onTime, {
    room,
    step,
    then,
  });
}
