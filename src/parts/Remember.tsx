// While the host has the app open, keeps this browser's copy of their open events up to date.
import { useQuery } from "convex/react";
import { useEffect } from "react";
import { api } from "../../convex/_generated/api";
import { changeMyEvent, useMyEvents, type MyEvent } from "../myEvents";
import { smallCopy } from "../shrink";

export function Remember() {
  return useMyEvents().open.map((event) => <One key={event.id} event={event} />);
}

function One({ event: { id, code, hostKey, pictureFrom } }: { event: MyEvent }) {
  const room = useQuery(api.rooms.open, { code });
  // Everything that went up, so coming back later catches up on what was missed.
  const questions = useQuery(api.words.allAsked, { code, hostKey });
  useEffect(() => {
    if (room?.over) changeMyEvent(id, { over: true });
    else if (room) changeMyEvent(id, { title: room.title, closesAt: room.expiresAt });
  }, [id, room]);
  useEffect(() => {
    if (questions) changeMyEvent(id, { questions });
  }, [id, questions]);

  const open = room && !room.over;
  const picture = open ? room.picture : undefined;
  const from = picture ? `${picture.small} ${picture.frame.x} ${picture.frame.y}` : undefined;
  useEffect(() => {
    if (!open || from === pictureFrom) return;
    if (!from) return changeMyEvent(id, { picture: undefined, pictureFrom: undefined });
    let wanted = true;
    const [src, x, y] = from.split(" ");
    smallCopy(src, Number(x), Number(y)).then(
      (picture) => wanted && changeMyEvent(id, { picture, pictureFrom: from }),
      // It gets the blue tile, and another try next time.
      () => {},
    );
    return () => {
      wanted = false;
    };
  }, [id, open, from, pictureFrom]);
  return null;
}
