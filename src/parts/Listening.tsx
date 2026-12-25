// What someone sees while they talk: the time left, their words, and bars that move with their voice.
import { useEffect, useRef } from "react";
import "../look/listening.css";
import { useSecondsLeft } from "../clock";
import { calm } from "../calm";
import type { Turn } from "../useTurn";
import { WORDS } from "../words";
import { OutLoud } from "./Clock";

const BARS = 33;
/** About 14 times a second. */
const MOVE_MS = 70;
const REST = 0.08;
const BRIGHT = 4;
const SHOWN = 18;

/** 0:30 and down, pink for the last ten. Out loud it only comes at ten. */
export function Countdown({ endsAt, over }: { endsAt: number | null; over: boolean }) {
  const left = Math.ceil(useSecondsLeft(endsAt, 30));
  return (
    <>
      <span
        className={left <= 10 ? "countdown low" : "countdown"}
        // Still takes up its room, so the title stays put.
        style={over ? { visibility: "hidden" } : undefined}
        aria-hidden="true"
      >
        0:{String(left).padStart(2, "0")}
      </span>
      <OutLoud left={left} total={10} says={WORDS.phone.secondsLeft} />
    </>
  );
}

export function Listening({ turn }: { turn: Turn }) {
  const { words } = turn.mic;
  const shown = words.slice(-SHOWN);
  return (
    <>
      <div className="caption" dir="auto" aria-live="off">
        <p>
          <span>{shown.slice(0, -BRIGHT).join(" ")}</span>{" "}
          {words.length > 0 ? shown.slice(-BRIGHT).join(" ") : WORDS.phone.sayIt}
        </p>
      </div>
      <Bars loudness={turn.loudness} />
    </>
  );
}

/** From decibels to how tall a bar is. A quiet room barely moves it. */
const tall = (loud: number) => Math.min(1, Math.max(REST, ((loud + 50) / 40) ** 2 * Math.sign(loud + 50)));

/** The newest sound comes in on the right and moves left. */
function Bars({ loudness }: { loudness: () => number }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (calm()) return;
    const bars = [...box.current!.children] as HTMLElement[];
    const heights = bars.map(() => REST);
    const timer = setInterval(() => {
      heights.shift();
      heights.push(tall(loudness()));
      bars.forEach((bar, i) => (bar.style.transform = `scaleY(${heights[i].toFixed(3)})`));
    }, MOVE_MS);
    return () => clearInterval(timer);
  }, [loudness]);
  return (
    <div className="bars" ref={box} aria-hidden="true">
      {Array.from({ length: BARS }, (_, i) => (
        <i key={i} />
      ))}
    </div>
  );
}
