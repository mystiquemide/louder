// Every cap in Louder, so nobody can flood the site or use up the free credit.
import { DAY, HOUR, MINUTE, RateLimiter } from "@convex-dev/rate-limiter";
import { ConvexError } from "convex/values";
import { components } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import type { MutationCtx } from "./_generated/server";

// 1 ms short, because an exact hour adds up to 0.9999999 of a place.
const AN_HOUR = HOUR - 1;
const A_MINUTE = MINUTE - 1;

const limiter = new RateLimiter(components.rateLimiter, {
  // These three are per place, and each place refills on its own. See takePlace.
  sampleRoomsPerBrowser: { kind: "token bucket", rate: 1, period: AN_HOUR },
  eventsPerBrowser: { kind: "token bucket", rate: 1, period: AN_HOUR },
  micStarts: { kind: "token bucket", rate: 1, period: A_MINUTE },
  handsPerEvent: { kind: "token bucket", rate: 30, period: MINUTE, capacity: 60 },
  micStartsADay: { kind: "fixed window", rate: 100, period: DAY, start: 0 },
  pagesADayPerBrowser: { kind: "fixed window", rate: 3, period: DAY, start: 0 },
  pagesADay: { kind: "fixed window", rate: 6, period: DAY, start: 0 },
  picturesADayPerBrowser: { kind: "fixed window", rate: 5, period: DAY, start: 0 },
  picturesADay: { kind: "fixed window", rate: 60, period: DAY, start: 0 },
  pagePicturesADayPerBrowser: { kind: "fixed window", rate: 15, period: DAY, start: 0 },
  pagePicturesADay: { kind: "fixed window", rate: 90, period: DAY, start: 0 },
  reportsPerProblem: { kind: "fixed window", rate: 1, period: HOUR, start: 0 },
  reportsADay: { kind: "fixed window", rate: 20, period: DAY, start: 0 },
  sampleRoomsInAll: { kind: "fixed window", rate: 60, period: MINUTE, start: 0 },
});

/** Stops with a code the screens can read. `seconds` says when to try again. */
export function fail(code: string, seconds?: number): never {
  throw new ConvexError(seconds === undefined ? { code } : { code, seconds });
}

function tooMany(waitMs: number): never {
  fail("too_many", Math.ceil(waitMs / 1000));
}

/**
 * Takes one of a few places, each free again a full period after it was used.
 * A plain "10 an hour" window can let 20 through around the moment it resets.
 * This never lets more than `places` through in any stretch that long.
 */
async function takePlace(
  ctx: MutationCtx,
  name: "sampleRoomsPerBrowser" | "eventsPerBrowser" | "micStarts",
  places: number,
  who: string,
) {
  let wait = Infinity;
  for (let place = 0; place < places; place++) {
    const result = await limiter.limit(ctx, name, { key: `${who}:${place}` });
    if (result.ok) return;
    wait = Math.min(wait, result.retryAfter);
  }
  tooMany(wait);
}

/** 10 an hour from one browser, and 60 a minute in all. */
export async function limitSampleRooms(ctx: MutationCtx, browser: string) {
  await takePlace(ctx, "sampleRoomsPerBrowser", 10, browser);
  const all = await limiter.limit(ctx, "sampleRoomsInAll");
  if (!all.ok) tooMany(all.retryAfter);
}

/** 5 an hour from one browser, and 60 in any hour in all. */
export async function limitEvents(ctx: MutationCtx, browser: string) {
  await takePlace(ctx, "eventsPerBrowser", 5, browser);
  // Events last 24 hours, so the ones from the last hour have over 23 left.
  // Sample rooms last one, so they're never counted here.
  const anHourAgo = Date.now() + 23 * HOUR;
  const lastHour = await ctx.db
    .query("rooms")
    .withIndex("by_expiry", (q) => q.gt("expiresAt", anHourAgo))
    .take(60);
  if (lastHour.length === 60) tooMany(lastHour[0].expiresAt - anHourAgo);
}

/** 60 hands at once in one event, then 30 a minute. A browser can change its id, so this counts the event's. */
export async function limitHands(ctx: MutationCtx, room: Id<"rooms">) {
  const hands = await limiter.limit(ctx, "handsPerEvent", { key: room });
  if (!hands.ok) fail("many_hands", Math.ceil(hands.retryAfter / 1000));
}

/** 4 a minute and 100 a day, across the whole site. The day starts at midnight UTC. */
export async function limitMicStarts(ctx: MutationCtx) {
  await takePlace(ctx, "micStarts", 4, "everyone");
  const today = await limiter.limit(ctx, "micStartsADay");
  if (!today.ok) fail("mic_done_today", Math.ceil(today.retryAfter / 1000));
}

/** 3 new event pages a day from one browser, and 6 in all. Gives the seconds to wait, or null if this one's fine. */
export async function limitPages(ctx: MutationCtx, browser: string) {
  const mine = await limiter.limit(ctx, "pagesADayPerBrowser", { key: browser });
  const today = mine.ok ? await limiter.limit(ctx, "pagesADay") : mine;
  return today.ok ? null : Math.ceil(today.retryAfter / 1000);
}

/** 5 pictures a day from one browser, and 60 in all. Moving one that's there isn't counted. */
export async function limitPictures(ctx: MutationCtx, browser: string) {
  const mine = await limiter.limit(ctx, "picturesADayPerBrowser", { key: browser });
  const today = mine.ok ? await limiter.limit(ctx, "picturesADay") : mine;
  if (!today.ok) fail("no_more_pictures", Math.ceil(today.retryAfter / 1000));
}

/** Fetching a page's own picture: 15 a day from one browser, and 90 in all. */
export async function limitPagePictures(ctx: MutationCtx, browser: string) {
  const mine = await limiter.limit(ctx, "pagePicturesADayPerBrowser", { key: browser });
  return mine.ok && (await limiter.limit(ctx, "pagePicturesADay")).ok;
}

/** Telling Sentry: the same problem once an hour, and 20 a day in all. */
export async function limitReports(ctx: MutationCtx, problem: string) {
  const again = await limiter.limit(ctx, "reportsPerProblem", { key: problem });
  return again.ok && (await limiter.limit(ctx, "reportsADay")).ok;
}
