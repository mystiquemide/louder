// What someone fills in or taps between the title and the buttons.
import { useId } from "react";
import { letters, MOST_IN_QUESTION, type Turn } from "../useTurn";
import { WORDS } from "../words";

const TELL_THE_LAST = 100;

export function NameField({
  turn,
  labeled,
  onDone,
}: {
  turn: Turn;
  /** Next to the sidebar the question sits on the field, not in the title. */
  labeled: boolean;
  onDone: () => void;
}) {
  const hint = useId();
  const says = !turn.canRaise
    ? WORDS.phone.longName
    : labeled
      ? WORDS.app.firstName
      : turn.name.trim()
        ? ""
        : WORDS.phone.noName;
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (turn.canRaise) onDone();
      }}
    >
      <label>
        <span className={labeled ? undefined : "unseen"}>
          {labeled ? WORDS.app.whatName : WORDS.phone.yourName}
        </span>
        <input
          data-field="name"
          value={turn.name}
          onChange={(event) => turn.setName(event.target.value)}
          placeholder={WORDS.phone.exampleName}
          autoComplete="given-name"
          enterKeyHint="go"
          aria-describedby={hint}
        />
      </label>
      <p className="hint" id={hint} aria-live="polite">
        {says}
      </p>
    </form>
  );
}

export function QuestionField({ turn }: { turn: Turn }) {
  const hint = useId();
  const left = MOST_IN_QUESTION - letters(turn.text);
  return (
    <div>
      <label>
        <span className="unseen">{WORDS.phone.yourQuestion}</span>
        <span className="grows">
          <textarea
            data-field="question"
            rows={3}
            autoFocus
            value={turn.text}
            onChange={(event) => turn.write(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
              event.preventDefault();
              if (turn.canPutUp) turn.putUp();
            }}
            enterKeyHint="send"
            aria-describedby={hint}
          />
          {/* The box grows to fit whichever of these is behind it. */}
          <span className={turn.text ? "size" : "ghost"} aria-hidden="true">
            {turn.text || WORDS.phone.ghost}
          </span>
        </span>
      </label>
      <p className="hint" id={hint} aria-live="polite">
        {left < 0
          ? WORDS.phone.longQuestion
          : left <= TELL_THE_LAST && WORDS.phone.lettersLeft(left)}
      </p>
    </div>
  );
}

/** Their own sentences, with the one on the screen marked. */
export function Picks({ turn }: { turn: Turn }) {
  const bare = (text: string) => text.toLowerCase();
  // The front of the picked one may be trimmed, so the ending has to match. The last one wins.
  const up = turn.sentences.findLastIndex(
    (one) => turn.question && bare(one).endsWith(bare(turn.question)),
  );
  return (
    <div className="picks">
      {turn.sentences.map((sentence, i) => (
        <button
          key={i}
          type="button"
          data-button={`line-${i}`}
          aria-pressed={i === up}
          disabled={turn.busy}
          onClick={() => turn.choose(i)}
        >
          {sentence}
        </button>
      ))}
    </div>
  );
}
