// The sample neighbor. It runs in the browser alone and feeds the stage the way a real room does.
// Two windows side by side play it in step, because they share the moment it started.
import { useEffect, useState } from "react";
import { keep, recall } from "./keep";
import type { View } from "./parts/Stage";
import { split } from "./parts/speech";
import { WORDS } from "./words";

const { name, ramble, question } = WORDS.neighbor;
const RAMBLE = split(ramble);
const ALL = [...RAMBLE, ...split(question)];
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Everything that happens, and how many milliseconds in. */
const STEPS: { at: number; shows: Partial<View> }[] = [{ at: 0, shows: {} }];
let at = 350;
const then = (shows: Partial<View>, wait: number) => {
  STEPS.push({ at, shows });
  at += wait;
};
for (let count = 1; count <= ALL.length; count++) {
  const words = ALL.slice(0, count).map((text) => ({ text, size: 0 as const }));
  if (count === RAMBLE.length) {
    then({ words }, 400);
    then({ words, nudge: true }, 1600);
  } else {
    const pause = /[.,]$/.test(ALL[count - 1]) ? 290 : count < RAMBLE.length ? 140 : 165;
    then({ words }, count === ALL.length ? 700 : pause);
  }
}
then({ stage: "question", question }, 2400);
// Once the question has settled, four neighbors have the same one.
for (const shared of [1, 2, 3, 4]) then({ stage: "question", question, shared }, 430);
const WHOLE = at + 4870;

const viewOf = (shows: Partial<View>, began: number): View => ({
  stage: "talking",
  name,
  words: [],
  question: null,
  shared: 0,
  nudge: false,
  endsAt: began + 30_000,
  typing: null,
  step: 0,
  ...shows,
});

/** When the sample started, kept with the last time a window said it's still playing. */
const STARTED = "sampleStarted";
const SAY_SO = 2000;
const readStart = () => {
  const [began, said] = (recall(STARTED) ?? "0 0").split(" ").map(Number);
  return { began, playing: Date.now() - said < SAY_SO * 2 };
};

/** Plays from the top, over and over, for as long as `on` is true. A new `round` starts it again. */
export function useSample(on: boolean, round: number) {
  const [view, setView] = useState(() => viewOf({}, Date.now()));
  useEffect(() => {
    if (!on) return;
    let timer: ReturnType<typeof setTimeout>;
    const kept = readStart();
    // Another window is already playing it, so join in. Playing it again brings that one along.
    let began = kept.playing && round === 0 ? kept.began : Date.now();
    const sayBegan = () => keep(STARTED, `${began} ${Date.now()}`);

    const play = () => {
      clearTimeout(timer);
      const passed = Math.max(0, Date.now() - began);
      // With less motion it plays once and rests on the question.
      const rests = calm() && passed >= WHOLE;
      const into = rests ? WHOLE - 1 : passed % WHOLE;
      const step = STEPS.findLastIndex((one) => one.at <= into);
      setView(viewOf(STEPS[step].shows, Date.now() - into));
      if (!rests) timer = setTimeout(play, (STEPS[step + 1]?.at ?? WHOLE) - into);
    };
    const follow = () => {
      const kept = readStart();
      if (!kept.playing || kept.began <= began) return;
      began = kept.began;
      play();
    };

    sayBegan();
    timer = setTimeout(play, 0);
    const saying = setInterval(() => {
      follow();
      sayBegan();
    }, SAY_SO);
    window.addEventListener("storage", follow);
    return () => {
      clearTimeout(timer);
      clearInterval(saying);
      window.removeEventListener("storage", follow);
      keep(STARTED, null);
    };
  }, [on, round]);
  return view;
}
