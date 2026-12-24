// One room by its code: still loading, not there, open, or over.
import { useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useState } from "react";
import { api } from "../convex/_generated/api";
import { usePassed } from "./clock";

export type Room = NonNullable<FunctionReturnType<typeof api.rooms.open>>;
export type RoomNow =
  | { is: "loading" | "none"; room?: undefined }
  | { is: "open" | "over"; room: Room };

export function useRoom(code: string): RoomNow {
  const room = useQuery(api.rooms.open, { code });
  // Remembered, so a room that ends while we watch isn't taken for a wrong code.
  const [seen, setSeen] = useState<Room>();
  if (room && room !== seen) setSeen(room);
  const over = usePassed(seen?.expiresAt);
  if (seen && (over || room === null)) return { is: "over", room: seen };
  if (room === undefined) return { is: "loading" };
  return room ? { is: "open", room } : { is: "none" };
}
