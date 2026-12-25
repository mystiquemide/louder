// Checking the mic: say anything, and the bars move. If they don't, the steps for turning it on.
import type { CheckNow } from "../lib/check";
import { isPhone } from "../micHelp";
import { check } from "../useCheck";
import { WORDS, type Lines } from "../words";
import { Button } from "./Button";
import { Bars } from "./Listening";
import { MicHelp } from "./MicHelp";
import type { Moment } from "./moment";

const { check: words, micHelp, noMic } = WORDS.phone;
const { buttons } = WORDS;

export const stillInLine = (place: number | null | undefined) => (place ? words.still(place) : undefined);

/** `place` is theirs in the line, if they're in one. `type` opens the typing box, where there's one to open. */
export function checkMoment(
  now: CheckNow,
  { place, type }: { place?: number | null; type?: () => void },
): Moment {
  const still = stillInLine(place);
  if (now.is === "steps") {
    const says = why(now);
    const again = (main: boolean) => (
      <Button name="check-again" main={main} icon="mic" onClick={() => void check.start()}>
        {buttons.checkAgain}
      </Button>
    );
    return {
      says: {
        title: says?.title ?? micHelp.title,
        line: [still, says?.line ?? (place ? words.canType : undefined)].filter(Boolean).join(" ") || undefined,
      },
      body: !says && <MicHelp onTurnedOn={check.close} />,
      buttons:
        type && !place ? (
          <>
            <Button
              name="type"
              main
              onClick={() => {
                check.close();
                type();
              }}
            >
              {buttons.typeIt}
            </Button>
            {again(false)}
          </>
        ) : (
          <>
            {again(true)}
            <Button name="back-to-line" onClick={check.close}>
              {place ? buttons.backToLine : buttons.done}
            </Button>
          </>
        ),
    };
  }
  const heard = now.is === "heard";
  return {
    says: { title: heard ? words.heard.title : words.title },
    tone: "night",
    body: (
      <>
        <div className="caption check" aria-live="polite">
          <p>
            {heard ? words.heard.line : isPhone() ? words.onlyPhone : words.onlyDevice}
            {still && <small>{still}</small>}
          </p>
        </div>
        <Bars loudness={check.loudness} />
      </>
    ),
    buttons: (
      <>
        <Button name="check-done" main onClick={check.close}>
          {buttons.done}
        </Button>
        <Button name="not-moving" onClick={check.notMoving}>
          {buttons.notMoving}
        </Button>
      </>
    ),
  };
}

/** Some troubles have nothing to do with a setting, so the steps wouldn't help. */
function why({ trouble }: CheckNow): Lines | undefined {
  switch (trouble) {
    case "no_mic":
      return noMic.none;
    case "in_use":
      return { title: noMic.inUse.title, line: words.closeOther };
    case "inside_app":
      return noMic.insideApp;
    case "old_browser":
      return noMic.oldBrowser;
  }
}
