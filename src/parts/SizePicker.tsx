// Small, Medium or Large words on the big screen.
import type { TextSize } from "../textSize";
import { WORDS } from "../words";

const SIZES = Object.entries(WORDS.stage.sizes) as [TextSize, string][];

export function SizePicker({
  size,
  pick,
}: {
  size: TextSize;
  pick: (size: TextSize) => void;
}) {
  return (
    <div className="sizes" role="group" aria-label={WORDS.stage.textSize}>
      {SIZES.map(([one, label]) => (
        <button
          key={one}
          type="button"
          data-button={`text-${one}`}
          aria-pressed={one === size}
          onClick={() => pick(one)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
