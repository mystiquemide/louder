// How big the words are. Each browser picks its own, and only its own screens change.
import { useLayoutEffect } from "react";
import { keep, useKept } from "./keep";
import { WORDS } from "./words";

export type TextSize = keyof typeof WORDS.stage.sizes;

/** Set against the sizes in the design. */
export const SCALE: Record<TextSize, number> = { small: 0.65, medium: 0.8, large: 1 };

/** The same for everything around the stage: a phone's page, and the app. */
const GROW: Record<TextSize, number> = { small: 0.9, medium: 1, large: 1.2 };

export function useTextSize() {
  const kept = useKept("textSize");
  const size = kept !== null && Object.hasOwn(SCALE, kept) ? (kept as TextSize) : "medium";
  return [size, (size: TextSize) => keep("textSize", size)] as const;
}

/** Every size on these pages is in rem, so one number on the page grows them all together. */
export function useGrowing() {
  const [size] = useTextSize();
  useLayoutEffect(() => {
    const { style } = document.documentElement;
    style.setProperty("--grow", String(GROW[size]));
    return () => void style.removeProperty("--grow");
  }, [size]);
}
