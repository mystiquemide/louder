// Fetches the share picture from an event page, so the host's browser never visits the other site.
import { v } from "convex/values";
import { internal } from "./_generated/api";
import { action, internalMutation, type ActionCtx } from "./_generated/server";
import { limitPagePictures } from "./limits";
import { publicAddress } from "./names";
import { refused, report } from "./report";
import { checkBrowser } from "./rooms";

const MOST_BYTES = 10_000_000;
const ANSWER_WITHIN_MS = 10_000;
const MOST_REDIRECTS = 5;

/** The picture on a page we've read, or null. Only pages read in the last day have one. */
export const get = action({
  args: { browser: v.string(), url: v.string() },
  returns: v.union(v.bytes(), v.null()),
  handler: async (ctx, { browser, ...args }): Promise<ArrayBuffer | null> => {
    checkBrowser(browser);
    const url = publicAddress(args.url);
    const copy = url && (await ctx.runQuery(internal.names.copyOf, { url }));
    if (!copy || !copy.picture) return null;
    if (!(await ctx.runMutation(internal.pagePicture.count, { browser }))) return null;
    return await download(ctx, copy.picture);
  },
});

export const count = internalMutation({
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
    if (size > MOST_BYTES) return null;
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
