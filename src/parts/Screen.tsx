// A whole page the size of a phone: a color, a title, a line, and buttons where a thumb reaches.
import type { ReactNode } from "react";
import "../look/phone.css";
import type { Lines } from "../words";
import { Town } from "./Season";

export type Tone = "plain" | "ice" | "blue" | "pink" | "cobalt" | "pine";

export function Screen({
  says,
  tone = "plain",
  head,
  picture = false,
  buttons,
  children,
}: {
  says: Lines;
  tone?: Tone;
  head?: ReactNode;
  picture?: boolean;
  buttons?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <main className={`screen ${tone}`}>
      <div>
        {head && <div className="head">{head}</div>}
        <h1>{says.title}</h1>
        {says.line && <p>{says.line}</p>}
        {children}
        {picture && (
          <div className="peek">
            <Town />
          </div>
        )}
        <div className="thumb">{buttons}</div>
      </div>
    </main>
  );
}
