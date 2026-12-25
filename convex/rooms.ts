// Makes a sample room or a real one, and opens a room by its code.
import { v } from "convex/values";
import { isOwn, isSet } from "../shared/colorSets";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import {
  mutation,
  query,
  type MutationCtx,
  type QueryCtx,
} from "./_generated/server";
import { fail, limitEvents, limitSampleRooms } from "./limits";
import { showPicture } from "./pictures";
import { frame } from "./schema";

const HOUR = 60 * 60 * 1000;
// Consonants can't spell much. L looks like a 1, and B looks like an 8.
const LETTERS = "CDFGHJKMNPQRSTVWXYZ";

/** What the live row goes back to before each turn. */
export const FRESH_TURN = {
  cleared: false,
  words: [],
  save: -1,
  savedAt: [],
  question: null,
  asked: null,
  nudge: false,
  typing: null,
  again: false,
  passes: 0,
};

export const createSample = mutation({
  args: { browser: v.string() },
  returns: v.object({ code: v.string() }),
  handler: async (ctx, { browser }) => {
    checkBrowser(browser);
    await limitSampleRooms(ctx, browser);
    const code = await addRoom(ctx, {
      title: "Sample town hall",
      kind: "sample",
      names: [],
      expiresAt: Date.now() + HOUR,
    });
    return { code };
  },
});

/** The only time the host key is ever sent out. */
export const createEvent = mutation({
  args: { browser: v.string(), title: v.string() },
  returns: v.object({ code: v.string(), hostKey: v.string() }),
  handler: async (ctx, { browser, title }) => {
    checkBrowser(browser);
    const cleanTitle = goodTitle(title);
    await limitEvents(ctx, browser);
    const hostKey = randomKey();
    const code = await addRoom(ctx, {
      title: cleanTitle,
      kind: "real",
      hostKeyHash: await scramble(hostKey),
      names: [],
      expiresAt: Date.now() + 24 * HOUR,
    });
    return { code, hostKey };
  },
});

/** Host: a better name for the event. */
export const rename = mutation({
  args: { code: v.string(), hostKey: v.string(), title: v.string() },
  returns: v.null(),
  handler: async (ctx, { code, hostKey, title }) => {
    const room = await findRoomAsHost(ctx, code, hostKey);
    await ctx.db.patch("rooms", room._id, { title: goodTitle(title) });
    return null;
  },
});

/** Host: turns the big screen's lights down, or back up. */
export const setLights = mutation({
  args: { code: v.string(), hostKey: v.string(), dark: v.boolean() },
  returns: v.null(),
  handler: async (ctx, { code, hostKey, dark }) => {
    const room = await findRoomAsHost(ctx, code, hostKey);
    await ctx.db.patch("rooms", room._id, { dark });
    return null;
  },
});

/** Host: the colors for the big screen and everyone's phone. The name of a set, or one color they picked. */
export const setColors = mutation({
  args: { code: v.string(), hostKey: v.string(), colors: v.string() },
  returns: v.null(),
  handler: async (ctx, { code, hostKey, colors }) => {
    const room = await findRoomAsHost(ctx, code, hostKey);
    if (!isSet(colors) && !isOwn(colors)) fail("bad_colors");
    await ctx.db.patch("rooms", room._id, { colors });
    return null;
  },
});

/** Host: ends the event now, and gives back every question for the host to keep. */
export const end = mutation({
  args: { code: v.string(), hostKey: v.string() },
  returns: v.array(v.string()),
  handler: async (ctx, { code, hostKey }) => {
    const room = await findRoomAsHost(ctx, code, hostKey);
    const questions = await askedIn(ctx, room._id);
    // From here it's like any event whose day is up. The clean-up comes now instead of within the hour.
    await ctx.db.patch("rooms", room._id, { expiresAt: Date.now() });
    await ctx.scheduler.runAfter(0, internal.crons.deleteOld, {});
    return questions;
  },
});

/** The questions that went up, without the ones their askers took down. */
export async function askedIn(ctx: QueryCtx, room: Id<"rooms">) {
  const all = await ctx.db
    .query("questions")
    .withIndex("by_room", (q) => q.eq("room", room))
    .take(1000);
  return all.filter((one) => !one.takenDown).map((one) => one.question);
}

