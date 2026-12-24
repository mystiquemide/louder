// The ring that closes as time runs out.
import { useSecondsLeft } from "../clock";

export function Ring({ endsAt, total }: { endsAt: number | null; total: number }) {
  const left = useSecondsLeft(endsAt, total);
  return (
    <svg className="ring" viewBox="0 0 40 40" aria-hidden="true">
      <circle cx="20" cy="20" r="15.9" />
      <circle
        cx="20"
        cy="20"
        r="15.9"
        pathLength="100"
        style={{ strokeDashoffset: 100 - (left / total) * 100 }}
      />
    </svg>
  );
}
