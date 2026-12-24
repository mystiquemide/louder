// Movie night in the town square: the crowd, and the outdoor screen.
import { useState } from "react";
import { Scene } from "./Photo";

const SIZES = "(max-width: 1100px) max(900px, min(125vw, 240vh)), max(100vw, min(112vw, 240vh))";

export function Square() {
  const [photo, setPhoto] = useState(false);
  return (
    <div className="square">
      {!photo && <i className="bone ground" aria-hidden="true" />}
      <Scene
        plain="square"
        snowy="square-snow"
        tall
        alt=""
        sizes={SIZES}
        width={2100}
        height={1317}
        onLoad={() => setPhoto(true)}
      />
      <div className="board" />
    </div>
  );
}
