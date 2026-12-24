// The words, color and buttons for wherever someone is in their turn. The phone,
// the sidebar page and the panel beside the big screen all draw the same moment.
import type { ReactNode } from "react";
import type { Turn } from "../useTurn";
import { linesFor, nth, WORDS, type Lines } from "../words";
import { Button } from "./Button";
import { Clock } from "./Clock";
import { NameField, Picks, QuestionField } from "./Fields";
import { Icon, type IconName } from "./Icon";
import type { Tone } from "./Screen";
import { Stage } from "./Stage";

export type Moment = {
  says: Lines;
  tone?: Tone;
  head?: ReactNode;
  body?: ReactNode;
  buttons?: ReactNode;
};

export function momentOf(turn: Turn): Moment {
  const { phone, buttons, stage } = WORDS;
  const { view, hand, busy } = turn;
  const place = (hand?.place ?? 1) + 1;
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
  const raise = (main = true) =>
    button("raise", buttons.raiseMyHand, turn.raise, { main, icon: "hand" });
  const leave = button("leave-line", buttons.leaveTheLine, turn.leave);
  const big = (
    <div className="place" aria-hidden="true">
      {nth(place)}
    </div>
  );

  if (turn.refused) return refusedMoment(turn);

  switch (turn.now) {
    case "name":
      return {
        says: phone.joined,
        head: turn.room.title,
        body: <NameField turn={turn} onDone={turn.joinLine} />,
        buttons: button("raise", buttons.raiseMyHand, turn.joinLine, {
          main: true,
          icon: "hand",
          off: !turn.canRaise,
        }),
      };
    case "line":
      return { says: phone.inLine(place), tone: "blue", body: big, buttons: leave };
    case "next":
      return { says: phone.next, tone: "pink", body: big, buttons: leave };
    case "up":
      return {
        says: { title: phone.up, line: phone.tapToStart },
        tone: "pink",
        head: <Clock endsAt={view.endsAt} total={10} says={phone.seconds} />,
        buttons: button("type", buttons.typeIt, turn.type, { main: true }),
      };
    case "typing":
      return {
        says: { title: phone.typing },
        head: <Clock endsAt={view.endsAt} total={60} says={phone.secondsLeft} />,
        body: <QuestionField turn={turn} />,
        buttons: button("put-up", buttons.putItUp, turn.putUp, {
          main: true,
          off: !turn.canPutUp,
        }),
      };
    case "listening":
      return {
        says: phone.listening,
        tone: "cobalt",
        head: <Clock endsAt={view.endsAt} total={30} says={phone.secondsLeft} />,
        buttons: button("done", buttons.imDone, turn.finish, { main: true }),
      };
    case "picking":
      return {
        says: phone.noQuestion,
        head: <Clock endsAt={view.endsAt} total={10} says={phone.seconds} />,
        body: <Picks turn={turn} />,
        buttons: (
          <>
            {button("ask-again", buttons.askAgain, turn.askAgain, { main: true })}
            {button("skip", buttons.skip, turn.skip)}
          </>
        ),
      };
    case "sees":
      return {
        says: {
          title: phone.roomSees,
          line: turn.sentences.length > 1 ? phone.wrongLine : undefined,
        },
        head: phone.onScreen,
        body: <Picks turn={turn} />,
        buttons: (
          <>
            {button("looks-good", buttons.looksGood, turn.putAway, { main: true })}
            {button("ask-another", buttons.askAnother, turn.raise)}
          </>
        ),
      };
    case "along":
      return {
        says: { title: phone.along },
        tone: "ice",
        body: (
          <Stage
            view={view}
            code={turn.room.code}
            sample={turn.room.kind === "sample"}
            mini
          />
        ),
        buttons: raise(),
      };
    case "question":
      return {
        says: { title: view.question ?? "", line: Object.values(phone.same).join(" ") },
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
            {hand?.state === "waiting" ? leave : raise(false)}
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
        ) : (
          raise()
        ),
      };
    }
    case "missed":
      return { says: phone.missed, buttons: raise() };
    case "skipped":
      return { says: phone.skipped, buttons: raise() };
    case "cleared":
      return { says: phone.cleared, buttons: raise() };
  }
}

function refusedMoment(turn: Turn): Moment {
  const { code } = turn.refused!;
  const says = linesFor(code) ?? WORDS.broke;
  const raise = (name: string, label: string) => (
    <Button name={name} main disabled={turn.busy} onClick={turn.joinLine}>
      {label}
    </Button>
  );
  switch (code) {
    case "line_full":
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
