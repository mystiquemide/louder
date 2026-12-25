// Photos on the front page, each in a few widths. A soft block holds the space until one lands.
import { useEffect, useState, type ComponentProps } from "react";
import { useHoliday } from "../holiday";
import { allWidths, smallest, spare } from "./widths";

const TRY_AGAIN_MS = 5000;
const MOST_TRIES = 8;

/** A photo that won't load tries its spare, then both again a few times, and again once they're back online. */
function useTries() {
  const [{ tries, failed }, setNow] = useState({ tries: 0, failed: false });
  const onSpare = tries % 2 === 1;
  useEffect(() => {
    if (!failed) return;
    const again = () => setNow({ tries: tries + 1, failed: false });
    const timer = tries < MOST_TRIES ? setTimeout(again, TRY_AGAIN_MS) : undefined;
    window.addEventListener("online", again);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("online", again);
    };
  }, [tries, failed]);
  return {
    /** For the image's key, because a failed one never loads again by itself. */
    tries,
    onSpare,
    /** Neither would load the first time, so the stand-in stays until one does. */
    gone: failed || tries > 1,
    onError: () => setNow(onSpare ? { tries, failed: true } : { tries: tries + 1, failed: false }),
  };
}

export function Photo({
  name,
  alt,
  sizes,
  width,
  height,
}: {
  name: string;
  alt: string;
  sizes: string;
  width: number;
  height: number;
}) {
  const [here, setHere] = useState(false);
  const { tries, onSpare, gone, onError } = useTries();
  return (
    <img
      key={tries}
      className={here ? "photo" : gone ? "photo gone" : "photo coming"}
      loading="lazy"
      sizes={sizes}
      srcSet={onSpare ? undefined : allWidths(name)}
      src={onSpare ? spare(name) : smallest(name)}
      width={width}
      height={height}
      alt={alt}
      onLoad={() => setHere(true)}
      onError={onError}
    />
  );
}

/** One scene in grass and in snow. Only the one that's showing loads, and the other fades in over it. */
export function Scene({
  plain,
  snowy,
  ...rest
}: { plain: string; snowy: string } & Omit<ComponentProps<typeof Season>, "name" | "now">) {
  const [holiday] = useHoliday();
  const now = holiday ? snowy : plain;
  const [asked, setAsked] = useState([now]);
  if (!asked.includes(now)) setAsked([...asked, now]);
  return asked.map((name) => <Season key={name} name={name} now={name === now} {...rest} />);
}

function Season({
  name,
  now,
  tall = false,
  alt,
  sizes,
  width,
  height,
  lazy = false,
  onLoad,
  onGone,
}: {
  name: string;
  now: boolean;
  /** Phones held upright get a taller photo. */
  tall?: boolean;
  alt: string;
  sizes: string;
  width: number;
  height: number;
  lazy?: boolean;
  onLoad?: () => void;
  /** Neither the photo nor its spare would load. */
  onGone?: () => void;
}) {
  const [here, setHere] = useState(false);
  const { tries, onSpare, gone, onError } = useTries();
  useEffect(() => {
    if (gone) onGone?.();
  }, [gone, onGone]);
  const tallName = name.replace("square", "square-tall");
  return (
    <picture key={tries} className={`scene${now ? " now" : ""}${here ? " here" : ""}`}>
      {tall && (
        <source
          media="(max-width: 560px)"
          sizes="108vw"
          srcSet={onSpare ? spare(tallName) : allWidths(tallName)}
          width="1080"
          height="2039"
        />
      )}
      <img
        loading={lazy ? "lazy" : "eager"}
        fetchPriority={lazy ? "auto" : "high"}
        sizes={sizes}
        srcSet={onSpare ? undefined : allWidths(name)}
        src={onSpare ? spare(name) : smallest(name)}
        width={width}
        height={height}
        alt={now ? alt : ""}
        onLoad={() => {
          setHere(true);
          onLoad?.();
        }}
        onError={onError}
      />
    </picture>
  );
}
