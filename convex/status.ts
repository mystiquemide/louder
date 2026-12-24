// Placeholder value for the first page, until the real screens replace it.
import { v } from "convex/values";
import { internalMutation, query } from "./_generated/server";

export const get = query({
  args: {},
  returns: v.union(v.string(), v.null()),
  handler: async (ctx) => {
    const status = await ctx.db.query("status").first();
    return status?.message ?? null;
  },
});

export const set = internalMutation({
  args: { message: v.string() },
  returns: v.null(),
  handler: async (ctx, { message }) => {
    const status = await ctx.db.query("status").first();
    if (status) {
      await ctx.db.patch("status", status._id, { message });
    } else {
      await ctx.db.insert("status", { message });
    }
    return null;
  },
});
