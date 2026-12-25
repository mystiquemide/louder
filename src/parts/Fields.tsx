// What someone fills in or taps between the title and the buttons.
import { useId, useLayoutEffect, useRef } from "react";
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
    : turn.name.trim() && !labeled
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

/** Words that come back carry on from where they stopped. */
function goToEnd(box: HTMLTextAreaElement | null) {
  if (!box) return;
  box.setSelectionRange(box.value.length, box.value.length);
  box.scrollTop = box.scrollHeight;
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
            dir="auto"
            ref={goToEnd}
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
            {turn.text || WORDS.phone.example}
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

/** Moves a long list so the picked line is in the middle. */
function showPicked(list: HTMLDivElement | null) {
  const picked = list?.querySelector<HTMLElement>('[aria-pressed="true"]');
  if (!list || !picked) return;
  const from = picked.getBoundingClientRect().top - list.getBoundingClientRect().top;
  list.scrollTop += from - (list.clientHeight - picked.offsetHeight) / 2;
}

/** Their own sentences, with the one on the screen marked. */
export function Picks({ turn }: { turn: Turn }) {
  const bare = (text: string) => text.toLowerCase();
  // The front of the picked one may be trimmed, so the ending has to match. The last one wins.
  const up = turn.sentences.findLastIndex(
    (one) => turn.question && bare(one).endsWith(bare(turn.question)),
  );
  const list = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => showPicked(list.current), [up]);
  // With one line there was nothing to cut.
  const cut = up >= 0 && turn.sentences.length > 1;
  return (
    <div className={cut ? "picks cut" : "picks"} ref={list}>
      <span className="unseen" aria-live="polite">
        {cut && `${WORDS.phone.kept}: ${turn.sentences[up]}`}
      </span>
      {turn.sentences.map((sentence, i) => (
        <button
          key={i}
          type="button"
          dir="auto"
          data-button={`line-${i}`}
          aria-pressed={i === up}
          disabled={turn.busy || turn.now === "sent"}
          onClick={() => turn.choose(i)}
        >
          {cut && i === up && <small>{WORDS.phone.kept}</small>}
          {sentence}
        </button>
      ))}
    </div>
  );
}
