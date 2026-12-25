// Your turn, in the card beside the big screen.
import { useKeyboardPlace } from "../useKeyboardPlace";
import type { Moment } from "./moment";

export function Panel({ now, moment }: { now?: string; moment: Moment }) {
  const { says, tone, clock, body, buttons } = moment;
  const place = useKeyboardPlace<HTMLElement>(now);
  return (
    <section
      ref={place}
      className={`panel${tone === "cobalt" && clock ? " hot" : ""}`}
      data-now={now}
    >
      {clock && <div className="head">{clock}</div>}
      <div aria-live="polite">
        <h2 tabIndex={-1}>{says.title}</h2>
        {says.line && <p>{says.line}</p>}
      </div>
      {body}
      {buttons && <div className="panel-buttons">{buttons}</div>}
    </section>
  );
}
