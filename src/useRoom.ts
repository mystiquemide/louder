// One room by its code: still loading, not there, open, or over.
import { useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useState } from "react";
import { api } from "../convex/_generated/api";
import { usePassed } from "./clock";

export type Room = NonNullable<FunctionReturnType<typeof api.rooms.open>>;
export type RoomNow =
  | { is: "loading"; room?: undefined; already?: undefined }
  | { is: "none"; room?: undefined; already?: undefined }
  | { is: "open"; room: Room; already?: undefined }
  /** `already` when it had ended before we came. */
  | { is: "over"; room: Room; already: boolean };

export function useRoom(code: string | null): RoomNow {
  const room = useQuery(api.rooms.open, code ? { code } : "skip");
  // Remembered, so a room that ends while we watch isn't taken for a wrong code.
  const [last, setLast] = useState<Room>();
  const seen = last?.code === code ? last : undefined;
  if (room && room !== last && !(room.over && seen)) setLast(room);
  const over = usePassed(seen?.expiresAt);
  if (seen && (over || room === null || room?.over)) {
    return { is: "over", room: seen, already: seen.over };
  }
  if (room === undefined || room?.over) return { is: "loading" };
  return room ? { is: "open", room } : { is: "none" };
}
