// The big screen, wherever it sits. It draws whatever the room is doing right now.
import type { FunctionReturnType } from "convex/server";
import type { CSSProperties } from "react";
import type { api } from "../../convex/_generated/api";
import { useCut } from "../clock";
import "../look/stage.css";
import { SCALE, type TextSize } from "../textSize";
import { WORDS, type Lines } from "../words";
import { InviteBones, TalkBones } from "./Bones";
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
  size = "medium",
}: {
  view?: View;
  code: string;
  says?: { lines?: Lines; town: boolean; coming?: "invite" | "talk" };
  sample?: boolean;
  /** The turn belongs to the person looking at this screen. */
  mine?: boolean;
  dark?: boolean;
  whole?: boolean;
  mini?: boolean;
  size?: TextSize;
}) {
  const shown = says || !view ? "message" : view.stage;
  const cut = useCut(shown === "waiting" && !view?.typing ? "pink" : shown);
  const look = (kind: string) =>
    ["stage", kind, dark && "dark", whole && "whole", mini && "mini", cut && "cut"]
      .filter(Boolean)
      .join(" ");
  const style = { "--size": SCALE[size] } as CSSProperties;
  const one = ({ title, line }: Lines) => (
    <div className="one" role="status">
      {title}
      {line && <small>{line}</small>}
    </div>
  );

  if (says || !view) {
    return (
      <div className={look(says?.town === false ? "" : "open")} style={style} data-stage="message">
        {says?.lines && one(says.lines)}
        {says?.coming === "invite" && <InviteBones />}
        {says?.coming === "talk" && <TalkBones />}
        {says?.town !== false && <Town dark={dark} />}
      </div>
    );
  }

  const name = view.name ?? "";
  const who = mine
    ? { asking: WORDS.stage.youreAsking, typing: WORDS.stage.youreTyping, asked: WORDS.you }
    : { asking: WORDS.stage.asking(name), typing: WORDS.stage.typing(name), asked: name };
  switch (view.stage) {
    case "empty":
      return (
        <div className={look("open")} style={style} data-stage="empty">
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
          <div className={look("")} style={style} data-stage="typing">
            <Typing view={view} who={who} />
          </div>
        );
      }
      return (
        <div className={look("next")} style={style} data-stage="waiting">
          {one({ title: mine ? WORDS.phone.up : WORDS.stage.upNext(name) })}
        </div>
      );
    case "thanks":
      return (
        <div className={look("thanks")} style={style} data-stage="thanks">
          {one({ title: WORDS.stage.thanks(name) })}
        </div>
      );
    case "cleared":
      return (
        <div className={look("open")} style={style} data-stage="cleared">
          <Town dark={dark} />
        </div>
      );
    case "talking":
    case "question":
      return (
        <div className={look(view.stage === "question" ? "question" : "")} style={style} data-stage={view.stage}>
          <Speech view={view} who={who} sample={sample} scale={SCALE[size]} />
        </div>
      );
  }
}
