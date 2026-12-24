// Your turn, in the card beside the big screen.
import type { Moment } from "./moment";

export function Panel({ now, moment }: { now?: string; moment: Moment }) {
  const { says, tone, clock, body, buttons } = moment;
  return (
    <section className={`panel${tone === "cobalt" && clock ? " hot" : ""}`} data-now={now}>
      {clock && <div className="head">{clock}</div>}
      <div aria-live="polite">
        <h2>{says.title}</h2>
        {says.line && <p>{says.line}</p>}
      </div>
      {body}
      {buttons && <div className="panel-buttons">{buttons}</div>}
    </section>
  );
}
