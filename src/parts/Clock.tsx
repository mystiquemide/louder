// The ring, and the seconds in words. Out loud they come at 30 and at 10, not every second.
import { useSecondsLeft } from "../clock";
import { WORDS } from "../words";
import { Ring } from "./Ring";

export function Clock({
  endsAt,
  total,
  says,
  before,
}: {
  endsAt: number | null;
  total: number;
  says: (left: number) => string;
  /** What it says until it starts, while there's more than `total` to go. */
  before?: string;
}) {
  const all = Math.ceil(useSecondsLeft(endsAt, Infinity));
  const left = Math.min(all, total);
  if (before && all > total) return <span>{before}</span>;
  return (
    <>
      <Ring endsAt={endsAt} total={total} />
      <span aria-hidden="true">{says(left)}</span>
      <OutLoud left={left} total={total} says={says} />
    </>
  );
}

/** Counts down on its own, so nobody has it read out every second. */
export function FreeIn({ until }: { until: number }) {
  const left = Math.ceil(useSecondsLeft(until, Infinity));
  return <p>{WORDS.phone.noMic.busy.line(Math.max(1, left))}</p>;
}

/** For someone listening to the page. */
export function OutLoud({
  left,
  total,
  says,
}: {
  left: number;
  total: number;
  says: (left: number) => string;
}) {
  const mark = left <= 10 ? 10 : left <= 30 ? Math.min(30, total) : 0;
  return (
    <span className="unseen" aria-live="polite">
      {mark > 0 && says(mark)}
    </span>
  );
}
