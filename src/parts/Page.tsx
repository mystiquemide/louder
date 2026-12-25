// A page beside the sidebar: a title, a line, something to fill in, and the buttons.
import type { ReactNode } from "react";
import type { Moment } from "./moment";
import { useKeyboardPlace } from "../useKeyboardPlace";
import { ShowSidebar } from "./HideSidebar";
import { Scene, type Picture } from "./Scene";

export function Page({
  now,
  moment: { says, clock, head, body, buttons },
  picture = false,
  own,
  children,
}: {
  now: string;
  moment: Moment;
  /** Shows the town, or the event's own picture. */
  picture?: boolean;
  own?: Picture | null;
  /** What comes under the buttons. */
  children?: ReactNode;
}) {
  const place = useKeyboardPlace<HTMLElement>(now);
  return (
    <main ref={place} className="app-main ask" data-now={now}>
      <ShowSidebar />
      {(clock || head) && <div className="head">{clock ?? head}</div>}
      <div aria-live="polite">
        <h1 dir="auto" tabIndex={-1}>{says.title}</h1>
        {says.line && <p>{says.line}</p>}
      </div>
      {body}
      <div className="page-buttons">{buttons}</div>
      {picture && (
        <div className="peek">
          <Scene picture={own} big />
        </div>
      )}
      {children}
    </main>
  );
}
