// Notices when someone turns the mic on in their browser's settings.
import { useEffect, useEffectEvent } from "react";

const LOOK_AGAIN_MS = 1000;

/** Not every browser says, so there's always a button too. */
export function useMicTurnedOn(then: () => void) {
  const on = useEffectEvent(then);
  useEffect(() => {
    let was: PermissionState | undefined;
    let here = true;
    const look = async () => {
      try {
        const { state } = await navigator.permissions.query({ name: "microphone" });
        if (here && was && was !== "granted" && state === "granted") on();
        was = state;
      } catch {
        // This one won't say.
      }
    };
    void look();
    const timer = setInterval(look, LOOK_AGAIN_MS);
    return () => {
      here = false;
      clearInterval(timer);
    };
  }, []);
}
