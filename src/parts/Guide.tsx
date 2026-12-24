// How it works, in the card beside the big screen. The button under it works the whole time.
import { useEffect, type ReactNode } from "react";
import "../look/guide.css";
import { WORDS } from "../words";
import { Button } from "./Button";

const { cards, step } = WORDS.guide;

export function Guide({
  card,
  close,
  children,
}: {
  card: number;
  close: () => void;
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
      <div>
        {/* All three take up room, so the button never moves. */}
        {cards.map(({ title, line }, i) => (
          <div key={title} className={i === card ? undefined : "later"} aria-hidden="true">
            <h2>{title}</h2>
            <p>{line}</p>
          </div>
        ))}
        <div className="unseen" aria-live="polite">
          <h2>{cards[card].title}</h2>
          <p>{cards[card].line}</p>
        </div>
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
