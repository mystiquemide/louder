// Two small things about tabs: only one holds your place in line, and we notice when you come back.
import { useEffect, useState } from "react";

/** True when another tab in this browser already has this place in line. `take` brings it here. */
export function useElsewhere(name: string, on: boolean) {
  const [elsewhere, setElsewhere] = useState(false);
  const [taken, setTaken] = useState(0);
  useEffect(() => {
    if (!on || !navigator.locks) return;
    let here = true;
    let letGo = () => {};
    const stop = new AbortController();
    const hold = () => {
      if (!here) return;
      clearTimeout(timer);
      setElsewhere(false);
      return new Promise<void>((done) => (letGo = done));
    };
    // If the other tab closes, the wait ends and this one carries on.
    const wait = () => {
      navigator.locks.request(name, { signal: stop.signal }, hold).catch(lost);
    };
    const lost = () => {
      if (!here) return;
      setElsewhere(true);
      wait();
    };
    const timer = setTimeout(() => setElsewhere(true), 400);
    if (taken) navigator.locks.request(name, { steal: true }, hold).catch(lost);
    else wait();
    return () => {
      here = false;
      clearTimeout(timer);
      stop.abort();
      letGo();
      setElsewhere(false);
    };
  }, [name, on, taken]);
  return [elsewhere, () => setTaken((count) => count + 1)] as const;
}

/** True for a few seconds after the phone was locked or the page was hidden for a while. */
export function useWelcomeBack() {
  const [back, setBack] = useState(false);
  useEffect(() => {
    let left = Date.now();
    let timer: ReturnType<typeof setTimeout>;
    const look = () => {
      if (document.hidden) {
        left = Date.now();
      } else if (Date.now() - left > 5000) {
        setBack(true);
        clearTimeout(timer);
        timer = setTimeout(() => setBack(false), 5000);
      }
    };
    document.addEventListener("visibilitychange", look);
    return () => {
      document.removeEventListener("visibilitychange", look);
      clearTimeout(timer);
    };
  }, []);
  return back;
}
