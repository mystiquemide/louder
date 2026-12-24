// The code people scan, which opens the room on their phone.
import { useMemo } from "react";
import { encode } from "uqr";
import { WORDS } from "../words";

export function Qr({ code }: { code: string }) {
  const { size, path } = useMemo(() => {
    const url = `${window.location.origin}/r/${code}`;
    const { size, data } = encode(url, { ecc: "M", border: 2 });
    const path = data
      .flatMap((row, y) => row.map((dark, x) => (dark ? `M${x} ${y}h1v1h-1z` : "")))
      .join("");
    return { size, path };
  }, [code]);
  return (
    <svg
      className="qr"
      viewBox={`0 0 ${size} ${size}`}
      shapeRendering="crispEdges"
      role="img"
      aria-label={WORDS.codeToScan}
    >
      <path fill="#fff" d={`M0 0h${size}v${size}H0z`} />
      <path style={{ fill: "var(--ink)" }} d={path} />
    </svg>
  );
}
