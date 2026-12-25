// The colors a host can give an event. The screens hold the values, so only a name is saved here,
// or the one color a person picked themselves.
import { v } from "convex/values";
import { mutation } from "./_generated/server";
import { isOwn, isSet } from "./colorSets";
import { fail } from "./limits";
import { findRoomAsHost } from "./rooms";

/** Host: the colors for the big screen and everyone's phone. */
export const pick = mutation({
  args: { code: v.string(), hostKey: v.string(), colors: v.string() },
  returns: v.null(),
  handler: async (ctx, { code, hostKey, colors }) => {
    const room = await findRoomAsHost(ctx, code, hostKey);
    if (!isSet(colors) && !isOwn(colors)) fail("bad_colors");
    await ctx.db.patch("rooms", room._id, { colors });
    return null;
  },
});
