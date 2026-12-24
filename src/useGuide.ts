// The first-visit guide beside the big screen: when it shows, and which card it's on.
import { useEffect, useState } from "react";
import { keep, useKept } from "./keep";

const GUIDE = "guide";
const SEEN = "seen";
const LAST = 2;

/** From Settings. Each time is a new time, so it starts over even when it's already open. */
export const showGuide = () => keep(GUIDE, String(Date.now()));
const seen = () => keep(GUIDE, SEEN);

export function useGuide({
  playing,
  landed,
  busy,
  replay,
}: {
  /** The sample neighbor has the stage. */
  playing: boolean;
  /** Only the neighbor's question is left. */
  landed: boolean;
  /** This person is in line or in their turn. */
  busy: boolean;
  /** Starts the neighbor from the top. */
  replay: () => void;
}) {
  const kept = useKept(GUIDE);
  const [was, setWas] = useState(kept);
  const [open, setOpen] = useState(kept !== SEEN);
  const [card, setCard] = useState(0);
  if (kept !== was) {
    setWas(kept);
    if (kept !== SEEN) {
      setOpen(true);
      setCard(0);
      replay();
    }
  }
  if (open && busy) setOpen(false);

  // A first visit waits for the sample. Asking for it in Settings doesn't.
  const on = open && !busy && (playing || kept !== null);
  useEffect(() => {
    if (!on || card === LAST) return;
    // Without a neighbor to follow, the cards move on by themselves.
    const wait = card > 0 ? 3600 : landed ? 0 : playing ? 20_000 : 5000;
    const timer = setTimeout(() => setCard(card + 1), wait);
    return () => clearTimeout(timer);
  }, [on, card, landed, playing]);

  const done = busy || (on && card === LAST);
  useEffect(() => {
    if (done) seen();
  }, [done]);

  const close = () => {
    seen();
    setOpen(false);
  };
  return { on, card, close };
}
