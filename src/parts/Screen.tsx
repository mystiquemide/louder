// A whole page the size of a phone: a color, a title, a line, and buttons where a thumb reaches.
import type { ReactNode } from "react";
import "../look/phone.css";
import type { Lines } from "../words";
import { Bones } from "./Bones";
import { Scene, type Picture } from "./Scene";

export type Tone = "plain" | "ice" | "blue" | "pink" | "cobalt" | "pine";

export function Screen({
  says,
  now,
  tone = "plain",
  head,
  picture = false,
  own,
  buttons,
  children,
}: {
  /** Without words it's still loading, and draws soft blocks. */
  says?: Lines;
  /** Which screen this is, for scripts. */
  now?: string;
  tone?: Tone;
  head?: ReactNode;
  /** Shows the town, or the event's own picture at the top. */
  picture?: boolean;
  own?: Picture | null;
  buttons?: ReactNode;
  children?: ReactNode;
}) {
  const inside = (
    <>
      {own && (
        <div className="peek">
          <Scene picture={own} />
        </div>
      )}
      {head && <div className="head">{head}</div>}
      {says && (
        <div aria-live="polite">
          <h1>{says.title}</h1>
          {says.line && <p>{says.line}</p>}
        </div>
      )}
      {children}
      {picture && !own && (
        <div className="peek">
          <Scene />
        </div>
      )}
      <div className="thumb">{buttons}</div>
    </>
  );
  return (
    <main className={`screen ${tone}`} data-now={now ?? (says ? undefined : "loading")}>
      <div>{says ? inside : <Bones>{inside}</Bones>}</div>
    </main>
  );
}
