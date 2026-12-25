// How it works, in the card beside the big screen. The button under it works the whole time.
import { useEffect, type ReactNode } from "react";
import "../look/guide.css";
import { WORDS } from "../words";
import { Button } from "./Button";

const { cards, step } = WORDS.guide;

export function Guide({
  card,
  close,
  checkMic,
  children,
}: {
  card: number;
  close: () => void;
  checkMic?: () => void;
  children: ReactNode;
}) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      // Settings closes first when it's open.
      if (event.key === "Escape" && !document.querySelector("dialog[open]")) close();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  });
  return (
    <section className="panel guide" data-now="guide">
      <div aria-live="polite">
        {/* All three take up room, so the button never moves. Nobody sees or hears the other two. */}
        {cards.map(({ title, line }, i) => (
          <div key={title} className={i === card ? undefined : "later"}>
            <h2>{title}</h2>
            <p>{line}</p>
            {checkMic && i === cards.length - 1 && (
              <button type="button" className="inline" data-button="check-mic" onClick={checkMic}>
                {WORDS.buttons.checkMicFirst}
              </button>
            )}
          </div>
        ))}
        <Button
          name="skip-guide"
          onClick={() => {
            close();
            requestAnimationFrame(() =>
              document.querySelector<HTMLElement>(".panel .btn")?.focus(),
            );
          }}
        >
          {WORDS.buttons.skip}
        </Button>
      </div>
      <div className="pips" role="img" aria-label={step(card + 1)}>
        {cards.map(({ title }, i) => (
          <i key={title} className={i <= card ? "on" : undefined} />
        ))}
      </div>
      <div className="panel-buttons">{children}</div>
    </section>
  );
}
