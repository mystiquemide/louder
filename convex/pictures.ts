// The event's own picture. It's saved whole in two sizes, with where it sits kept beside it.
import { v } from "convex/values";
import type { Doc } from "./_generated/dataModel";
import { mutation, type MutationCtx, type QueryCtx } from "./_generated/server";
import { fail, limitPictures } from "./limits";
import { checkBrowser, findRoomAsHost } from "./rooms";
import { frame } from "./schema";

const host = { code: v.string(), hostKey: v.string() };
/** The browser aims under these. */
const MOST_BYTES = { big: 400_000, small: 120_000 };
const JPEG = [0xff, 0xd8, 0xff];

/** Host: saves a picture in both sizes and puts it on the event. Gives its id, for taking that one out again. */
export const add = mutation({
  args: { ...host, browser: v.string(), big: v.bytes(), small: v.bytes(), frame },
  returns: v.id("_storage"),
  handler: async (ctx, { code, hostKey, browser, big, small, frame }) => {
    const room = await findRoomAsHost(ctx, code, hostKey);
    checkBrowser(browser);
    checkFrame(frame);
    if (!isJpeg(big, MOST_BYTES.big) || !isJpeg(small, MOST_BYTES.small)) fail("bad_picture");
    await limitPictures(ctx, browser);
    await deleteFiles(ctx, room.pictureBefore);
    const save = (bytes: ArrayBuffer) =>
      ctx.storage.store(new Blob([bytes], { type: "image/jpeg" }));
    const picture = { big: await save(big), small: await save(small), ...frame };
    await ctx.db.patch("rooms", room._id, { picture, pictureBefore: room.picture });
    return picture.big;
  },
});

/** Host: moves the picture that's there. No file changes, so it isn't counted. */
export const move = mutation({
  args: { ...host, frame },
  returns: v.null(),
  handler: async (ctx, { code, hostKey, frame }) => {
    const room = await findRoomAsHost(ctx, code, hostKey);
    checkFrame(frame);
    if (room.picture) {
      await ctx.db.patch("rooms", room._id, { picture: { ...room.picture, ...frame } });
    }
    return null;
  },
});

/** Host: takes the picture out. With an id, only that one goes, and the one before it comes back. */
export const remove = mutation({
  args: { ...host, only: v.optional(v.id("_storage")) },
  returns: v.null(),
  handler: async (ctx, { code, hostKey, only }) => {
    const { _id, picture, pictureBefore } = await findRoomAsHost(ctx, code, hostKey);
    if (only && pictureBefore?.big === only) {
      await deleteFiles(ctx, pictureBefore);
      await ctx.db.patch("rooms", _id, { pictureBefore: undefined });
    }
    if (!picture || (only && picture.big !== only)) return null;
    await deleteFiles(ctx, picture);
    if (!only) await deleteFiles(ctx, pictureBefore);
    await ctx.db.patch("rooms", _id, {
      picture: only && pictureBefore,
      pictureBefore: undefined,
    });
    return null;
  },
});

/** The picture as the screens get it: two addresses and where it sits. */
export async function showPicture(ctx: QueryCtx, picture: Doc<"rooms">["picture"]) {
  if (!picture) return null;
  const { x, y, closer } = picture;
  const [big, small] = await Promise.all([
    ctx.storage.getUrl(picture.big),
    ctx.storage.getUrl(picture.small),
  ]);
  return big && small ? { big, small, frame: { x, y, closer } } : null;
}

export async function deleteFiles(ctx: MutationCtx, picture: Doc<"rooms">["picture"]) {
  if (!picture) return;
  await ctx.storage.delete(picture.big);
  await ctx.storage.delete(picture.small);
}

function isJpeg(bytes: ArrayBuffer, most: number) {
  const start = new Uint8Array(bytes.slice(0, JPEG.length));
  return bytes.byteLength <= most && JPEG.every((byte, i) => start[i] === byte);
}

function checkFrame({ x, y, closer }: { x: number; y: number; closer: number }) {
  const within = (n: number, least: number, most: number) => n >= least && n <= most;
  if (!within(x, 0, 100) || !within(y, 0, 100) || !within(closer, 0, 3)) fail("bad_picture");
}
