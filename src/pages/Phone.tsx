// What someone's phone opens after scanning, at /r/CODE.
import { useEffect } from "react";
import { useAfter, useLost } from "../clock";
import { CAN_TALK } from "../canTalk";
import { useEventColors, useMyColors, usePaint } from "../colors";
import { keep, useKept } from "../keep";
import { Block, Line } from "../parts/Bones";
import { Button } from "../parts/Button";
import { checkMoment } from "../parts/check";
import { Ended, NoEvent, Offline } from "../parts/Messages";
import { momentOf } from "../parts/moment";
import { Settings } from "../parts/Settings";
import { Screen } from "../parts/Screen";
import { useElsewhere, useWelcomeBack } from "../tab";
import { useGrowing } from "../textSize";
import { check, useCheck } from "../useCheck";
import { useRoom, type Room } from "../useRoom";
import { hasFloor, holdsWords, inPlay, useTurn } from "../useTurn";
import { WORDS } from "../words";

export function Phone({ code }: { code: string }) {
  const { is, room } = useRoom(code);
  const event = useEventColors(code, room);
  usePaint(useMyColors() ?? event);
  useGrowing();
  if (is === "none") return <NoEvent />;
  if (is === "over") return <Ended picture={room.picture} />;
  return room ? <InRoom room={room} /> : <Loading />;
}

function Loading() {
  const slow = useAfter(3, true);
  const lost = useLost();
  if (lost) return <Offline />;
  if (slow) return <Screen tone="ice" says={WORDS.loading} />;
  return (
    <Screen head={<Line width="55%" />} buttons={<Block />}>
      <div>
        <h1>
          <Line width="45%" />
        </h1>
        <p>
          <Line width="100%" />
          <Line width="35%" />
        </p>
      </div>
      <Block height="3.5625rem" />
    </Screen>
  );
}

const GUIDE = "phoneGuide";
const { phone: how } = WORDS.guide;

function InRoom({ room }: { room: Room }) {
  const turn = useTurn(room);
  const lost = useLost();
  const back = useWelcomeBack();
  const guide = useKept(GUIDE);
  const [elsewhere, take] = useElsewhere(
    `louder.${room.code}`,
    inPlay(turn?.hand),
  );

  const checking = useCheck(elsewhere || hasFloor(turn?.hand));

  // The other tab has the mic now.
  const reset = turn?.resetMic;
  useEffect(() => {
    if (elsewhere) reset?.();
  }, [elsewhere, reset]);

  if (!turn) return <Loading />;
  // Someone typing keeps their words in front of them, whatever the Wi-Fi does.
  const writing = turn.now === "typing" || turn.now === "editing";
  if (lost && !holdsWords(turn.now)) return <Offline />;
  if (elsewhere) {
    return (
      <Screen
        says={WORDS.phone.elsewhere}
        buttons={
          <Button name="use-this" main onClick={take}>
            {WORDS.buttons.useThisOne}
          </Button>
        }
      />
    );
  }

  const free = !inPlay(turn.hand);
  const settings = !hasFloor(turn.hand) && (
    <Settings
      called={false}
      event={turn.room.colors}
      showHow={free ? () => keep(GUIDE, String(Date.now())) : undefined}
      checkMic={CAN_TALK ? () => void check.start() : undefined}
    />
  );
  if (checking) {
    const { body, ...moment } = checkMoment(checking, { place: turn.hand?.place });
    return (
      <Screen now={checking.is === "steps" ? "mic-steps" : "check"} {...moment}>
        {body}
      </Screen>
    );
  }
  // Before the name on a first visit, and from anywhere when they ask for it in Settings.
  if (free && !turn.refused && guide !== "seen" && (guide || turn.now === "name")) {
    return (
      <Screen
        now="guide"
        head={turn.room.title}
        corner={settings}
        says={how}
        buttons={
          <Button name="got-it" main onClick={() => keep(GUIDE, "seen")}>
            {how.gotIt}
          </Button>
        }
      >
        <ol className="how">
          {how.steps.map(({ title, line }) => (
            <li key={title}>
              <strong>{title}</strong> {line}
            </li>
          ))}
        </ol>
      </Screen>
    );
  }

  const { says, body, tone, head, clock, buttons } = momentOf(turn, "phone", "large");
  const inLine = turn.now === "line" || turn.now === "next";
  return (
    <Screen
      tone={tone}
      head={head}
      clock={clock}
      buttons={buttons}
      corner={settings}
      now={turn.refused ? "refused" : turn.now}
      own={turn.now === "name" && !turn.refused ? room.picture : null}
      says={
        lost && writing
          ? WORDS.stillWriting
          : back && inLine
            ? { title: WORDS.phone.back, line: `${says.title}.` }
            : says
      }
    >
      {body}
    </Screen>
  );
}

