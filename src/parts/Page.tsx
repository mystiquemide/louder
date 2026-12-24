// A page beside the sidebar: a title, a line, something to fill in, and the buttons.
import type { Moment } from "./moment";
import { Town } from "./Season";

export function Page({
  now,
  moment: { says, clock, head, body, buttons },
  picture = false,
}: {
  now: string;
  moment: Moment;
  picture?: boolean;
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
          <Town />
        </div>
      )}
    </main>
  );
}
