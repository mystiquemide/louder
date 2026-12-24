// Photos on the front page, each in a few widths. A soft block holds the space until one lands.
import { useState } from "react";
import { useHoliday } from "../holiday";
import { allWidths, smallest } from "./widths";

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
  return (
    <img
      className={here ? "photo" : "photo coming"}
      loading="lazy"
      sizes={sizes}
      srcSet={allWidths(name)}
      src={smallest(name)}
      width={width}
      height={height}
      alt={alt}
      onLoad={() => setHere(true)}
    />
  );
}

/** One scene in grass and in snow. Only the one that's showing loads, and the other fades in over it. */
export function Scene({
  plain,
  snowy,
  tall = false,
  alt,
  sizes,
  width,
  height,
  lazy = false,
  onLoad,
}: {
  plain: string;
  snowy: string;
  /** Phones held upright get a taller photo. */
  tall?: boolean;
  alt: string;
  sizes: string;
  width: number;
  height: number;
  lazy?: boolean;
  onLoad?: () => void;
}) {
  const [holiday] = useHoliday();
  const now = holiday ? snowy : plain;
  const [asked, setAsked] = useState([now]);
  if (!asked.includes(now)) setAsked([...asked, now]);
  const [here, setHere] = useState<string[]>([]);
  return asked.map((name) => (
    <picture
      key={name}
      className={`scene${name === now ? " now" : ""}${here.includes(name) ? " here" : ""}`}
    >
      {tall && (
        <source
          media="(max-width: 560px)"
          sizes="108vw"
          srcSet={allWidths(name.replace("square", "square-tall"))}
          width="1080"
          height="2039"
        />
      )}
      <img
        loading={lazy ? "lazy" : "eager"}
        fetchPriority={lazy ? "auto" : "high"}
        sizes={sizes}
        srcSet={allWidths(name)}
        src={smallest(name)}
        width={width}
        height={height}
        alt={name === now ? alt : ""}
        onLoad={() => {
          setHere((was) => [...was, name]);
          onLoad?.();
        }}
        onError={onLoad}
      />
    </picture>
  ));
}
