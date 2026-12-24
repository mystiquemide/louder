// The big screen, wherever it sits. It draws whatever the room is doing right now.
import type { FunctionReturnType } from "convex/server";
import type { api } from "../../convex/_generated/api";
import "../look/stage.css";
import { WORDS, type Lines } from "../words";
import { Qr } from "./Qr";
import { Town } from "./Season";
import { Speech, Typing } from "./Speech";

type Live = NonNullable<FunctionReturnType<typeof api.floor.stage>>;
export type View = { [Key in keyof Live]: Live[Key] };

/** `view` is what's live, or some lines to show when nothing is. */
export function Stage({
  view,
  code,
  says,
  sample = false,
  mine = false,
  dark = false,
  whole = false,
  mini = false,
}: {
  view?: View;
  code: string;
  says?: { lines?: Lines; town: boolean };
  sample?: boolean;
  /** The turn belongs to the person looking at this screen. */
  mine?: boolean;
  dark?: boolean;
  whole?: boolean;
  mini?: boolean;
}) {
  const look = (kind: string) =>
    ["stage", kind, dark && "dark", whole && "whole", mini && "mini"].filter(Boolean).join(" ");
  const one = ({ title, line }: Lines) => (
    <div className="one" role="status">
      {title}
      {line && <small>{line}</small>}
    </div>
  );

  if (says || !view) {
    return (
      <div className={look(says?.town === false ? "" : "open")} data-stage="message">
        {says?.lines && one(says.lines)}
        {says?.town !== false && <Town dark={dark} />}
      </div>
    );
  }

  const name = view.name ?? "";
  const who = mine
    ? { asking: WORDS.stage.youreAsking, asked: WORDS.you }
    : { asking: WORDS.stage.asking(name), asked: name };
  switch (view.stage) {
    case "empty":
      return (
        <div className={look("open")} data-stage="empty">
          <div className="invite">
            <div>
              <h2>{WORDS.stage.gotAQuestion}</h2>
              <p>{WORDS.stage.scan(`${window.location.host}/app/ask`)}</p>
              <strong data-code>{code}</strong>
            </div>
            <Qr code={code} />
          </div>
          <Town dark={dark} />
        </div>
      );
    case "waiting":
      if (view.typing) {
        return (
          <div className={look("")} data-stage="typing">
            <Typing view={view} who={who} sample={sample} />
          </div>
        );
      }
      return (
        <div className={look("next")} data-stage="waiting">
          {one({ title: mine ? WORDS.phone.up : WORDS.stage.upNext(name) })}
        </div>
      );
    case "thanks":
      return (
        <div className={look("thanks")} data-stage="thanks">
          {one({ title: WORDS.stage.thanks(name) })}
        </div>
      );
    case "cleared":
      return (
        <div className={look("open")} data-stage="cleared">
          <Town dark={dark} />
        </div>
      );
    case "talking":
    case "question":
      return (
        <div className={look(view.stage === "question" ? "question" : "")} data-stage={view.stage}>
          <Speech view={view} who={who} sample={sample} />
        </div>
      );
  }
}
