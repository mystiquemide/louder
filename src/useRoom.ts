// One room by its code: still loading, not there, open, or over.
import { useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useState } from "react";
import { api } from "../convex/_generated/api";
import { usePassed } from "./clock";

export type Room = NonNullable<FunctionReturnType<typeof api.rooms.open>>;
export type RoomNow =
  | { is: "loading"; room?: undefined }
  | { is: "none"; room?: undefined }
  | { is: "open" | "over"; room: Room };

export function useRoom(code: string | null): RoomNow {
  const room = useQuery(api.rooms.open, code ? { code } : "skip");
  // Remembered, so a room that ends while we watch isn't taken for a wrong code.
  const [last, setLast] = useState<Room>();
  if (room && room !== last) setLast(room);
  const seen = last?.code === code ? last : undefined;
  const over = usePassed(seen?.expiresAt);
  if (seen && (over || room === null)) return { is: "over", room: seen };
  if (room === undefined) return { is: "loading" };
  return room ? { is: "open", room } : { is: "none" };
}
