// Decides which screen a phone shows, from what the room and this person are doing.
import type { FunctionReturnType } from "convex/server";
import type { api } from "../convex/_generated/api";
import type { MicNow } from "./lib/talk";
import type { View } from "./parts/Stage";

export type Hand = FunctionReturnType<typeof api.line.mine>;

export type Now =
  | "name"
  | "line"
  | "next"
  | "up"
  | "typing"
  | "opening"
  | "listening"
  | "no-mic"
  | "sent"
  | "picking"
  | "sees"
  | "editing"
  | "off"
  | "down"
  | "along"
  | "question"
  | "counted"
  | "missed"
  | "skipped"
  | "cleared";

export function whatNow({
  hand,
  view,
  mine,
  tapped,
  named,
  naming,
  putAway,
  editing,
  after,
  mic,
}: {
  hand: Hand;
  view: Pick<View, "stage">;
  /** The question that's up is theirs. */
  mine: boolean;
  /** They tapped Same question for the one that's up. */
  tapped: boolean;
  /** This browser has been given a name before. */
  named: boolean;
  /** They asked to raise a hand and still have to say who they are. */
  naming: boolean;
  /** They've dealt with what this step had to show, or chose to read along. */
  putAway: boolean;
  /** They're fixing the words of their question while it's up. */
  editing: boolean;
  /** Their question went away while they were fixing it, or they took it down. */
  after: "off" | "down" | null;
  /** What this phone's mic is doing for their turn. */
  mic: Pick<MicNow, "is" | "trouble">;
}): Now {
  // Nobody can see them until the host puts the screen back, so say so in place of their turn.
  const hasFloor = ["up", "opening", "talking", "picking"].includes(hand?.state ?? "");
  if (hasFloor && view.stage === "cleared") return "cleared";
  switch (hand?.state) {
    case "up":
      return talkingNow(mic);
    case "opening":
      return hand.using === "typed" ? "typing" : talkingNow(mic);
    case "talking":
      return hand.using === "typed" ? "sent" : talkingNow(mic);
    case "picking":
      return "picking";
  }
  const waiting = hand?.state === "waiting";
  if (mine && editing && view.stage === "question") return "editing";
  if (after && !waiting && !naming) return after;
  if (mine && !waiting && !putAway && !naming) {
    return view.stage === "cleared" ? "cleared" : "sees";
  }
  if (view.stage === "question" && !mine && !putAway && !naming) {
    return tapped ? "counted" : "question";
  }
  if (waiting) return hand.place === 1 ? "next" : "line";
  if (hand?.state === "missed" || hand?.state === "skipped") return hand.state;
  const watching = view.stage !== "empty" && view.stage !== "cleared";
  return watching && !naming && (named || putAway) ? "along" : "name";
}

/** After a reload the mic is off again, so they get the button back. */
function talkingNow({ is, trouble }: Pick<MicNow, "is" | "trouble">): Now {
  if (trouble) return "no-mic";
  if (is === "off") return "up";
  return is === "opening" ? "opening" : "listening";
}
