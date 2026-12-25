// The waiting line: raise a hand, lower it, and see your place.
import { v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { mutation, query, type QueryCtx } from "./_generated/server";
import { fillFloor, moveOn } from "./floor";
import { fail, limitHands } from "./limits";
import { checkBrowser, findRoom, roomByCode, tidy } from "./rooms";
import schema from "./schema";

const MOST_WAITING = 200;
const NO_NAME = "Someone in the room";
const hand = schema.tables.hands.validator.fields;

/** One hand per browser. Raising it again while it's up changes nothing. */
export const raise = mutation({
  args: { code: v.string(), browser: v.string(), name: v.string() },
  returns: v.null(),
  handler: async (ctx, { code, browser, name }) => {
    checkBrowser(browser);
    const room = await findRoom(ctx, code);
    const mine = await findHand(ctx, room._id, browser);
    if (!mine || !isInPlay(mine)) {
      const line = await waiting(ctx, room._id).take(MOST_WAITING);
      if (line.length === MOST_WAITING) fail("line_full");
      await limitHands(ctx, room._id);
    }
    const raised = {
      name: Array.from(tidy(name)).slice(0, 20).join("").trim() || NO_NAME,
      state: "waiting" as const,
      using: null,
      raisedAt: Date.now(),
    };
    if (!mine) {
      await ctx.db.insert("hands", { room: room._id, browser, ...raised });
    } else if (!isInPlay(mine)) {
      await ctx.db.patch("hands", mine._id, raised);
    }
    await fillFloor(ctx, room);
    return null;
  },
});

/** Leaves the line, or gives up the floor before talking. */
export const lower = mutation({
  args: { code: v.string(), browser: v.string() },
  returns: v.null(),
  handler: async (ctx, { code, browser }) => {
    const room = await findRoom(ctx, code);
    const mine = await findHand(ctx, room._id, browser);
    if (!mine || !["waiting", "up", "opening"].includes(mine.state)) return null;
    await ctx.db.delete("hands", mine._id);
    if (mine.state !== "waiting") await moveOn(ctx, room, "missed");
    return null;
  },
});

/** This browser's own hand, the same one after a reload. Place 1 is next. */
export const mine = query({
  args: { code: v.string(), browser: v.string() },
  returns: v.union(
    v.object({
      name: v.string(),
      state: hand.state,
      using: hand.using,
      place: v.union(v.number(), v.null()),
    }),
    v.null(),
  ),
  handler: async (ctx, { code, browser }) => {
    const room = await roomByCode(ctx, code);
    const mine = room && (await findHand(ctx, room._id, browser));
    if (!mine) return null;
    const { name, state, using } = mine;
    if (state !== "waiting") return { name, state, using, place: null };
    const upToMe = await waiting(ctx, room._id, mine.raisedAt).collect();
    return {
      name,
      state,
      using,
      place: upToMe.findIndex((other) => other._id === mine._id) + 1,
    };
  },
});

/** How many are waiting, and the first few names. Null once the room is gone. */
export const list = query({
  args: { code: v.string() },
  returns: v.union(
    v.object({ waiting: v.number(), next: v.array(v.string()) }),
    v.null(),
  ),
  handler: async (ctx, { code }) => {
    const room = await roomByCode(ctx, code);
    if (!room) return null;
    const line = await waiting(ctx, room._id).collect();
    return {
      waiting: line.length,
      next: line.slice(0, 20).map((one) => one.name),
    };
  },
});

export async function findHand(
  ctx: QueryCtx,
  room: Id<"rooms">,
  browser: string,
) {
  return await ctx.db
    .query("hands")
    .withIndex("by_room_and_browser", (q) =>
      q.eq("room", room).eq("browser", browser),
    )
    .unique();
}

/** The line in order, first hand first. */
export function waiting(ctx: QueryCtx, room: Id<"rooms">, upTo = Infinity) {
  return ctx.db.query("hands").withIndex("by_room_and_state", (q) =>
    q.eq("room", room).eq("state", "waiting").lte("raisedAt", upTo),
  );
}

/** Waiting, or in the middle of their turn. */
function isInPlay(hand: Doc<"hands">) {
  return ["waiting", "up", "opening", "talking", "picking"].includes(hand.state);
}
