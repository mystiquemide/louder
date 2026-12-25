// Reads an event page's title and speakers' names with Firecrawl, and lets the host fix them.
import { v, type Infer } from "convex/values";
import { internal } from "./_generated/api";
import {
  action,
  internalMutation,
  internalQuery,
  mutation,
  type ActionCtx,
} from "./_generated/server";
import { limitPages } from "./limits";
import { refused, report } from "./report";
import { checkBrowser, findRoomAsHost, tidy } from "./rooms";

const DAY = 24 * 60 * 60 * 1000;
const ANSWER_WITHIN_MS = 20_000;
const MOST_NAMES = 100;

const MOST_IN_TITLE = 80;

const title = v.optional(v.string());
const page = v.object({ title, names: v.array(v.string()), picture: v.optional(v.string()) });

// `picture` says whether the page has one of its own.
const result = v.union(
  v.object({ result: v.literal("found"), title, names: v.array(v.string()), picture: v.boolean() }),
  v.object({ result: v.literal("no names"), title, picture: v.boolean() }),
  v.object({ result: v.literal("won't open") }),
  v.object({ result: v.literal("daily limit"), seconds: v.number() }),
  v.object({ result: v.literal("not a web address") }),
);

/** Reads one event page. A page read in the last day comes from our own copy. */
export const read = action({
  args: { browser: v.string(), url: v.string() },
  returns: result,
  handler: async (ctx, { browser, ...args }): Promise<Infer<typeof result>> => {
    checkBrowser(browser);
    const url = publicAddress(args.url);
    if (!url) return { result: "not a web address" };
    const copy = await ctx.runQuery(internal.names.copyOf, { url });
    if (copy) return foundOrNot(copy);
    const seconds = await ctx.runMutation(internal.names.countPage, { browser });
    if (seconds !== null) return { result: "daily limit", seconds };
    const page = await askFirecrawl(ctx, url);
    if (!page) return { result: "won't open" };
    await ctx.runMutation(internal.names.keepCopy, { url, ...page });
    return foundOrNot(page);
  },
});

/** Host: replaces the room's whole list, and gives back what was kept. */
export const save = mutation({
  args: { code: v.string(), hostKey: v.string(), names: v.array(v.string()) },
  returns: v.array(v.string()),
  handler: async (ctx, { code, hostKey, names }) => {
    const room = await findRoomAsHost(ctx, code, hostKey);
    const kept = cleanNames(names);
    await ctx.db.patch("rooms", room._id, { names: kept });
    return kept;
  },
});

export const copyOf = internalQuery({
  args: { url: v.string() },
  returns: v.union(page, v.null()),
  handler: async (ctx, { url }) => {
    const page = await ctx.db
      .query("pages")
      .withIndex("by_url", (q) => q.eq("url", url))
      .order("desc")
      .first();
    if (!page || page.readAt <= Date.now() - DAY) return null;
    return { title: page.title, names: page.names, picture: page.picture };
  },
});

export const countPage = internalMutation({
  args: { browser: v.string() },
  returns: v.union(v.number(), v.null()),
  handler: async (ctx, { browser }) => await limitPages(ctx, browser),
});

export const keepCopy = internalMutation({
  args: { url: v.string(), ...page.fields },
  returns: v.null(),
  handler: async (ctx, page) => {
    await ctx.db.insert("pages", { ...page, readAt: Date.now() });
    return null;
  },
});

/** For us: forgets a page that was read wrong, so the next host gets a new read. */
export const forgetCopy = internalMutation({
  args: { url: v.string() },
  returns: v.number(),
  handler: async (ctx, { url }) => {
    const copies = await ctx.db.query("pages").withIndex("by_url", (q) => q.eq("url", url)).collect();
    for (const { _id } of copies) await ctx.db.delete("pages", _id);
    return copies.length;
  },
});

