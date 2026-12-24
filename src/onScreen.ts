// What's in view right now, and keeping your place when the window changes shape.
import { useEffect, useState, type RefObject } from "react";

/** True while at least this much of it is on screen. */
export function useOnScreen(ref: RefObject<Element | null>, share = 0) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!ref.current) return;
    const watch = new IntersectionObserver(
      (seen) => setOn(seen[seen.length - 1].isIntersecting),
      { threshold: share },
    );
    watch.observe(ref.current);
    return () => watch.disconnect();
  }, [ref, share]);
  return on;
}

/** Turning a phone or unfolding it changes every height, so go back to the same spot in the same part. */
export function useKeepPlace(page: RefObject<HTMLElement | null>) {
  useEffect(() => {
    let width = window.innerWidth;
    let place: { part: Element; down: number } | null = null;
    const middle = () => window.innerHeight / 2;
    const note = () => {
      if (window.innerWidth !== width) return;
      const parts = [...(page.current?.querySelectorAll("[data-part]") ?? [])];
      const part = parts.find((one) => one.getBoundingClientRect().bottom > middle());
      if (!part) return;
      const { top, height } = part.getBoundingClientRect();
      place = window.scrollY < 10 ? null : { part, down: (middle() - top) / height };
    };
    const turned = () => {
      if (window.innerWidth === width) return;
      width = window.innerWidth;
      if (!place) return;
      const { top, height } = place.part.getBoundingClientRect();
      window.scrollBy({ top: top + place.down * height - middle(), behavior: "instant" });
    };
    window.addEventListener("scroll", note, { passive: true });
    window.addEventListener("resize", turned);
    return () => {
      window.removeEventListener("scroll", note);
      window.removeEventListener("resize", turned);
    };
  }, [page]);
}
