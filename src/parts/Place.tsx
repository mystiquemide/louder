// Moving a picture into place: drag it, use the arrow keys, or bring it closer.
import { useRef, type KeyboardEvent, type PointerEvent } from "react";
import { WORDS } from "../words";
import { Framed, type Frame } from "./Scene";

const ARROWS: Record<string, [number, number]> = {
  ArrowLeft: [-4, 0],
  ArrowRight: [4, 0],
  ArrowUp: [0, -4],
  ArrowDown: [0, 4],
};
const within = (percent: number) => Math.max(0, Math.min(100, percent));

export function Place({
  src,
  frame,
  move,
}: {
  src: string;
  frame: Frame;
  move: (frame: Frame) => void;
}) {
  const from = useRef<{ x: number; y: number; frame: Frame } | null>(null);
  const { picture: words } = WORDS;

  const drag = ({ currentTarget: box, clientX, clientY }: PointerEvent<HTMLElement>) => {
    const photo = box.querySelector("img");
    if (!from.current || !photo?.naturalWidth) return;
    const { width, height } = box.getBoundingClientRect();
    const { closer } = from.current.frame;
    const cover = Math.max(width / photo.naturalWidth, height / photo.naturalHeight) * closer;
    // The picture follows the finger. Where nothing sticks out here, the other shapes still move.
    const step = (moved: number, photoSize: number, boxSize: number) =>
      (moved / Math.max(photoSize * cover - boxSize, boxSize / 2)) * 100;
    move({
      x: within(from.current.frame.x - step(clientX - from.current.x, photo.naturalWidth, width)),
      y: within(from.current.frame.y - step(clientY - from.current.y, photo.naturalHeight, height)),
      closer,
    });
  };
  const press = (event: KeyboardEvent) => {
    const arrow = ARROWS[event.key];
    if (!arrow) return;
    event.preventDefault();
    move({ ...frame, x: within(frame.x + arrow[0]), y: within(frame.y + arrow[1]) });
  };
  const letGo = () => {
    from.current = null;
  };

  return (
    <div className="placing">
      <div
        className="drag"
        data-field="place"
        tabIndex={0}
        role="application"
        aria-label={words.yours}
        onPointerDown={(event) => {
          from.current = { x: event.clientX, y: event.clientY, frame };
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={drag}
        onPointerUp={letGo}
        onPointerCancel={letGo}
        onKeyDown={press}
      >
        <Framed src={src} frame={frame} />
      </div>
      <div>
        <label>
          {words.closer}
          <input
            type="range"
            data-field="closer"
            min="1"
            max="3"
            step="0.05"
            value={frame.closer}
            onChange={(event) => move({ ...frame, closer: Number(event.target.value) })}
          />
        </label>
        <div className="shapes">
          {(
            [
              ["wide beside", words.bigScreen],
              ["squarer beside", words.square],
              ["handy", words.phone],
            ] as const
          ).map(([shape, says]) => (
            <figure key={shape}>
              <div className={`shape ${shape}`}>
                <Framed src={src} frame={frame} />
              </div>
              <figcaption>{says}</figcaption>
            </figure>
          ))}
        </div>
      </div>
    </div>
  );
}
