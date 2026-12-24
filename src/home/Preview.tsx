// The small app on the outdoor screen. It plays the app's own stage, and nothing in it touches the backend.
import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { HOME } from "../homeWords";
import { Icon, Mark, type IconName } from "../parts/Icon";
import { Rows } from "../parts/LineList";
import { Link } from "../parts/Link";
import { Stage, type View } from "../parts/Stage";
import { WORDS } from "../words";

const { preview } = HOME;
const PAGES: { page: string; icon: IconName; long: string; short: string }[] = [
  { page: "stage", icon: "monitor", long: WORDS.app.bigScreen, short: WORDS.app.screen },
  { page: "ask", icon: "mic", long: WORDS.app.askAQuestion, short: WORDS.app.ask },
  { page: "room", icon: "users", long: preview.room, short: preview.roomShort },
  { page: "event", icon: "plus", long: preview.event, short: preview.eventShort },
  { page: "video", icon: "play", long: preview.video, short: preview.videoShort },
];

/** In rem. A screen this wide shows the full sidebar, laid out at a comfortable size and scaled to fit. */
const FULL = 47.5;
const LAID_OUT = 60;

export function Preview({
  view,
  page,
  open,
}: {
  /** Null while the photo and the fonts are on their way. */
  view: View | null;
  page: string;
  open: (page: string) => void;
}) {
  const board = useRef<HTMLDivElement>(null);
  const [{ shape, scale }, setFit] = useState({ shape: "full", scale: 1 });
  useLayoutEffect(() => {
    const fit = () => {
      const { clientWidth: wide, clientHeight: high } = board.current!;
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
      const full = wide >= FULL * rem;
      setFit({
        shape: full ? "full" : wide > high ? "slim" : "upright",
        scale: full ? wide / (LAID_OUT * rem) : 1,
      });
    };
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(board.current!);
    return () => watch.disconnect();
  }, []);

  return (
    <div className="board" ref={board}>
      <div
        className={`preview ${shape}`}
        style={
          {
            width: `${100 / scale}%`,
            height: `${100 / scale}%`,
            transform: scale === 1 ? undefined : `scale(${scale})`,
            "--tap": `${2.75 / scale}rem`,
          } as CSSProperties
        }
      >
        <div className="bar">
          <i />
          <i />
          <i />
          <span>{preview.title}</span>
        </div>
        <div className="menu-side">
          <span className="brand">
            <Mark />
            <span>{WORDS.louder}</span>
          </span>
          {PAGES.map((one) => (
            <button
              key={one.page}
              type="button"
              data-button={`preview-${one.page}`}
              aria-label={one.long}
              aria-pressed={one.page === page}
              onClick={() => open(one.page)}
            >
              <Icon name={one.icon} />
              <span>{shape === "full" ? one.long : one.short}</span>
            </button>
          ))}
          {shape === "full" && (
            <>
              <h2>{WORDS.app.inLine}</h2>
              <Rows rows={preview.inLine} />
              <div className="code">
                {WORDS.app.joinWith}
                <strong>{preview.code}</strong>
              </div>
              <Link name="preview-home" href="/">
                <Icon name="house" />
                <span>{WORDS.app.backToHome}</span>
              </Link>
            </>
          )}
        </div>
        {page === "stage" ? (
          <Stage
            view={view ?? undefined}
            says={view ? undefined : { town: false, coming: "talk" }}
            code={preview.code}
            sample
          />
        ) : (
          <div className="pane">{PANES[page]}</div>
        )}
      </div>
    </div>
  );
}

/** Buttons in a picture of the app, so they don't press. */
export const Pretend = ({ first, second }: { first: string; second: string }) => (
  <p className="pretend">
    <span>{first}</span>
    <span>{second}</span>
  </p>
);

const PANES: Record<string, ReactNode> = {
  ask: (
    <>
      <div className="round">
        <Icon name="mic" />
      </div>
      <h2>{WORDS.phone.listening.title}</h2>
      <p>{WORDS.phone.listening.line}</p>
      <Pretend first={WORDS.buttons.imDone} second={preview.typeInstead} />
    </>
  ),
  room: (
    <>
      <h2>{preview.asking}</h2>
      <Pretend first={preview.next} second={preview.clear} />
      <div className="waiting">
        <Rows rows={preview.waiting} />
      </div>
    </>
  ),
  event: (
    <>
      <h2>{preview.found}</h2>
      <p>{preview.fix}</p>
      <div className="field">{preview.eventPage}</div>
      <div className="names">
        {preview.names.map((name) => (
          <span key={name}>{name}</span>
        ))}
      </div>
      <Pretend first={preview.create} second={WORDS.buttons.skip} />
    </>
  ),
  video: (
    <>
      <div className="round">
        <Icon name="play" />
      </div>
      <h2>{preview.see.title}</h2>
      <p>{preview.see.line}</p>
    </>
  ),
};
