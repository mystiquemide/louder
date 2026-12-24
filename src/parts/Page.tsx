// A page beside the sidebar: a title, a line, something to fill in, and the buttons.
import type { Moment } from "./moment";
import { Scene, type Picture } from "./Scene";

export function Page({
  now,
  moment: { says, clock, head, body, buttons },
  picture = false,
  own,
}: {
  now: string;
  moment: Moment;
  /** Shows the town, or the event's own picture. */
  picture?: boolean;
  own?: Picture | null;
}) {
  return (
    <main className="app-main ask" data-now={now}>
      {(clock || head) && <div className="head">{clock ?? head}</div>}
      <div aria-live="polite">
        <h1>{says.title}</h1>
        {says.line && <p>{says.line}</p>}
      </div>
      {body}
      <div className="page-buttons">{buttons}</div>
      {picture && (
        <div className="peek">
          <Scene picture={own} big />
        </div>
      )}
    </main>
  );
}
