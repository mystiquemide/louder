// A whole page the size of a phone: a color, a title, a line, and buttons where a thumb reaches.
import type { ReactNode } from "react";
import "../look/phone.css";
import { useCut } from "../clock";
import type { Lines } from "../words";
import { Bones } from "./Bones";
import { Town } from "./Season";

export type Tone = "plain" | "ice" | "blue" | "pink" | "cobalt" | "pine";

export function Screen({
  says,
  now,
  tone = "plain",
  head,
  picture = false,
  buttons,
  children,
}: {
  /** Without words it's still loading, and draws soft blocks. */
  says?: Lines;
  /** Which screen this is, for scripts. */
  now?: string;
  tone?: Tone;
  head?: ReactNode;
  picture?: boolean;
  buttons?: ReactNode;
  children?: ReactNode;
}) {
  const cut = useCut(tone);
  const inside = (
    <>
      {head && <div className="head">{head}</div>}
      {says && (
        <div aria-live="polite">
          <h1>{says.title}</h1>
          {says.line && <p>{says.line}</p>}
        </div>
      )}
      {children}
      {picture && (
        <div className="peek">
          <Town />
        </div>
      )}
      <div className="thumb">{buttons}</div>
    </>
  );
  return (
    <main className={`screen ${tone}${cut ? " cut" : ""}`} data-now={now ?? (says ? undefined : "loading")}>
      <div>{says ? inside : <Bones>{inside}</Bones>}</div>
    </main>
  );
}
