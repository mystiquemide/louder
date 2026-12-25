// Movie night in the town square: the crowd, the outdoor screen, and four neighbors with the same question.
import { useCallback, useEffect, useRef, useState } from "react";
import { useHoliday } from "../holiday";
import { useOnScreen } from "../onScreen";
import { useSample } from "../useSample";
import { Scene } from "./Photo";
import { Preview } from "./Preview";
import { allWidths, smallest } from "./widths";

const SIZES = "(max-width: 1100px) max(900px, min(125vw, 240vh)), max(100vw, min(112vw, 240vh))";

export function Square() {
  const square = useRef<HTMLDivElement>(null);
  const [page, setPage] = useState("stage");
  const [photo, setPhoto] = useState(false);
  const [gone, setGone] = useState(false);
  const [fonts, setFonts] = useState(false);
  useEffect(() => {
    document.fonts.ready.then(() => setFonts(true));
  }, []);
  const ready = (photo || gone) && fonts;
  const noPhoto = useCallback(() => setGone(true), []);
  const watching = useOnScreen(square, 0.1);
  const view = useSample(ready && watching && page === "stage", 0);
  return (
    <div className="town-square" ref={square}>
      {!photo && <i className={gone ? "bone ground still" : "bone ground"} aria-hidden="true" />}
      <Scene
        plain="square"
        snowy="square-snow"
        tall
        alt=""
        sizes={SIZES}
        width={2100}
        height={1317}
        onLoad={() => setPhoto(true)}
        onGone={noPhoto}
      />
      {photo && <Hands up={view.stage === "question" ? view.shared : 0} />}
      <Preview view={ready ? view : null} page={page} open={setPage} />
    </div>
  );
}

/** Each hand is the same photo of raised hands, uncovered from the shoulder up. */
function Hands({ up }: { up: number }) {
  const [holiday] = useHoliday();
  const end = holiday ? "-snow" : "";
  return (
    <div className="hands" aria-hidden="true">
      {[1, 2, 3, 4].map((one) => (
        <picture key={one} className={one <= up ? "up" : undefined}>
          <source media="(max-width: 560px)" srcSet={smallest(`hands-tall${end}`)} />
          <img
            sizes={SIZES}
            srcSet={allWidths(`hands${end}`)}
            src={smallest(`hands${end}`)}
            alt=""
          />
        </picture>
      ))}
    </div>
  );
}
