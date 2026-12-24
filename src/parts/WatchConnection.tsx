// Reports a connection to Convex that stays lost while the device itself is online.
import { useConvexConnectionState } from "convex/react";
import { useEffect } from "react";
import { useAfter } from "../clock";
import { send, sentry } from "../lib/report";

export function WatchConnection() {
  const { isWebSocketConnected, hasEverConnected } = useConvexConnectionState();
  const lost = hasEverConnected && !isWebSocketConnected;
  const forGood = useAfter(30, lost);
  useEffect(() => {
    // Fetched while the connection's still fine, because it can't be later.
    if (hasEverConnected) void sentry().catch(() => {});
  }, [hasEverConnected]);
  useEffect(() => {
    if (forGood && navigator.onLine) void send("Connection to Convex stays lost");
  }, [forGood]);
  return null;
}
