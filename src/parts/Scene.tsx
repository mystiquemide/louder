// The event's own picture, or the town when it hasn't got one.
import { useState, type CSSProperties } from "react";
import type { Room } from "../useRoom";
import { Town } from "./Season";

export type Picture = NonNullable<Room["picture"]>;
export type Frame = Picture["frame"];

/** A picture drawn from its three numbers, over a soft block while it loads. */
export function Framed({ src, frame: { x, y, closer } }: { src: string; frame: Frame }) {
  const place = { "--x": x / 100, "--y": y / 100, "--closer": closer } as CSSProperties;
  return (
    <div className="own-picture" aria-hidden="true">
      <img
        key={src}
        src={src}
        alt=""
        draggable={false}
        style={place}
        onLoad={({ currentTarget: photo }) => {
          photo.style.setProperty("--ratio", `${photo.naturalWidth / photo.naturalHeight}`);
          photo.dataset.shown = "";
        }}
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
