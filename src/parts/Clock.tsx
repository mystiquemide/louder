// The ring, and the seconds in words.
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
      <span>{says(left)}</span>
    </>
  );
}
