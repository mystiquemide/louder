// The event's own picture, or the town when it hasn't got one.
import { useState } from "react";
import type { Room } from "../useRoom";
import { Town } from "./Season";

export type Picture = NonNullable<Room["picture"]>;
export type Frame = Picture["frame"];

/** A picture drawn from its three numbers. It fills whatever it's in, over a soft block while it loads. */
export function Framed({ src, frame: { x, y, closer } }: { src: string; frame: Frame }) {
  const at = `${x}% ${y}%`;
  return (
    <div className="own-picture" aria-hidden="true">
      <img
        src={src}
        alt=""
        draggable={false}
        style={{ objectPosition: at, transformOrigin: at, scale: closer }}
      />
    </div>
  );
}

export function Scene({
  picture,
  big = false,
  dark = false,
}: {
  picture?: Picture | null;
  big?: boolean;
  dark?: boolean;
}) {
  const [lost, setLost] = useState<string>();
  const src = picture && (big ? picture.big : picture.small);
  if (!src || lost === src) return <Town dark={dark} />;
  return (
    <div className="own-scene" onErrorCapture={() => setLost(src)}>
      <Framed src={src} frame={picture.frame} />
    </div>
  );
}
