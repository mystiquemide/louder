// The sample neighbor. It runs in the browser alone and feeds the stage the way a real room does.
import { useEffect, useState } from "react";
import type { View } from "./parts/Stage";
import { split } from "./parts/speech";
import { WORDS } from "./words";

const { name, ramble, question } = WORDS.neighbor;
const RAMBLE = split(ramble);
const ALL = [...RAMBLE, ...split(question)];
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const start = (): View => ({
  stage: "talking",
  name,
  words: [],
  question: null,
  shared: 0,
  nudge: false,
  endsAt: Date.now() + 30_000,
  typing: null,
  step: 0,
});

/** Plays from the top, over and over, for as long as `on` is true. A new `round` starts it again. */
export function useSample(on: boolean, round: number) {
  const [view, setView] = useState(start);
  useEffect(() => {
    if (!on) return;
    let timer: ReturnType<typeof setTimeout>;
    const after = (ms: number, next: () => void) => (timer = setTimeout(next, ms));

    const play = () => {
      setView(start());
      after(350, () => say(1));
    };
    const say = (count: number) => {
      const words = ALL.slice(0, count).map((text) => ({ text, size: 0 as const }));
      setView((was) => ({ ...was, words, nudge: false }));
      if (count === ALL.length) return after(700, ask);
      if (count === RAMBLE.length) return after(400, () => nudge(count));
      const pause = /[.,]$/.test(ALL[count - 1]) ? 290 : count < RAMBLE.length ? 140 : 165;
      after(pause, () => say(count + 1));
    };
    const nudge = (count: number) => {
      setView((was) => ({ ...was, nudge: true }));
      after(1600, () => say(count + 1));
    };
    const ask = () => {
      setView((was) => ({ ...was, stage: "question", words: [], question }));
      after(2400, () => join(1));
    };
    // Once the question has settled, four neighbors have the same one.
    const join = (shared: number) => {
      setView((was) => ({ ...was, shared }));
      if (shared < 4) return after(430, () => join(shared + 1));
      // With less motion it plays once and rests on the question.
      if (!calm()) after(5300, play);
    };

    timer = setTimeout(play, 0);
    return () => clearTimeout(timer);
  }, [on, round]);
  return view;
}
