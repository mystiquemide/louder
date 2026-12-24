// What someone's phone opens after scanning, at /r/CODE.
import { useAfter, useLost } from "../clock";
import { Button } from "../parts/Button";
import { Ended, NoEvent, Offline } from "../parts/Messages";
import { momentOf } from "../parts/moment";
import { Screen } from "../parts/Screen";
import { useElsewhere, useWelcomeBack } from "../tab";
import { useRoom, type Room } from "../useRoom";
import { useTurn } from "../useTurn";
import { WORDS } from "../words";

export function Phone({ code }: { code: string }) {
  const { is, room } = useRoom(code);
  if (is === "none") return <NoEvent />;
  if (is === "over") return <Ended />;
  return room ? <InRoom room={room} /> : <Loading />;
}

function Loading() {
  const slow = useAfter(3, true);
  const lost = useLost();
  if (lost) return <Offline />;
  return <Screen tone="ice" says={slow ? WORDS.loading : { title: "" }} />;
}

const WITH_A_TURN = ["waiting", "up", "opening", "talking", "picking"];

function InRoom({ room }: { room: Room }) {
  const turn = useTurn(room);
  const lost = useLost();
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

  const { says, body, tone, head, clock, buttons } = momentOf(turn, "phone");
  const inLine = turn.now === "line" || turn.now === "next";
  return (
    <Screen
      tone={tone}
      head={clock ?? head}
      buttons={buttons}
      now={turn.refused ? "refused" : turn.now}
      says={back && inLine ? { title: WORDS.phone.back, line: `${says.title}.` } : says}
    >
      {body}
    </Screen>
  );
}

