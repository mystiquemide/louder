// When a screen changes under someone using the keyboard, their place moves to the new screen's main button or title.
import { useEffect, useRef } from "react";

/** The last screen anyone was on, so opening a page moves nothing. */
let before: string | undefined;

/** Goes on the screen's outside. `screen` is its name. */
export function useKeyboardPlace<Box extends HTMLElement>(screen: string | undefined) {
  const box = useRef<Box>(null);
  useEffect(() => {
    if (!screen || screen === "loading" || screen === before) return;
    const first = before === undefined;
    before = screen;
    const here = document.activeElement;
    const lost = !here || here === document.body;
    // Somewhere else on the page, or already in the new screen's box.
    if (first || !box.current || (!lost && !box.current.contains(here))) return;
    if (here?.matches("input, textarea, select")) return;
    const title = box.current.querySelector<HTMLElement>("h1, h2");
    const main = box.current.querySelector<HTMLElement>(".btn.main:not(:disabled)");
    const fills = box.current.querySelector("input, textarea");
    (fills ? title : (main ?? title))?.focus({ preventScroll: true });
  }, [screen]);
  return box;
}
