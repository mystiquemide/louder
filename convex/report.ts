// Tells Sentry when a service we count on fails. It gets what went wrong, where and the status number.
// There's no room in it for what people typed, names, event codes, page addresses or keys.
import { v, type Infer } from "convex/values";
import { internal } from "./_generated/api";
import { internalAction, internalMutation, type ActionCtx } from "./_generated/server";
import { limitReports } from "./limits";

const ANSWER_WITHIN_MS = 5000;

const failure = v.object({
  where: v.union(
    v.literal("reading an event page"),
    v.literal("fetching a page's picture"),
    v.literal("getting a mic pass"),
  ),
  what: v.union(
    v.literal("Refused"),
    v.literal("OutOfCredits"),
    v.literal("TimedOut"),
    v.literal("Unreachable"),
    v.literal("StrangeAnswer"),
  ),
  status: v.optional(v.number()),
});
type Failure = Infer<typeof failure>;

/** Sends it in the background, so nobody waits. Without SENTRY_DSN it does nothing. */
export async function report(ctx: ActionCtx, failure: Failure) {
  if (!process.env.SENTRY_DSN) return;
  try {
    await ctx.scheduler.runAfter(0, internal.report.send, failure);
  } catch {
    // Reporting a problem should never be one.
  }
}

/** The answer said no. */
export const refused = (where: Failure["where"], status: number): Failure => ({
  where,
  what: status === 402 ? "OutOfCredits" : "Refused",
  status,
});

/** Runs on its own, so if Sentry fails only Convex's logs hear about it. */
export const send = internalAction({
  args: failure,
  returns: v.null(),
  handler: async (ctx, { where, what, status }) => {
    const dsn = process.env.SENTRY_DSN;
    if (!dsn) return null;
    const { protocol, host, pathname, username } = new URL(dsn);
    const problem = `${what} ${status ?? ""} ${where}`;
    if (!(await ctx.runMutation(internal.report.count, { problem }))) return null;
    const event = {
      event_id: crypto.randomUUID().replaceAll("-", ""),
      timestamp: Date.now() / 1000,
      platform: "other",
      level: "error",
      environment: process.env.CONVEX_CLOUD_URL?.match(/[\w-]+(?=\.)/)?.[0] ?? "unknown",
      transaction: where,
      exception: { values: [{ type: what, value: status ? `${where}, status ${status}` : where }] },
    };
    const parts = [{ event_id: event.event_id }, { type: "event" }, event];
    const response = await fetch(`${protocol}//${host}/api${pathname}/envelope/`, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-sentry-envelope",
        "X-Sentry-Auth": `Sentry sentry_version=7, sentry_client=louder/1.0, sentry_key=${username}`,
      },
      body: parts.map((part) => JSON.stringify(part)).join("\n"),
      signal: AbortSignal.timeout(ANSWER_WITHIN_MS),
    });
    if (!response.ok) throw new Error(`Sentry said no, status ${response.status}`);
    return null;
  },
});

export const count = internalMutation({
  args: { problem: v.string() },
  returns: v.boolean(),
  handler: async (ctx, { problem }) => await limitReports(ctx, problem),
});
