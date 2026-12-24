// Names to fix, add or take out. Emptying a box takes the name out. There's always a free one at the end.
import { useRef } from "react";
import { WORDS } from "../words";

const MOST_IN_NAME = 50;
const MOST_NAMES = 100;

export function NameBoxes({
  names,
  change,
  free = 1,
  onEnter,
  onLeave,
}: {
  names: string[];
  change: (names: string[]) => void;
  /** How many empty boxes wait at the end. */
  free?: number;
  onEnter?: () => void;
  /** They've moved on to something else. */
  onLeave?: () => void;
}) {
  const boxes = useRef<HTMLDivElement>(null);
  const filled = names.reduce((last, name, i) => (name.trim() ? i + 1 : last), 0);
  const shown = [...names, ...Array<string>(100).fill("")].slice(
    0,
    Math.min(MOST_NAMES, Math.max(names.length, filled + free)),
  );
  return (
    <div className="name-boxes" ref={boxes}>
      {shown.map((name, i) => (
        <label key={i}>
          <input
            data-field={`name-${i}`}
            value={name}
            size={1}
            maxLength={MOST_IN_NAME}
            onChange={(event) => change(shown.with(i, event.target.value))}
            onBlur={(event) => {
              const next = event.relatedTarget;
              const staying = next instanceof Node && boxes.current?.contains(next);
              if (!staying) onLeave?.();
            }}
            onKeyDown={(event) => {
              if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
              event.preventDefault();
              onEnter?.();
              boxes.current?.querySelectorAll("input")[i + 1]?.focus();
            }}
            placeholder={WORDS.newEvent.addName}
            aria-label={WORDS.newEvent.nameNumber(i + 1)}
            autoComplete="off"
            spellCheck={false}
            enterKeyHint="next"
          />
          {/* The box is as wide as this hidden copy. */}
          <span aria-hidden="true">{name || WORDS.newEvent.addName}</span>
        </label>
      ))}
    </div>
  );
}
