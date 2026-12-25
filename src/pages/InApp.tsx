// The app: the sidebar, and whichever page is open beside it.
import { useState } from "react";
import "../look/app.css";
import { useEventColors, useMyColors, usePaint } from "../colors";
import { useHosting } from "../hosting";
import { keep, recall, useKept } from "../keep";
import { Remember } from "../parts/Remember";
import { SafePart } from "../parts/SafePart";
import { Sidebar } from "../parts/Sidebar";
import { useGrowing } from "../textSize";
import { useRoom, type RoomNow } from "../useRoom";
import { useSampleRoom } from "../useSampleRoom";
import { AskPage } from "./AskPage";
import { BigScreenPage } from "./BigScreenPage";
import { NewEvent } from "./NewEvent";
import { RunTheRoom } from "./RunTheRoom";

/** Not there, or over before we came. */
const gone = ({ is, already }: RoomNow) => is === "none" || already === true;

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
  // They want the four letters, even with an event of their own.
  const [left, setLeft] = useState(false);
  if (left && page !== "/app/ask") setLeft(false);
  const ask = (code: string | null) => {
    keep("asking", code);
    setAsking(code);
    setJustTyped(code !== null);
    setLeft(code === null);
  };
  const joined = useRoom(asking);
  const own = useRoom(hosting?.code ?? null);
  // One from last time that's over is forgotten. A wrong code typed just now gets an answer.
  const joinedCode = gone(joined) && !justTyped ? null : asking;
  const ownCode = gone(own) ? null : (hosting?.code ?? null);
  const inEvent = joinedCode ?? (left ? null : ownCode);
  // Someone asking in a real event sees its colors here too.
  const asked = page === "/app/ask" ? inEvent : null;
  const event = useEventColors(asked, asked === asking ? joined.room : own.room) ?? undefined;
  const hosts = page === "/app/room" || page === "/app/new";
  // The one they run comes first on the host's pages, and the one they've joined comes first elsewhere.
  const joinedOpen = joined.is === "open" ? joined.room.code : undefined;
  const ownOpen = own.is === "open" ? own.room.code : undefined;
  const theirs = hosts ? (ownOpen ?? joinedOpen) : (joinedOpen ?? ownOpen);
  const hidden = useKept("sidebar") === "hidden";
  usePaint(useMyColors() ?? event ?? null);
  useGrowing();
  return (
    <div className="window">
      <div className={hidden ? "app off" : "app"}>
        <SafePart small>
          <Sidebar
            here={page}
            colors={event}
            code={hosts ? ownCode : (asked ?? sample.code)}
            screen={theirs ? `/r/${theirs}/stage` : undefined}
            making={page === "/app" && !sample.code && !sample.trouble}
            leaveRoom={() => ask(null)}
          />
          <Remember />
        </SafePart>
        <SafePart key={page}>
          {page === "/app" ? (
            <BigScreenPage {...sample} />
          ) : page === "/app/new" ? (
            <NewEvent />
          ) : page === "/app/room" ? (
            <RunTheRoom link={link} changing={picture} />
          ) : (
            <AskPage code={inEvent} justTyped={justTyped} setCode={ask} />
          )}
        </SafePart>
      </div>
    </div>
  );
}
