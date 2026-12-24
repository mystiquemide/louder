// How big the words are on the big screen. Each browser picks its own, and only its own screen changes.
import { useState } from "react";
import { keep, recall } from "./keep";
import { WORDS } from "./words";

export type TextSize = keyof typeof WORDS.stage.sizes;

/** Set against the sizes in the design. */
export const SCALE: Record<TextSize, number> = { small: 0.65, medium: 0.8, large: 1 };

export function useTextSize() {
  const [size, setSize] = useState<TextSize>(() => {
    const kept = recall("textSize");
    return kept !== null && Object.hasOwn(SCALE, kept) ? (kept as TextSize) : "medium";
  });
  const pick = (size: TextSize) => {
    keep("textSize", size);
    setSize(size);
  };
  return [size, pick] as const;
}
