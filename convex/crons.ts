// Every hour, deletes expired rooms with everything in them, and old copies of event pages.
// An event leaves its name, its picture and its end time behind for a week.
import { cronJobs } from "convex/server";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { internalMutation, type MutationCtx } from "./_generated/server";
import { deleteFiles } from "./pictures";

const DAY = 24 * 60 * 60 * 1000;
const WEEK = 7 * DAY;
/** Rows deleted in one go. What's left goes in the next batch, straight after. */
const BATCH = 100;

const crons = cronJobs();
crons.interval("delete old rooms", { hours: 1 }, internal.crons.deleteOld);
export default crons;

export const deleteOld = internalMutation({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    const now = Date.now();
    const pages = await ctx.db
      .query("pages")
      .withIndex("by_read_time", (q) => q.lte("readAt", now - DAY))
      .take(BATCH);
    for (const page of pages) await ctx.db.delete("pages", page._id);

    const ended = await ctx.db
      .query("ended")
      .withIndex("by_end", (q) => q.lte("endedAt", now - WEEK))
      .take(BATCH - pages.length);
    for (const event of ended) {
      await deleteFiles(ctx, event.picture);
      await ctx.db.delete("ended", event._id);
    }

    let left = BATCH - pages.length - ended.length;
    const rooms = await ctx.db
      .query("rooms")
      .withIndex("by_expiry", (q) => q.lte("expiresAt", now))
      .take(BATCH);
    for (const room of rooms) {
      if (left <= 0) break;
      left -= await emptyRoom(ctx, room._id, left);
      if (left <= 0) break;
      if (room.kind === "real") {
        const { code, title, colors, picture, expiresAt } = room;
        await deleteFiles(ctx, room.pictureBefore);
        await ctx.db.insert("ended", { code, title, colors, picture, endedAt: expiresAt });
      }
      // The room goes last, so a half-emptied one is found again.
      await ctx.db.delete("rooms", room._id);
      left--;
    }
    if (left <= 0) await ctx.scheduler.runAfter(0, internal.crons.deleteOld, {});
    return null;
  },
});

/** Deletes up to `most` of the rows in a room, and says how many went. */
async function emptyRoom(ctx: MutationCtx, room: Id<"rooms">, most: number) {
  const { db } = ctx;
  const tables = [
    db.query("live").withIndex("by_room", (q) => q.eq("room", room)),
    db.query("hands").withIndex("by_room_and_browser", (q) => q.eq("room", room)),
    db.query("questions").withIndex("by_room", (q) => q.eq("room", room)),
    db.query("heard").withIndex("by_room", (q) => q.eq("room", room)),
    db.query("taps").withIndex("by_room", (q) => q.eq("room", room)),
  ];
  let gone = 0;
  for (const table of tables) {
    const rows = await table.take(most - gone);
    for (const row of rows) await db.delete(row._id);
    gone += rows.length;
  }
  return gone;
}
