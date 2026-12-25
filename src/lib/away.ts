// Notices when someone leaves for another app or tab, so a mic never listens with nobody looking.

/** Turning the phone or a quick notification hides the page for less than this. */
const AWAY_MS = 2000;

/** Runs `then` once, after the page has been hidden that long. Gives back a way to stop looking. */
export function whenAway(then: () => void) {
  let left: number | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const stop = () => {
    clearTimeout(timer);
    document.removeEventListener("visibilitychange", look);
  };
  // Some phones freeze a hidden page, so coming back checks how long it was too.
  function look() {
    clearTimeout(timer);
    if (left !== undefined && Date.now() - left >= AWAY_MS) {
      stop();
      return then();
    }
    left = document.hidden ? (left ?? Date.now()) : undefined;
    if (document.hidden) timer = setTimeout(look, AWAY_MS + 20);
  }
  document.addEventListener("visibilitychange", look);
  look();
  return stop;
}
