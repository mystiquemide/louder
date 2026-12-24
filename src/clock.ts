// Time passing on screen. Convex only speaks up when data changes, so the screens keep their own clocks.
import { useEffect, useState, useSyncExternalStore } from "react";
import { useConvexConnectionState } from "convex/react";

/** True from the moment `at` goes by. Also looks again when a sleeping phone wakes up. */
export function usePassed(at: number | undefined) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (at === undefined) return;
    const look = () => setNow(Date.now());
    const timer = setTimeout(look, Math.max(0, at - Date.now()) + 20);
    document.addEventListener("visibilitychange", look);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", look);
    };
  }, [at]);
  return at !== undefined && now >= at;
}

/** Seconds until `endsAt`, with fractions, four times a second. Never more than `most`. */
export function useSecondsLeft(endsAt: number | null, most: number) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (endsAt === null) return;
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, [endsAt]);
  if (endsAt === null) return 0;
  return Math.min(most, Math.max(0, (endsAt - now) / 1000));
}

/** True once `on` has been true for this many seconds in a row. */
export function useAfter(seconds: number, on: boolean) {
  const [late, setLate] = useState(false);
  useEffect(() => {
    if (!on) return;
    const timer = setTimeout(() => setLate(true), seconds * 1000);
    return () => {
      clearTimeout(timer);
      setLate(false);
    };
  }, [seconds, on]);
  return on && late;
}

/** True when this screen has lost touch with the room for 3 seconds, or the device says it's offline. */
export function useLost() {
  const { isWebSocketConnected, hasEverConnected } = useConvexConnectionState();
  const offline = useSyncExternalStore(
    (changed) => {
      window.addEventListener("online", changed);
      window.addEventListener("offline", changed);
      return () => {
        window.removeEventListener("online", changed);
        window.removeEventListener("offline", changed);
      };
    },
    () => !navigator.onLine,
  );
  const gone = useAfter(3, hasEverConnected && !isWebSocketConnected);
  const neverCame = useAfter(10, !hasEverConnected);
  return offline || gone || neverCame;
}

/** True while a color is changing to or from pink, which has to happen at once. Halfway to blue it's purple. */
export function useCut(color: string) {
  const [[was, is], set] = useState([color, color]);
  if (color !== is) set([is, color]);
  return was !== color && [was, color].includes("pink");
}

/** True when nobody has touched the mouse or the screen for 3 seconds. */
export function useStill() {
  const [moves, setMoves] = useState(0);
  const [still, setStill] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setStill(true), 3000);
    return () => clearTimeout(timer);
  }, [moves]);
  const moved = () => {
    setStill(false);
    setMoves((count) => count + 1);
  };
  return [still, moved] as const;
}