/** A room by its code. An event that's over still opens for a week, with only its name, colors and picture. */
export const open = query({
  args: { code: v.string() },
  returns: v.union(
    v.object({
      code: v.string(),
      title: v.string(),
      kind: v.union(v.literal("sample"), v.literal("real")),
      names: v.array(v.string()),
      dark: v.boolean(),
      colors: v.string(),
      picture: v.union(v.object({ big: v.string(), small: v.string(), frame }), v.null()),
      expiresAt: v.number(),
      over: v.boolean(),
    }),
    v.null(),
  ),
  handler: async (ctx, args) => {
    const room = await roomByCode(ctx, args.code);
    if (!room) return await endedEvent(ctx, args.code);
    const { code, title, kind, names, dark = false, colors = "louder", expiresAt } = room;
    const picture = await showPicture(ctx, room.picture);
    return { code, title, kind, names, dark, colors, picture, expiresAt, over: false };
  },
});

async function endedEvent(ctx: QueryCtx, typed: string) {
  const code = goodCode(typed);
  // It waits in rooms until the hourly clean-up comes by.
  const room = await ctx.db
    .query("rooms")
    .withIndex("by_code", (q) => q.eq("code", code))
    .first();
  const event = room
    ? room.kind === "real" && { ...room, endedAt: room.expiresAt }
    : await ctx.db
        .query("ended")
        .withIndex("by_code", (q) => q.eq("code", code))
        .first();
  if (!event) return null;
  return {
    code,
    title: event.title,
    kind: "real" as const,
    names: [],
    dark: false,
    colors: event.colors ?? "louder",
    picture: await showPicture(ctx, event.picture),
    expiresAt: event.endedAt,
    over: true,
  };
}

export const isHost = query({
  args: { code: v.string(), hostKey: v.string() },
  returns: v.boolean(),
  handler: async (ctx, { code, hostKey }) => {
    const room = await roomByCode(ctx, code);
    return room !== null && (await keyFits(room, hostKey));
  },
});

/** The room, or a stop if it's gone or never was. */
export async function findRoom(ctx: QueryCtx, code: string) {
  return (await roomByCode(ctx, code)) ?? fail("no_room");
}

export async function findRoomAsHost(
  ctx: QueryCtx,
  code: string,
  hostKey: string,
) {
  const room = await findRoom(ctx, code);
  if (!(await keyFits(room, hostKey))) fail("not_host");
  return room;
}

export function checkBrowser(browser: string) {
  if (!/^[\w-]{16,64}$/.test(browser)) fail("bad_browser");
}

function goodTitle(typed: string) {
  const title = tidy(typed);
  return title && title.length <= 80 ? title : fail("bad_title");
}

/** Hidden characters that turn the words after them around, or that nobody can see. */
// eslint-disable-next-line no-control-regex
const HIDDEN = /[\u0000-\u0008\u000e-\u001f\u007f\u061c\u200b\u200e\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g;
export const clean = (text: string) => text.replace(HIDDEN, "");

/** One line, no doubled spaces, nothing hidden. */
export function tidy(text: string) {
  return clean(text).replace(/\s+/g, " ").trim();
}

/** No code has an 8 in it, so it's a B from before we stopped using them. */
const goodCode = (typed: string) => typed.trim().toUpperCase().replaceAll("8", "B");

/** The room, or null if it's gone, so a screen left open has something to show. */
export async function roomByCode(ctx: QueryCtx, code: string) {
  const room = await ctx.db
    .query("rooms")
    .withIndex("by_code", (q) => q.eq("code", goodCode(code)))
    .first();
  return room && room.expiresAt > Date.now() ? room : null;
}

async function addRoom(
  ctx: MutationCtx,
  room: Pick<
    Doc<"rooms">,
    "title" | "kind" | "hostKeyHash" | "names" | "expiresAt"
  >,
) {
  const code = await freeCode(ctx);
  const id = await ctx.db.insert("rooms", { ...room, code, floor: null });
  await ctx.db.insert("live", {
    room: id,
    stage: "empty",
    ...FRESH_TURN,
    name: null,
    endsAt: null,
    step: 0,
  });
  return code;
}

async function freeCode(ctx: MutationCtx) {
  for (;;) {
    const code = Array.from(
      { length: 4 },
      () => LETTERS[Math.floor(Math.random() * LETTERS.length)],
    ).join("");
    const room = await ctx.db
      .query("rooms")
      .withIndex("by_code", (q) => q.eq("code", code))
      .first();
    const ended = await ctx.db
      .query("ended")
      .withIndex("by_code", (q) => q.eq("code", code))
      .first();
    if (!room && !ended) return code;
  }
}

function randomKey() {
  return toHex(crypto.getRandomValues(new Uint8Array(32)));
}

async function scramble(key: string) {
  const bytes = new TextEncoder().encode(key);
  return toHex(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)));
}

function toHex(bytes: Uint8Array) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function keyFits(room: Doc<"rooms">, hostKey: string) {
  return (
    room.hostKeyHash !== undefined &&
    room.hostKeyHash === (await scramble(hostKey))
  );
}
