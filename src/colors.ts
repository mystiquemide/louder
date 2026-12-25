// Every color in the app has a name, and a set only swaps the values. Louder blue is what
// look.css starts with, so it needs no painting.
import { useEffect, useLayoutEffect } from "react";
import { isOwn, isSet, type SetName } from "../shared/colorSets";
import { keep, recall, useKept } from "./keep";

type Set = {
  main: string;
  next: string;
  done: string;
  sky: string;
  ice: string;
  ink: string;
  night: string;
  raise: string;
  icons: string;
};

export const COLORS: Record<SetName, Set> = {
  louder: {
    main: "#2448d8",
    next: "#ffb9cf",
    done: "#1c6a52",
    sky: "#b2d2fc",
    ice: "#eaf2fa",
    ink: "#14275a",
    night: "#0e2357",
    raise: "#1f3a7c",
    icons: "#8fcdf3",
  },
  evergreen: {
    main: "#17694a",
    next: "#ffd772",
    done: "#1f4e79",
    sky: "#bfe3cf",
    ice: "#eaf5ee",
    ink: "#0f3526",
    night: "#0b2c20",
    raise: "#1c4d3a",
    icons: "#9ad6b8",
  },
  cherry: {
    main: "#c2203a",
    next: "#ffd0c9",
    done: "#1c6a52",
    sky: "#ffd2d2",
    ice: "#fcefee",
    ink: "#4a1020",
    night: "#3b0c19",
    raise: "#6b1f33",
    icons: "#ffb3b3",
  },
  sunflower: {
    main: "#f6c22d",
    next: "#ffb59a",
    done: "#1c6a52",
    sky: "#ffe6a1",
    ice: "#fcf6e4",
    ink: "#3a2b05",
    night: "#2e2205",
    raise: "#574313",
    icons: "#ffd766",
  },
  ocean: {
    main: "#0b6b78",
    next: "#ffc7ad",
    done: "#2b5d34",
    sky: "#b2e0e4",
    ice: "#e8f5f6",
    ink: "#0b3a42",
    night: "#082f37",
    raise: "#17525c",
    icons: "#8dd3da",
  },
  ink: {
    main: "#1d1f24",
    next: "#ffd84d",
    done: "#2f5d4a",
    sky: "#dfe3e8",
    ice: "#f1f3f5",
    ink: "#1d1f24",
    night: "#14161a",
    raise: "#33373f",
    icons: "#c3cad3",
  },
};

const WHITE = "#ffffff";
const BLACK = "#000000";
/** What small words need against what's behind them. */
const READS = 4.5;

const parts = (color: string) => [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));

/** `amount` of the way from one color to another. */
export function mix(from: string, to: string, amount: number) {
  const end = parts(to);
  const mixed = parts(from).map((part, i) => Math.round(part + (end[i] - part) * amount));
  return `#${mixed.map((part) => part.toString(16).padStart(2, "0")).join("")}`;
}

