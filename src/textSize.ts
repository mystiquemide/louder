// How big the words are on the big screen. Each browser picks its own, and only its own screen changes.
import { keep, useKept } from "./keep";
import { WORDS } from "./words";

export type TextSize = keyof typeof WORDS.stage.sizes;

/** Set against the sizes in the design. */
export const SCALE: Record<TextSize, number> = { small: 0.65, medium: 0.8, large: 1 };

/** `usually` is the size until they pick one. */
export function useTextSize(usually: TextSize = "medium") {
  const kept = useKept("textSize");
  const size = kept !== null && Object.hasOwn(SCALE, kept) ? (kept as TextSize) : usually;
  return [size, (size: TextSize) => keep("textSize", size)] as const;
}
