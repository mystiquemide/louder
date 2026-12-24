// The people in line: who has the floor, who's next, and where you are.
import type { Turn } from "../useTurn";
import { onFloor, type Row } from "./rows";
import { WORDS } from "../words";

export function Rows({ rows }: { rows: Row[] }) {
  return (
    <ul className="rows">
      {rows.map(({ name, says }, i) => (
        <li key={i}>
          <span aria-hidden="true">{Array.from(name.replace(/^A /, ""))[0]?.toUpperCase()}</span>
          <span>{name}</span>
          <small>{says}</small>
        </li>
      ))}
    </ul>
  );
}

export function LineList({ turn }: { turn: Turn }) {
  const place = turn.hand?.place ?? 1;
  const rows = onFloor(turn.view, turn.onStage);
  if (place > 1) rows.push({ name: turn.line.next[0] ?? "", says: WORDS.app.next });
  rows.push({
    name: WORDS.you,
    says: place === 1 ? WORDS.app.next : WORDS.app.placeInLine(place + 1),
  });
  return <Rows rows={rows} />;
}
