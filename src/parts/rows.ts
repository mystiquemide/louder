// What the lists of people say beside each name.
import { nth, WORDS } from "../words";
import type { View } from "./Stage";

export type Row = { name: string; says: string };

/** Whoever has the floor, or nobody. */
export function onFloor(view: View, mine: boolean): Row[] {
  const { talking, upNow, done } = WORDS.app;
  if (view.name === null || view.stage === "empty") return [];
  const says =
    view.stage === "talking" ? talking : view.stage === "waiting" ? upNow : done;
  return [{ name: mine ? WORDS.you : view.name, says }];
}

export const placeRow = (name: string, i: number): Row => ({
  name,
  says: i === 0 ? WORDS.app.next : nth(i + 2),
});