function light(color: string) {
  const [r, g, b] = parts(color).map((part) => {
    const share = part / 255;
    return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** How far apart two colors are, from 1 to 21. */
export function contrast(one: string, other: string) {
  const [low, high] = [light(one), light(other)].sort((a, b) => a - b);
  return (high + 0.05) / (low + 0.05);
}

/** The words that go on the main color: white if it reads, or the dark ink. */
export const wordsOn = ({ main, ink }: Pick<Set, "main" | "ink">) =>
  contrast(WHITE, main) >= READS ? WHITE : ink;

/** Everything else worked out from one color. Next up and done keep Louder's own. */
export function setFrom(color: string): Set {
  let ink = mix(color, "#0a0d14", 0.72);
  while (contrast(ink, WHITE) < 11) ink = mix(ink, BLACK, 0.15);
  // In between, neither white nor dark words read, so it gets lighter until dark ones do.
  let main = color.toLowerCase();
  while (contrast(wordsOn({ main, ink }), main) < READS) main = mix(main, WHITE, 0.08);
  const ice = mix(color, WHITE, 0.91);
  return {
    main,
    next: COLORS.louder.next,
    done: COLORS.louder.done,
    sky: mix(color, WHITE, 0.68),
    // A pale color would leave boxes and quiet buttons white on white.
    ice: contrast(ice, WHITE) < 1.08 ? mix(ice, ink, 0.07) : ice,
    ink,
    night: mix(ink, BLACK, 0.2),
    raise: mix(ink, WHITE, 0.18),
    icons: mix(color, WHITE, 0.52),
  };
}

/** The value for each name in look.css. */
export function valuesFor(set: Set) {
  const { main, next, done, sky, ice, ink, night, raise, icons } = set;
  const words = wordsOn(set);
  // A step away from the main color that the same words still read on.
  const step = (toward: string, amount: number) => {
    const moved = mix(main, toward, amount);
    return contrast(words, moved) >= READS
      ? moved
      : mix(main, words === WHITE ? BLACK : WHITE, amount);
  };
  const quiet = mix(ink, WHITE, 0.2);
  const ghost = mix(ink, WHITE, 0.28);
  const snow = mix(ice, WHITE, 0.72);
  const bone = mix(sky, ice, 0.45);
  const outline = (behind: string) => contrast(main, behind) < 1.3;
  return {
    "--cobalt": main,
    "--onmain": words,
    "--lift": step(words, 0.13),
    "--press": step(BLACK, 0.16),
    // Small marks and what's picked, on white and on the next-up color
    "--mark": contrast(main, WHITE) >= READS && contrast(main, next) >= 3 ? main : ink,
    "--edge": outline(WHITE) || outline(ice) ? ink : "transparent",
    "--edge-next": outline(next) ? ink : "transparent",
    "--pink": next,
    "--pine": done,
    "--sky": sky,
    "--ice": ice,
    "--snow": snow,
    "--ink": ink,
    "--quiet": quiet,
    "--ghost": contrast(ghost, ice) >= READS ? ghost : quiet,
    "--off": mix(ink, WHITE, 0.42),
    "--shade": `${ink}14`,
    "--night": night,
    "--scrim": `${night}6b`,
    "--raise": raise,
    "--nmute": mix(night, WHITE, 0.76),
    "--blue": icons,
    // Buttons that can't be pressed yet, and what shows while things load
    "--bone": contrast(bone, snow) < 1.12 ? mix(ice, ink, 0.08) : bone,
  };
}

/** Puts a set on the whole page, all at once. Halfway between two colors can be purple. */
export function usePaint(colors: string | null) {
  useLayoutEffect(() => {
    const set = colors !== "louder" && setFor(colors);
    if (!set) return;
    const page = document.documentElement;
    const bar = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    const values = Object.entries(valuesFor(set));
    const paint = (change: () => void) => {
      page.classList.add("painting");
      change();
      // Reading a style makes the browser use the new ones before fades come back.
      void getComputedStyle(page).color;
      requestAnimationFrame(() => page.classList.remove("painting"));
    };
    paint(() => values.forEach(([name, value]) => page.style.setProperty(name, value)));
    if (bar) bar.content = set.sky;
    return () => {
      paint(() => values.forEach(([name]) => page.style.removeProperty(name)));
      if (bar) bar.content = COLORS.louder.sky;
    };
  }, [colors]);
}

/** Null for something that isn't a set or a color. */
export function setFor(colors: string | null): Set | null {
  if (colors === null) return null;
  return isSet(colors) ? COLORS[colors] : isOwn(colors) ? setFrom(colors) : null;
}

const MINE = "colors";

/** What this person picked for their own screens, or null. */
export function useMyColors() {
  const kept = useKept(MINE);
  return setFor(kept) ? kept : null;
}

/** Picking what the event has anyway goes back to following the event. */
export const pickMyColors = (colors: string, event: string) =>
  keep(MINE, colors === event ? null : colors);

const EVENT = "eventColors";

/** The event's colors, remembered so a reload starts out in them. */
export function useEventColors(code: string | null, room?: { colors: string }) {
  const colors = room?.colors;
  useEffect(() => {
    if (code && colors) keep(EVENT, `${code} ${colors}`);
  }, [code, colors]);
  const [last, was] = recall(EVENT)?.split(" ") ?? [];
  return colors ?? (code && last === code ? was : null);
}
