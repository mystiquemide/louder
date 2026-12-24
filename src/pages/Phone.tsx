// What someone's phone opens after scanning, at /r/CODE.
import { useAfter, useLost } from "../clock";
import { Block, Line } from "../parts/Bones";
import { Button } from "../parts/Button";
import { Ended, NoEvent, Offline } from "../parts/Messages";
import { momentOf } from "../parts/moment";
import { Settings } from "../parts/Settings";
import { Screen } from "../parts/Screen";
import { useElsewhere, useWelcomeBack } from "../tab";
import { useTextSize } from "../textSize";
import { useRoom, type Room } from "../useRoom";
import { hasFloor, useTurn } from "../useTurn";
import { WORDS } from "../words";

export function Phone({ code }: { code: string }) {
  const { is, room } = useRoom(code);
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

/** Words on the little stage fill it until someone picks a size. */
const USUALLY = "large";
const WITH_A_TURN = ["waiting", "up", "opening", "talking", "picking"];

function InRoom({ room }: { room: Room }) {
  const turn = useTurn(room);
  const lost = useLost();
  const [size] = useTextSize(USUALLY);
  const back = useWelcomeBack();
  const [elsewhere, take] = useElsewhere(
    `louder.${room.code}`,
    WITH_A_TURN.includes(turn?.hand?.state ?? ""),
  );

  if (!turn) return <Loading />;
  // Someone typing keeps their words in front of them, whatever the Wi-Fi does.
  if (lost && turn.now !== "typing") return <Offline />;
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

  const { says, body, tone, head, clock, buttons } = momentOf(turn, "phone", size);
  const inLine = turn.now === "line" || turn.now === "next";
  return (
    <Screen
      tone={tone}
      head={clock ?? head}
      buttons={buttons}
      corner={!hasFloor(turn.hand) && <Settings called={false} usually={USUALLY} />}
      now={turn.refused ? "refused" : turn.now}
      own={turn.now === "name" && !turn.refused ? room.picture : null}
      says={back && inLine ? { title: WORDS.phone.back, line: `${says.title}.` } : says}
    >
      {body}
    </Screen>
  );
}

