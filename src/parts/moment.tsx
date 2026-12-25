// The words, color and buttons for wherever someone is in their turn. The phone,
// the sidebar page and the panel beside the big screen all draw the same moment.
import type { ReactNode } from "react";
import { CAN_TALK } from "../canTalk";
import type { TextSize } from "../textSize";
import { check } from "../useCheck";
import { hasFloor, type Turn } from "../useTurn";
import { linesFor, nth, WORDS, type Lines } from "../words";
import { Button } from "./Button";
import { Clock } from "./Clock";
import { NameField, Picks, QuestionField } from "./Fields";
import { LineList } from "./LineList";
import { Icon, type IconName } from "./Icon";
import { Countdown, Listening } from "./Listening";
import type { Tone } from "./Screen";
import { Stage } from "./Stage";
import { troubleMoment } from "./trouble";

export type Moment = {
  says: Lines;
  tone?: Tone;
  head?: ReactNode;
  clock?: ReactNode;
  body?: ReactNode;
  buttons?: ReactNode;
};

/** Where it's drawn: a whole phone, a page beside the sidebar, or the panel beside the stage. */
export type Where = "phone" | "page" | "panel";

export function momentOf(turn: Turn, where: Where, size?: TextSize): Moment {
  const { phone, buttons, stage } = WORDS;
  const { view, hand, busy } = turn;
  const place = hand?.place ?? 1;
  const name = view.name ?? "";
  const button = (
    fixed: string,
    label: string,
    act: () => void,
    { main = false, icon, off = false }: { main?: boolean; icon?: IconName; off?: boolean } = {},
  ) => (
    <Button name={fixed} main={main} icon={icon} disabled={busy || off} onClick={act}>
      {label}
    </Button>
  );
  // Beside the stage, raising a hand goes straight to typing when nobody's ahead.
  const panel = where === "panel";
  const typeIt = (main = true) =>
    !CAN_TALK ? (
      button("type", buttons.typeIt, turn.raiseAndType, { main })
    ) : (
      <>
        {button("talk", buttons.startTalking, turn.raiseAndTalk, { main, icon: "mic" })}
        {main && button("type", buttons.typeInstead, turn.raiseAndType)}
      </>
    );
  const raiseHere = CAN_TALK ? turn.joinLine : turn.raiseAndType;
  const raise = (main = true) =>
    button("raise", buttons.raiseMyHand, panel ? raiseHere : turn.raise, {
      main,
      icon: "hand",
    });
  const leave = button("leave-line", buttons.leaveTheLine, turn.leave);
  const checkMic = CAN_TALK && !panel && (
    <Button name="check-mic" main={where === "phone"} icon="mic" onClick={() => void check.start()}>
      {buttons.checkMyMic}
    </Button>
  );
  const fix = turn.canFix && (
    <div className="pair">
      {button("edit", buttons.edit, turn.edit)}
      {button("take-down", buttons.takeDown, turn.takeDown)}
    </div>
  );
  const spot =
    where === "phone" ? (
      <div className="place" aria-hidden="true">
        {nth(place)}
      </div>
    ) : where === "page" ? (
      <LineList turn={turn} />
    ) : null;

  if (turn.refused) return refusedMoment(turn, where);

  switch (turn.now) {
    case "name":
      if (panel) return { says: WORDS.app.nowYouTry, buttons: typeIt() };
      return {
        says: where === "page" ? { title: phone.joined.title } : phone.joined,
        head: turn.room.title,
        body: <NameField turn={turn} labeled={where === "page"} onDone={turn.joinLine} />,
        buttons: button("raise", buttons.raiseMyHand, turn.joinLine, {
          main: true,
          icon: "hand",
          off: !turn.canRaise,
        }),
      };
    case "line":
      return { says: phone.inLine(place), tone: "blue", body: spot, buttons: <>{checkMic}{leave}{fix}</> };
    case "next":
      return { says: phone.next, tone: "pink", body: spot, buttons: <>{checkMic}{leave}{fix}</> };
    case "up":
      return {
        says: { title: phone.up, line: phone.tapToStart },
        tone: "pink",
        clock: <Clock endsAt={view.endsAt} total={20} says={phone.seconds} />,
        body: CAN_TALK && where === "phone" && (
          // The button under it does the same, so this one's only for thumbs.
          <button type="button" className="mic-circle" tabIndex={-1} aria-hidden="true" onClick={turn.talk}>
            <Icon name="mic" />
          </button>
        ),
        buttons: (
          <>
            {CAN_TALK && button("talk", buttons.startTalking, turn.talk, { main: true, icon: "mic" })}
            {button("type", CAN_TALK ? buttons.typeInstead : buttons.typeIt, turn.type, { main: !CAN_TALK })}
            {button("not-now", buttons.notNow, turn.leave)}
          </>
        ),
      };
    case "typing":
      return {
        says: {
          title: phone.typing,
          line: panel && !turn.name.trim() ? phone.noNameNeeded : undefined,
        },
        clock: <Clock endsAt={view.endsAt} total={60} says={phone.secondsLeft} before={phone.clockWaits} />,
        body: <QuestionField turn={turn} />,
        buttons: (
          <>
            {button("put-up", buttons.putItUp, turn.putUp, { main: true, off: !turn.canPutUp })}
            {CAN_TALK && !turn.text && button("talk", buttons.talkInstead, turn.talk, { icon: "mic" })}
          </>
        ),
      };
    case "opening":
      return {
        says: phone.ready,
        tone: "pink",
        clock: <Clock endsAt={view.endsAt} total={20} says={phone.seconds} />,
        buttons: button("type", buttons.typeInstead, turn.type),
      };
    case "listening":
      return {
        says: { title: view.nudge ? stage.nudge : phone.listening.title },
        tone: "night",
        clock: <Countdown endsAt={view.endsAt} over={turn.mic.is === "closing"} />,
        body: <Listening turn={turn} />,
        buttons: button("done", buttons.imDone, () => void turn.finish(), {
          main: true,
          icon: "stop",
          off: turn.mic.is === "closing",
        }),
      };
    case "no-mic":
      return troubleMoment(turn, where);
    case "sent":
      return { says: { title: phone.roomSees, line: phone.allOfIt }, head: phone.onScreen, body: <Picks turn={turn} /> };
    case "editing":
      return {
        says: phone.editing,
        body: <QuestionField turn={turn} />,
        buttons: (
          <>
            {button("put-up", buttons.putItUp, turn.putUp, { main: true, off: !turn.canPutUp })}
            {button("keep-old", buttons.keepOld, turn.keepOld)}
          </>
        ),
      };
    case "off":
    case "down":
      return {
        says: turn.now === "off" ? phone.off : phone.down,
        buttons: panel ? (
          typeIt()
        ) : (
          <>
            {raise()}
            {view.stage !== "empty" && button("read-along", buttons.readAlong, turn.putAway)}
          </>
        ),
      };
    case "picking":
      return {
        says: phone.noQuestion,
        clock: <Clock endsAt={view.endsAt} total={10} says={phone.seconds} />,
        body: <Picks turn={turn} />,
        buttons: (
          <>
            {button("ask-again", buttons.askAgain, turn.askAgain, { main: true, icon: CAN_TALK ? "mic" : undefined })}
            {button("skip", buttons.skip, turn.skip)}
          </>
        ),
      };
    case "sees":
      return {
        says:
          turn.sentences.length > 1
            ? { title: phone.keptOne, line: phone.wrongLine }
            : { title: phone.roomSees },
        head: phone.onScreen,
        body: <Picks turn={turn} />,
        buttons: panel ? (
          <>
            {button("ask-another", buttons.askAnother, raiseHere, { main: true })}
            {fix}
          </>
        ) : (
          <>
            {button("looks-good", buttons.looksGood, turn.putAway, { main: true })}
            {button("ask-another", buttons.askAnother, turn.raise)}
            {fix}
          </>
        ),
      };
    case "along":
      if (panel) return { says: WORDS.app.nowYouTry, buttons: typeIt() };
      return {
        says: { title: phone.along },
        tone: "ice",
        body: (
          <Stage
            view={view}
            code={turn.room.code}
            sample={turn.room.kind === "sample"}
            mini={where === "phone"}
            size={size}
          />
        ),
        buttons: (
          <>
            {raise()}
            {fix}
          </>
        ),
      };
    case "question":
      return {
        says: panel
          ? phone.same
          : { title: view.question ?? "", line: `${phone.same.title} ${phone.same.line}` },
        tone: "cobalt",
        head: (
          <>
            <span>{name}</span>
            {hand?.state === "waiting" && <span>{phone.inLine(place).title}</span>}
          </>
        ),
        buttons: (
          <>
            {button("same", buttons.sameQuestion, turn.same, { main: true })}
            {hand?.state === "waiting" ? leave : panel ? typeIt(false) : raise(false)}
          </>
        ),
      };
    case "counted": {
      const waiting = hand?.state === "waiting";
      return {
        says: {
          title: phone.counted,
          line: `${stage.same(view.shared)}.${waiting ? ` ${phone.keptSpot}` : ""}`,
        },
        tone: "pine",
        head: <Icon name="check" />,
        buttons: waiting ? (
          <>
            {button("stay", buttons.stayInLine, turn.putAway, { main: true })}
            {leave}
          </>
        ) : panel ? (
          typeIt()
        ) : (
          raise()
        ),
      };
    }
    case "missed":
      // Alone beside the sample, there's nobody we moved on to.
      if (panel && view.stage === "empty" && !turn.text) return { says: WORDS.app.nowYouTry, buttons: typeIt() };
      return {
        says: { ...phone.missed, line: turn.text ? phone.missed.saved : phone.missed.line },
        buttons: raise(),
      };
    case "skipped":
      return { says: phone.skipped, buttons: raise() };
    case "cleared":
      return {
        says: { ...phone.cleared, line: turn.text ? phone.cleared.saved : phone.cleared.line },
        // What they just sent takes a moment to finish. Then the button's back.
        buttons:
          hand?.state !== "talking" &&
          (hasFloor(hand)
            ? button("raise", buttons.raiseMyHand, turn.startOver, { main: true, icon: "hand" })
            : raise()),
      };
  }
}

function refusedMoment(turn: Turn, where: Where): Moment {
  const { code } = turn.refused!;
  const says = linesFor(code) ?? WORDS.broke;
  const raise = (name: string, label: string) => (
    <Button
      name={name}
      main
      disabled={turn.busy}
      onClick={where === "panel" && !CAN_TALK ? turn.raiseAndType : turn.joinLine}
    >
      {label}
    </Button>
  );
  switch (code) {
    case "line_full":
    case "many_hands":
      return {
        says,
        buttons: (
          <>
            {raise("try-again", WORDS.buttons.tryAgain)}
            <Button name="read-along" onClick={turn.putAway}>
              {WORDS.buttons.readAlong}
            </Button>
          </>
        ),
      };
    case "not_your_turn":
      return { says, buttons: raise("raise", WORDS.buttons.raiseMyHand) };
    default:
      return {
        says,
        buttons: (
          <Button name="reload" main onClick={() => window.location.reload()}>
            {WORDS.buttons.reload}
          </Button>
        ),
      };
  }
}
