// Gets a one-time mic pass from AssemblyAI, only for the person whose turn it is.
import { v } from "convex/values";
import { internal } from "./_generated/api";
import { action, internalMutation } from "./_generated/server";
import { myTurn } from "./floor";
import { fail, limitMicStarts } from "./limits";
import { refused, report } from "./report";

const PASSES = "https://token.assemblyai.com/v1/token";
const ANSWER_WITHIN_MS = 5000;

const PASSES_A_TURN = 2;

const me = { code: v.string(), browser: v.string() };

/**
 * A pass the phone uses to talk straight to AssemblyAI. The key stays here.
 * It has to be used within 15 seconds and lasts one minute at most.
 */
export const getPass = action({
  args: me,
  returns: v.string(),
  handler: async (ctx, me): Promise<string> => {
    await ctx.runMutation(internal.mic.start, me);
    const key = process.env.ASSEMBLYAI_API_KEY!;
    const where = "getting a mic pass";
    const giveUp = new AbortController();
    const timer = setTimeout(() => giveUp.abort(), ANSWER_WITHIN_MS);
    try {
      const response = await fetch(PASSES, {
        method: "POST",
        headers: {
          Authorization: key,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          product: "streaming",
          expires_in_seconds: 15,
          max_session_duration_seconds: 60,
        }),
        signal: giveUp.signal,
      });
      const { token } = response.ok ? await response.json() : {};
      if (typeof token === "string" && token) return token;
      await report(ctx, response.ok ? { where, what: "StrangeAnswer" } : refused(where, response.status));
    } catch {
      await report(ctx, { where, what: giveUp.signal.aborted ? "TimedOut" : "Unreachable" });
      if (giveUp.signal.aborted) fail("mic_no_answer");
    } finally {
      clearTimeout(timer);
    }
    fail("mic_not_working");
  },
});

/** Counts one mic start, or stops if it isn't their turn or a limit is hit. */
export const start = internalMutation({
  args: me,
  returns: v.null(),
  handler: async (ctx, me) => {
    const { hand, live } = await myTurn(ctx, me, "opening", "talking");
    if (hand.using !== "spoken") fail("wrong_moment");
    // Without a key there's nobody to ask, so it doesn't use up a go.
    if (!process.env.ASSEMBLYAI_API_KEY) fail("mic_not_working");
    if (live.passes >= PASSES_A_TURN) fail("no_more_passes");
    await limitMicStarts(ctx, me.browser);
    await ctx.db.patch("live", live._id, { passes: live.passes + 1 });
    return null;
  },
});
