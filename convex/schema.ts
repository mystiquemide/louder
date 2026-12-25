// The tables: rooms, the hands in line, what each stage shows, and the questions asked.
import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export const word = v.object({
  text: v.string(),
  size: v.union(v.literal(0), v.literal(1), v.literal(2)),
});

export const spokenOrTyped = v.union(v.literal("spoken"), v.literal("typed"));

/** Where a picture sits: left to right and up and down in percent, and how close: 0 shows all of it, 1 fills its frame. */
export const frame = v.object({ x: v.number(), y: v.number(), closer: v.number() });

const picture = v.object({ big: v.id("_storage"), small: v.id("_storage"), ...frame.fields });

export default defineSchema({
  rooms: defineTable({
    code: v.string(),
    title: v.string(),
    kind: v.union(v.literal("sample"), v.literal("real")),
    // Only real rooms have a host. The key itself is never stored.
    hostKeyHash: v.optional(v.string()),
    names: v.array(v.string()),
    // The host turned the big screen's lights down.
    dark: v.optional(v.boolean()),
    /** The name of a color set, or a color like #1c6a52. Louder blue without one. */
    colors: v.optional(v.string()),
    picture: v.optional(picture),
    /** The one it took the place of, kept in case the host stops the new one. */
    pictureBefore: v.optional(picture),
    // Whose turn it is. Stays set while their question is up.
    floor: v.union(v.id("hands"), v.null()),
    expiresAt: v.number(),
  })
    .index("by_code", ["code"])
    .index("by_expiry", ["expiresAt"]),

  // All that's left of an event for a week after it ends, so its links can say so.
  ended: defineTable({
    code: v.string(),
    title: v.string(),
    colors: v.optional(v.string()),
    picture: v.optional(picture),
    endedAt: v.number(),
  })
    .index("by_code", ["code"])
    .index("by_end", ["endedAt"]),

  hands: defineTable({
    room: v.id("rooms"),
    // The browser's own random id. Private: whoever knows it is that person.
    browser: v.string(),
    name: v.string(),
    state: v.union(
      v.literal("waiting"),
      v.literal("up"),
      v.literal("opening"),
      v.literal("talking"),
      // No question was found, so they're choosing a sentence or skipping.
      v.literal("picking"),
      v.literal("done"),
      v.literal("missed"),
      v.literal("skipped"),
    ),
    // Picked once they tap Talk or Type.
    using: v.union(spokenOrTyped, v.null()),
    raisedAt: v.number(),
  })
    .index("by_room_and_browser", ["room", "browser"])
    .index("by_room_and_state", ["room", "state", "raisedAt"]),

  // One row per room. Apart from rooms because it changes every second.
  live: defineTable({
    room: v.id("rooms"),
    stage: v.union(
      v.literal("empty"),
      v.literal("waiting"),
      v.literal("talking"),
      v.literal("question"),
      v.literal("thanks"),
    ),
    // The host hid the stage. The turn goes on.
    cleared: v.boolean(),
    name: v.union(v.string(), v.null()),
    words: v.array(word),
    // Which save the words came from, and when they landed.
    save: v.number(),
    savedAt: v.array(v.number()),
    // Found while they talk, shown only once the turn ends.
    question: v.union(v.string(), v.null()),
    // The saved row for the question that's up.
    asked: v.union(v.id("questions"), v.null()),
    nudge: v.boolean(),
    // Set while they type: when their minute starts, and whether the box has anything in it.
    typing: v.optional(v.union(v.object({ since: v.number(), begun: v.boolean() }), v.null())),
    // They went back to opening the mic, which a turn allows once.
    again: v.optional(v.boolean()),
    // Mic passes given out this turn.
    passes: v.number(),
    endsAt: v.union(v.number(), v.null()),
    // Goes up at every change of turn, so late timers can tell.
    step: v.number(),
  }).index("by_room", ["room"]),

  // When we last heard from whoever's typing. Apart from live, so it wakes no screens.
  heard: defineTable({ room: v.id("rooms"), at: v.number() }).index("by_room", ["room"]),

  questions: defineTable({
    room: v.id("rooms"),
    browser: v.string(),
    name: v.string(),
    sentences: v.array(v.string()),
    question: v.string(),
    using: spokenOrTyped,
    shared: v.number(),
    // Its asker took it off the screen, so the host never gets a copy.
    takenDown: v.optional(v.boolean()),
  }).index("by_room", ["room"]),

  // One row for each browser that tapped Same question.
  taps: defineTable({
    room: v.id("rooms"),
    question: v.id("questions"),
    browser: v.string(),
  })
    .index("by_room", ["room"])
    .index("by_question_and_browser", ["question", "browser"]),

  // Our copy of what an event page says, for a day.
  pages: defineTable({
    url: v.string(),
    title: v.optional(v.string()),
    names: v.array(v.string()),
    picture: v.optional(v.string()),
    readAt: v.number(),
  })
    .index("by_url", ["url"])
    .index("by_read_time", ["readAt"]),

  // For the 30 day limit.
  pageReads: defineTable({ at: v.number() }).index("by_time", ["at"]),
});
