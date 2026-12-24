// The ready-made color sets, each drawn in its own colors.
import type { SetName } from "../../convex/colors";
import { COLORS, wordsOn } from "../colors";
import "../look/colors.css";
import { WORDS } from "../words";

const { sets, choose } = WORDS.colors;

export function Swatches({ picked, pick }: { picked: string; pick: (colors: string) => void }) {
  return (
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
  );
}
