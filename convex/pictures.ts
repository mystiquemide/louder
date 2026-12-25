// The event's own picture. It's saved whole in two sizes, with where it sits kept beside it. The host
// can also use the one from the event page. We fetch that, so their browser never visits the other site.
import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc } from "./_generated/dataModel";
import {
  action,
  internalMutation,
  mutation,
  type ActionCtx,
  type MutationCtx,
  type QueryCtx,
} from "./_generated/server";
import { fail, limitPagePictures, limitPictures } from "./limits";
import { publicAddress } from "./names";
import { refused, report } from "./report";
import { checkBrowser, findRoomAsHost } from "./rooms";
import { frame } from "./schema";

const host = { code: v.string(), hostKey: v.string() };
/** The browser aims under these. */
const MOST_BYTES = { big: 400_000, small: 120_000 };
const MOST_FROM_PAGE = 10_000_000;
const ANSWER_WITHIN_MS = 10_000;
const MOST_REDIRECTS = 5;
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

/** The picture on a page we've read, or null. Only pages read in the last day have one. */
export const fromPage = action({
  args: { browser: v.string(), url: v.string() },
  returns: v.union(v.bytes(), v.null()),
  handler: async (ctx, { browser, ...args }): Promise<ArrayBuffer | null> => {
    checkBrowser(browser);
    const url = publicAddress(args.url);
    const copy = url && (await ctx.runQuery(internal.names.copyOf, { url }));
    if (!copy || !copy.picture) return null;
    if (!(await ctx.runMutation(internal.pictures.countFromPage, { browser }))) return null;
    return await download(ctx, copy.picture);
  },
});

export const countFromPage = internalMutation({
  args: { browser: v.string() },
  returns: v.boolean(),
  handler: async (ctx, { browser }) => await limitPagePictures(ctx, browser),
});

async function download(ctx: ActionCtx, from: string) {
  const where = "fetching a page's picture";
  const giveUp = new AbortController();
  const timer = setTimeout(() => giveUp.abort(), ANSWER_WITHIN_MS);
  try {
    let address = publicAddress(from);
    for (let hops = 0; address && hops <= MOST_REDIRECTS; hops++) {
      const response = await fetch(address, { redirect: "manual", signal: giveUp.signal });
      const next = response.headers.get("Location");
      if (response.status >= 300 && response.status < 400 && next) {
        // Every stop on the way has to be a public site too.
        address = publicAddress(new URL(next, address).href);
        continue;
      }
      if (response.ok) {
        const picture = await readPicture(response);
        if (!picture) await report(ctx, { where, what: "StrangeAnswer" });
        return picture;
      }
      // A picture that isn't there is the page's own mistake.
      if (![404, 410].includes(response.status)) await report(ctx, refused(where, response.status));
      return null;
    }
    return null;
  } catch {
    await report(ctx, { where, what: giveUp.signal.aborted ? "TimedOut" : "Unreachable" });
    return null;
  } finally {
    clearTimeout(timer);
    giveUp.abort();
  }
}

/** The whole file, unless it's too big or doesn't start like a picture. */
async function readPicture({ body }: Response) {
  const parts: Uint8Array[] = [];
  let size = 0;
  const reader = body!.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value);
    size += value.length;
    if (size > MOST_FROM_PAGE) return null;
  }
  const file = new Uint8Array(size);
  let at = 0;
  for (const part of parts) {
    file.set(part, at);
    at += part.length;
  }
  const start = String.fromCharCode(...file.subarray(0, 12));
  const isPicture = /^(\xff\xd8\xff|\x89PNG|RIFF....WEBP)/s.test(start);
  return isPicture ? file.buffer : null;
}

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
