// Checks that it's your turn to talk before the mic can start.
import { v } from "convex/values";
import { internalMutation } from "./_generated/server";
import { myTurn } from "./floor";
import { fail, limitMicStarts } from "./limits";

/** Counts one mic start, or stops if it isn't their turn or a limit is hit. */
export const start = internalMutation({
  args: { code: v.string(), browser: v.string() },
  returns: v.null(),
  handler: async (ctx, me) => {
    const { hand } = await myTurn(ctx, me, "opening", "talking");
    if (hand.using !== "spoken") fail("wrong_moment");
    await limitMicStarts(ctx);
    return null;
  },
});
