// The colors a host can give an event. The screens hold the values, so only a name is saved here.
import { v } from "convex/values";
import { mutation } from "./_generated/server";
import { fail } from "./limits";
import { findRoomAsHost } from "./rooms";

export const SETS = ["louder", "evergreen", "cherry", "sunflower", "ocean", "ink"] as const;
export type SetName = (typeof SETS)[number];

export const isSet = (colors: string): colors is SetName => SETS.some((name) => name === colors);

/** Host: the colors for the big screen and everyone's phone. */
export const pick = mutation({
  args: { code: v.string(), hostKey: v.string(), colors: v.string() },
  returns: v.null(),
  handler: async (ctx, { code, hostKey, colors }) => {
    const room = await findRoomAsHost(ctx, code, hostKey);
    if (!isSet(colors)) fail("bad_colors");
    await ctx.db.patch("rooms", room._id, { colors });
    return null;
  },
});