/** The title and names on the page, and the address of its share picture, or null if it won't open. Costs 5 credits. */
async function askFirecrawl(ctx: ActionCtx, url: string) {
  const key = process.env.FIRECRAWL_API_KEY;
  if (!key) return null;
  const where = "reading an event page";
  const giveUp = new AbortController();
  const timer = setTimeout(() => giveUp.abort(), ANSWER_WITHIN_MS);
  try {
    const response = await fetch("https://api.firecrawl.dev/v2/scrape", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        url,
        formats: [
          {
            type: "json",
            prompt:
              "Give this event's title as the page writes it, or leave it empty if there isn't one. " +
              "List the full names of the people speaking at this event.",
            schema: {
              type: "object",
              properties: {
                title: { type: "string" },
                names: { type: "array", items: { type: "string" } },
              },
              required: ["title", "names"],
            },
          },
        ],
      }),
      signal: giveUp.signal,
    });
    const { data, code } = await response.json().catch(() => ({}));
    // The page itself is down, missing or off limits, so nothing of ours is broken.
    if (data?.metadata?.statusCode >= 400 || /^(SCRAPE|UNSUPPORTED|THIRD_PARTY)_/.test(code)) return null;
    if (!response.ok) {
      await report(ctx, refused(where, response.status));
      return null;
    }
    if (!Array.isArray(data?.json?.names)) {
      await report(ctx, { where, what: "StrangeAnswer" });
      return null;
    }
    const { ogTitle, ogImage } = data.metadata ?? {};
    // The page's share title stands in when the words gave no good one. "| December 14 to January 15" isn't its name.
    const title = cleanTitle(data.json.title) ?? cleanTitle(ogTitle)?.replace(DATES_AFTER, "");
    const names = cleanNames(data.json.names);
    const picture = typeof ogImage === "string" && publicAddress(new URL(ogImage, url).href);
    return { title, names, picture: picture || undefined };
  } catch {
    await report(ctx, { where, what: giveUp.signal.aborted ? "TimedOut" : "Unreachable" });
    return null;
  } finally {
    clearTimeout(timer);
  }
}

const DATES_AFTER = /\s*\|\s*(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.? \d.*$/i;

// What a page is called when it stands in the way of the event's own page.
// These have to be the whole name, or all of it before or after a "|" or a dash.
const NOT_THE_EVENT = [
  "(please )?(log|sign)[ -]?(in|on|up)( (to|with|for|or|here|now|page|required)( .*)?)?",
  "create (an|your) account",
  "(accept |manage |we use |this (web)?site uses )?cookies?( (settings|preferences|policy|consent|notice))?",
  "we value your privacy|before you continue( to .*)?",
  "(error )?[45]\\d\\d( error)?:?( (page )?not found| forbidden| bad gateway)?|error|oops",
  "(page|site|event) not found|not found|(this )?page (can.?t|cannot) be found|access denied|forbidden",
  "something went wrong|(internal )?server error|bad gateway|service unavailable",
  "(just a|one) moment(,? please)?|please wait|loading|attention required|security check",
  "checking your browser.*|verify(ing)? (that )?you are (a )?human.*|(please )?enable javascript.*",
];
const isInTheWay = new RegExp(`^(${NOT_THE_EVENT.join("|")})[.…!]*$`, "i");

/** One plain line that fits the title box, or nothing if the page has no clear title. */
function cleanTitle(found: unknown) {
  const title = typeof found === "string" ? tidy(found) : "";
  if (!/\p{L}/u.test(title) || /^(unknown|untitled|none|null|n\/a)$/i.test(title)) return undefined;
  const parts = title.split(/\s+[|·–—-]\s+/);
  if ([title, parts[0], parts[parts.length - 1]].some((part) => isInTheWay.test(part))) return undefined;
  if (title.length <= MOST_IN_TITLE) return title;
  return title.slice(0, MOST_IN_TITLE + 1).replace(/\s+\S*$|.$/u, "");
}

/** Whatever a page says, only things that look like names get through. */
function cleanNames(list: unknown[]) {
  const names = list
    .filter((one) => typeof one === "string")
    .filter((one) => !/[\n\r\p{Cc}]|\/|www\.|\w\.[a-z]{2,}/iu.test(one.trim()))
    .map(tidy)
    .filter((one) => /\p{L}/u.test(one) && one.length >= 2 && one.length <= 50);
  return [...new Set(names)].slice(0, MOST_NAMES);
}

/** The tidied address if it's http or https on a public site, or null. */
export function publicAddress(typed: string) {
  const text = typed.trim();
  if (!text || text.length > 2000 || /\s/.test(text)) return null;
  let url: URL;
  try {
    url = new URL(/^[a-z][a-z\d+.-]*:/i.test(text) ? text : `https://${text}`);
  } catch {
    return null;
  }
  const site = url.hostname.replace(/\.$/, "");
  const isPublic =
    /^https?:$/.test(url.protocol) &&
    !url.port &&
    !url.username &&
    !url.password &&
    // Needs a real ending, which also rules out localhost and number addresses.
    /\.[a-z][a-z\d-]+$/.test(site) &&
    !/\.(local|localhost|internal|intranet|lan|home|corp|arpa|test|invalid|onion)$/.test(site);
  url.hash = "";
  return isPublic ? url.href : null;
}

function foundOrNot({ title, names, picture: address }: Infer<typeof page>): Infer<typeof result> {
  const picture = address !== undefined;
  return names.length ? { result: "found", title, names, picture } : { result: "no names", title, picture };
}
