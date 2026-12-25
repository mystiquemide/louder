// The app: the sidebar, and whichever page is open beside it.
import { useState } from "react";
import "../look/app.css";
import { useEventColors, useMyColors, usePaint } from "../colors";
import { useHosting } from "../hosting";
import { keep, recall } from "../keep";
import { SafePart } from "../parts/SafePart";
import { Sidebar } from "../parts/Sidebar";
import { useGrowing } from "../textSize";
import { useRoom } from "../useRoom";
import { useSampleRoom } from "../useSampleRoom";
import { AskPage } from "./AskPage";
import { BigScreenPage } from "./BigScreenPage";
import { NewEvent } from "./NewEvent";
import { RunTheRoom } from "./RunTheRoom";

export function InApp({
  page,
  link,
  picture = false,
}: {
  page: "/app" | "/app/ask" | "/app/room" | "/app/new";
  /** The code in a host link. */
  link?: string;
  /** Changing the event's picture. */
  picture?: boolean;
}) {
  const hosting = useHosting();
  const sample = useSampleRoom(page === "/app");
  const [asking, setAsking] = useState(() => recall("asking"));
  // Letters typed just now, not ones this browser remembers from before.
  const [justTyped, setJustTyped] = useState(false);
  const ask = (code: string | null) => {
    keep("asking", code);
    setAsking(code);
    setJustTyped(code !== null);
  };
  // Someone asking in a real event sees its colors here too.
  const asked = page === "/app/ask" ? asking : null;
  const { room } = useRoom(asked);
  const event = useEventColors(asked, room) ?? undefined;
  const hosts = page === "/app/room" || page === "/app/new";
  // Theirs to run, or the one they've joined.
  const theirs = hosts ? hosting?.code : room?.code;
  usePaint(useMyColors() ?? event ?? null);
  useGrowing();
  return (
    <div className="window">
      <div className="app">
        <SafePart small>
          <Sidebar
            here={page}
            colors={event}
            code={hosts ? (theirs ?? null) : (asked ?? sample.code)}
            screen={theirs ? `/r/${theirs}/stage` : undefined}
            making={page === "/app" && !sample.code && !sample.trouble}
            leaveRoom={() => ask(null)}
          />
        </SafePart>
        <SafePart key={page}>
          {page === "/app" ? (
            <BigScreenPage {...sample} />
          ) : page === "/app/new" ? (
            <NewEvent />
          ) : page === "/app/room" ? (
            <RunTheRoom link={link} changing={picture} />
          ) : (
            <AskPage code={asking} justTyped={justTyped} setCode={ask} />
          )}
        </SafePart>
      </div>
    </div>
  );
}
