// The mic won't work, so what happened and what to do instead. Typing is always one tap away.
import { go } from "../path";
import type { Turn } from "../useTurn";
import { WORDS } from "../words";
import { Button } from "./Button";
import { Clock, FreeIn } from "./Clock";
import { CopyLink } from "./CopyLink";
import { MicHelp } from "./MicHelp";
import type { Moment, Where } from "./moment";

const { noMic, micHelp, secondsLeft } = WORDS.phone;
const { buttons } = WORDS;

export function troubleMoment(turn: Turn, where: Where): Moment {
  const { trouble, until, words } = turn.mic;
  const { endsAt } = turn.view;
  const type = (main = true, label = buttons.typeIt) => (
    <Button name="type" main={main} disabled={turn.busy} onClick={turn.type}>
      {label}
    </Button>
  );
  const again = (main = false) => (
    <Button name="try-again" main={main} icon={main ? "mic" : undefined} disabled={turn.busy} onClick={turn.talk}>
      {buttons.tryAgain}
    </Button>
  );
  const sample = (
    <Button
      name="watch-sample"
      disabled={turn.busy}
      onClick={() => {
        turn.leave();
        go("/app");
      }}
    >
      {buttons.watchTheSample}
    </Button>
  );
  const typeOrAgain = (
    <>
      {type()}
      {again()}
    </>
  );
  // The turn is still theirs, so they see how long they have.
  const clock = <Clock endsAt={endsAt} total={turn.hand?.state === "talking" ? 30 : 20} says={secondsLeft} />;

  switch (trouble) {
    case "blocked":
      // A computer has room for the steps right away.
      if (turn.seesMicHelp) {
        return {
          clock,
          says: { title: micHelp.title },
          body: <MicHelp onTurnedOn={turn.micTurnedOn} />,
          buttons: typeOrAgain,
        };
      }
      return {
        clock,
        says: noMic.blocked,
        buttons: (
          <>
            {type()}
            <Button name="show-me-how" onClick={turn.showMicHelp}>
              {buttons.showMeHow}
            </Button>
          </>
        ),
      };
    case "in_use":
      return { clock, says: noMic.inUse, buttons: typeOrAgain };
    case "no_mic": {
      // The code is only beside them on a wide screen.
      const { title, line, scan } = noMic.none;
      return { clock, says: { title, line: where === "panel" && window.innerWidth >= 760 ? scan : line }, buttons: typeOrAgain };
    }
    case "inside_app":
      return {
        clock,
        says: noMic.insideApp,
        buttons: (
          <>
            {type()}
            <CopyLink link={`${window.location.origin}/r/${turn.room.code}`} />
          </>
        ),
      };
    case "old_browser":
      return { clock, says: noMic.oldBrowser, buttons: type() };
    case "nothing_heard":
      return {
        clock,
        says: noMic.nothingHeard,
        buttons: (
          <>
            {again(true)}
            {type(false, buttons.typeInstead)}
          </>
        ),
      };
    case "busy": {
      const { title, tooLong } = noMic.busy;
      const inTime = until !== undefined && endsAt !== null && until < endsAt;
      return {
        clock,
        says: { title, line: inTime ? undefined : tooLong },
        body: inTime && <FreeIn until={until} />,
        buttons: (
          <>
            {type(true, buttons.typeNow)}
            {sample}
          </>
        ),
      };
    }
    case "two_goes":
      return { clock, says: noMic.twoGoes, buttons: type() };
    case "done_today": {
      const { title, line } = noMic.doneToday;
      return {
        clock,
        says: { title, line: until === undefined ? noMic.busy.tooLong : line(clockTime(until)) },
        buttons: (
          <>
            {type()}
            {sample}
          </>
        ),
      };
    }
    case "left":
      return {
        clock,
        says: words.length > 0 ? noMic.left : { title: noMic.left.title },
        buttons: (
          <>
            {again(true)}
            {type(false, buttons.typeInstead)}
          </>
        ),
      };
    case "offline":
      return {
        clock,
        says: words.length > 0 ? noMic.offline : WORDS.offline,
        buttons: type(true, buttons.typeInstead),
      };
    default:
      return { clock, says: noMic.noAnswer, buttons: typeOrAgain };
  }
}

/** 7 PM, or 5:30 AM where the hour isn't a whole one, by the clock where they are. */
function clockTime(at: number) {
  const time = new Date(at);
  const minute = time.getMinutes() === 0 ? undefined : "2-digit";
  // The space never breaks, so PM stays beside its number.
  return time.toLocaleTimeString("en-US", { hour: "numeric", minute }).replace(/\s/, "\u00a0");
}
