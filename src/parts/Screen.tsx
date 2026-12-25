// A whole page the size of a phone: a color, a title, a line, and buttons where a thumb reaches.
import type { ReactNode } from "react";
import "../look/phone.css";
import { useKeyboardPlace } from "../useKeyboardPlace";
import type { Lines } from "../words";
import { Bones } from "./Bones";
import { Scene, type Picture } from "./Scene";

export type Tone = "plain" | "ice" | "blue" | "pink" | "cobalt" | "pine";

export function Screen({
  says,
  now,
  tone = "plain",
  head,
  corner,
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
  /** Sits at the end of the top line, on every screen that has it. */
  corner?: ReactNode;
  /** Shows the town, or the event's own picture at the top. */
  picture?: boolean;
  own?: Picture | null;
  buttons?: ReactNode;
  children?: ReactNode;
}) {
  const place = useKeyboardPlace<HTMLElement>(now ?? says?.title);
  const inside = (
    <>
      {own && (
        <div className="peek">
          <Scene picture={own} />
        </div>
      )}
      {(head || corner) && (
        <div className="head">
          {head}
          {corner}
        </div>
      )}
      {says && (
        <div aria-live="polite">
          <h1 dir="auto" tabIndex={-1}>{says.title}</h1>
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
    <main
      ref={place}
      className={`screen ${tone}`}
      data-now={now ?? (says ? undefined : "loading")}
    >
      <div>{says ? inside : <Bones>{inside}</Bones>}</div>
    </main>
  );
}
