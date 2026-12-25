// The ready-made color sets, each drawn in its own colors, and a color of your own.
import { useEffect, useState } from "react";
import { isSet, type SetName } from "../../convex/colorSets";
import { COLORS, setFor, wordsOn } from "../colors";
import "../look/colors.css";
import { WORDS } from "../words";

const { sets, choose, pickOwn, pickOwnColor, easy, white, dark } = WORDS.colors;

export function Swatches({ picked, pick }: { picked: string; pick: (colors: string) => void }) {
  return (
    <>
      <div className="sets" role="group" aria-label={choose}>
        {(Object.keys(COLORS) as SetName[]).map((name) => {
          const { main, next, sky, ink } = COLORS[name];
          return (
            <button
              key={name}
              type="button"
              data-button={`colors-${name}`}
              aria-pressed={name === picked}
              onClick={() => pick(name)}
            >
              <i aria-hidden="true" style={{ background: main, color: wordsOn({ main, ink }) }}>
                Aa
              </i>
              <i style={{ background: next }} />
              <i style={{ background: sky }} />
              <span>{sets[name]}</span>
            </button>
          );
        })}
      </div>
      <OwnColor picked={picked} pick={pick} />
    </>
  );
}

/** Dragging through the colors sends only the one it rests on. */
function OwnColor({ picked, pick }: { picked: string; pick: (colors: string) => void }) {
  const [moving, setMoving] = useState<string>();
  useEffect(() => {
    if (!moving) return;
    const timer = setTimeout(() => {
      pick(moving);
      setMoving(undefined);
    }, 250);
    return () => clearTimeout(timer);
  });
  const now = moving ?? picked;
  const set = setFor(now) ?? COLORS.louder;
  const own = !isSet(now);
  return (
    <label className={own ? "own-color picked" : "own-color"}>
      <input
        type="color"
        data-field="own-color"
        aria-label={pickOwnColor}
        value={own ? now : set.main}
        onChange={(event) => setMoving(event.target.value)}
      />
      <span>
        <strong>{pickOwn}</strong>
        <small aria-live="polite">{!own ? easy : wordsOn(set) === "#ffffff" ? white : dark}</small>
      </span>
    </label>
  );
}
