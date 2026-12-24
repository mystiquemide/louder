// Five real rooms. The question on each screen is live text, laid over the blank screen in the photo.
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { HOME } from "../homeWords";
import { useOnScreen } from "../onScreen";
import { split } from "../parts/speech";
import { Photo } from "./Photo";

const { title, list } = HOME.rooms;

export function Rooms() {
  const theater = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState(0);
  const [picked, setPicked] = useState(false);
  const watching = useOnScreen(theater, 0.5);
  // It moves on by itself until someone picks a room.
  useEffect(() => {
    if (!watching || picked) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => {
      if (!document.hidden) setRoom((was) => (was + 1) % list.length);
    }, 5200);
    return () => clearInterval(timer);
  }, [watching, picked]);
  return (
    <section className="rooms night" data-part>
      <h2>{title}</h2>
      <div className="theater" ref={theater}>
        {list.map(({ photo, question, screen: [left, top, width, height], alt }, i) => (
          <div
            key={photo}
            className={i === room ? "room on" : "room"}
            style={{ "--middle": left + width / 2 } as CSSProperties}
          >
            <Photo
              name={photo}
              alt={alt}
              sizes="(max-width: 640px) 160vw, 73.75rem"
              width={1680}
              height={1050}
            />
            <div
              className="wall-screen"
              style={{
                left: `${left}%`,
                top: `${top}%`,
                width: `${width}%`,
                height: `${height}%`,
              }}
            >
              <p>
                {split(question).flatMap((word, n) => [
                  <span key={n} style={{ transitionDelay: `${0.5 + n * 0.09}s` }}>
                    {word}
                  </span>,
                  " ",
                ])}
              </p>
            </div>
          </div>
        ))}
      </div>
      <div className="room-names">
        {list.map(({ name, photo }, i) => (
          <button
            key={photo}
            type="button"
            data-button={`room-${photo}`}
            aria-pressed={i === room}
            onClick={() => {
              setPicked(true);
              setRoom(i);
            }}
          >
            {name}
          </button>
        ))}
      </div>
    </section>
  );
}
