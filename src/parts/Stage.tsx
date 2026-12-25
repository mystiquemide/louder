// The big screen, wherever it sits. It draws whatever the room is doing right now.
import type { FunctionReturnType } from "convex/server";
import type { CSSProperties } from "react";
import type { api } from "../../convex/_generated/api";
import "../look/stage.css";
import { SCALE, type TextSize } from "../textSize";
import { WORDS, type Lines } from "../words";
import { InviteBones, TalkBones } from "./Bones";
import { Qr } from "./Qr";
import { Scene, type Picture } from "./Scene";
import { Speech, Typing } from "./Speech";

type Live = NonNullable<FunctionReturnType<typeof api.floor.stage>>;
export type View = { [Key in keyof Live]: Live[Key] };

/** `view` is what's live, or some lines to show when nothing is. */
export function Stage({
  view,
  code,
  title,
  says,
  sample = false,
  mine = false,
  dark = false,
  picture,
  whole = false,
  mini = false,
  size = "medium",
}: {
  view?: View;
  code: string;
  /** The event's name, over the code while nobody's asking. */
  title?: string;
  says?: { lines?: Lines; town: boolean; coming?: "invite" | "talk" };
  sample?: boolean;
  /** The turn belongs to the person looking at this screen. */
  mine?: boolean;
  dark?: boolean;
  /** The event's own. The words and the code move to the left half beside it. */
  picture?: Picture | null;
  whole?: boolean;
  mini?: boolean;
  size?: TextSize;
}) {
  const look = (kind: string) =>
    ["stage", kind, dark && "dark", whole && "whole", mini && "mini"]
      .filter(Boolean)
      .join(" ");
  const town = <Scene picture={picture} big dark={dark} />;
  const beside = picture ? "open split" : "open";
  const style = { "--size": SCALE[size] } as CSSProperties;
  const one = ({ title, line }: Lines) => (
    <div className="one" role="status">
      {title}
      {line && <small>{line}</small>}
    </div>
  );

  if (says || !view) {
    return (
      <div className={look(says?.town === false ? "" : says?.lines ? beside : "open")} style={style} data-stage="message">
        {says?.lines && one(says.lines)}
        {says?.coming === "invite" && <InviteBones />}
        {says?.coming === "talk" && <TalkBones />}
        {says?.town !== false && town}
      </div>
    );
  }

  // Latecomers can still join while someone's asking. The app and the phone have it elsewhere.
  const join = whole && !sample && (
    <span className="join-code">
      {WORDS.app.joinWith} <strong data-code>{code}</strong>
    </span>
  );
  const top = join && <div className="who">{join}</div>;
  const name = view.name ?? "";
  const who = mine
    ? { asking: WORDS.stage.youreAsking, typing: WORDS.stage.youreTyping, asked: WORDS.you }
    : { asking: WORDS.stage.asking(name), typing: WORDS.stage.typing(name), asked: name };
  switch (view.stage) {
    // A cleared screen is where people look next, so it says how to join too.
    case "empty":
    case "cleared":
      return (
        <div className={look(beside)} style={style} data-stage={view.stage}>
          <div className="invite">
            <div>
              {title && <span className="event-name" dir="auto">{title}</span>}
              <h2>{WORDS.stage.gotAQuestion}</h2>
              <p>
                {WORDS.stage.scan} <span className="address">{window.location.host}/app/ask</span>{" "}
                {WORDS.stage.andType}
              </p>
              <strong data-code className={code.includes("Q") ? "tail" : undefined}>
                {code}
              </strong>
            </div>
            <Qr code={code} />
          </div>
          {town}
        </div>
      );
    case "waiting":
      if (view.typing) {
        return (
          <div className={look("")} style={style} data-stage="typing">
            <Typing view={view} who={who} join={join} />
          </div>
        );
      }
      return (
        <div className={look("next")} style={style} data-stage="waiting">
          {top}
          {one({ title: mine ? WORDS.phone.up : WORDS.stage.upNext(name) })}
        </div>
      );
    case "thanks":
      return (
        <div className={look("thanks")} style={style} data-stage="thanks">
          {top}
          {one({ title: mine ? WORDS.stage.thanksYou : WORDS.stage.thanks(name) })}
        </div>
      );
    case "talking":
    case "question":
      return (
        <div className={look(view.stage === "question" ? "question" : "")} style={style} data-stage={view.stage}>
          <Speech view={view} who={who} join={join} sample={sample} scale={SCALE[size]} />
        </div>
      );
  }
}
