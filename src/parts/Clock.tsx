// The ring, and the seconds in words. Out loud they come at 30 and at 10, not every second.
import { useSecondsLeft } from "../clock";
import { Ring } from "./Ring";

export function Clock({
  endsAt,
  total,
  says,
}: {
  endsAt: number | null;
  total: number;
  says: (left: number) => string;
}) {
  const left = Math.ceil(useSecondsLeft(endsAt, total));
  return (
    <>
      <Ring endsAt={endsAt} total={total} />
      <span aria-hidden="true">{says(left)}</span>
      <OutLoud left={left} total={total} says={says} />
    </>
  );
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
