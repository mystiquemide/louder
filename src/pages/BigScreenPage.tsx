// The big screen with your turn beside it, at /app. The sample plays until somebody raises a hand.
import { useEffect, useRef, useState } from "react";
import { useAfter, useLost, usePassed, useSecondsLeft } from "../clock";
import { CAN_TALK } from "../canTalk";
import { Block, Bones, Line, PanelBones } from "../parts/Bones";
import { Button } from "../parts/Button";
import { Guide } from "../parts/Guide";
import { ShowSidebar } from "../parts/HideSidebar";
import { Icon } from "../parts/Icon";
import { Link } from "../parts/Link";
import { checkMoment } from "../parts/check";
import { momentOf, type Moment } from "../parts/moment";
import { Panel } from "../parts/Panel";
import { Qr } from "../parts/Qr";
import { SafePart } from "../parts/SafePart";
import { SizePicker } from "../parts/SizePicker";
import { Stage } from "../parts/Stage";
import type { Refusal } from "../refusal";
import { useTextSize } from "../textSize";
import { useRoom } from "../useRoom";
import { check, useCheck } from "../useCheck";
import { useGuide } from "../useGuide";
import { useSample } from "../useSample";
import type { useSampleRoom } from "../useSampleRoom";
import { hasFloor, holdsWords, inPlay, useTurn, type Turn } from "../useTurn";
import { linesFor, WORDS } from "../words";

export function BigScreenPage({ code, trouble, renew }: ReturnType<typeof useSampleRoom>) {
  const { is, room } = useRoom(code);
  const turn = useTurn(is === "open" ? room : undefined);
  const lost = useLost();

  // An hour-old room is gone after a reload, so start a new one.
  useEffect(() => {
    if (is === "none") renew();
  }, [is, renew]);

  // After a reload, give a turn in progress a moment to come back before the sample starts.
  const [came] = useState(code !== null);
  const waited = useAfter(2, true);
  const returning = came && !turn && is === "loading" && !waited;

  // Their turn takes the stage at the tap, so their words never sit under the sample's name.
  const typing =
    turn && (turn.now === "typing" || (turn.busy && /empty|waiting/.test(turn.view.stage)));
  const mine = turn !== null && (turn.onStage || typing === true);
  const live = typing
    ? {
        ...turn.view,
        stage: "waiting" as const,
        // Their words may be in another window, so the room gets a say too.
        typing: turn.text ? ("something" as const) : (turn.view.typing ?? ("nothing yet" as const)),
      }
    : turn && turn.view.stage !== "empty"
      ? turn.view
      : undefined;
  const sampleOn = !live && !returning && is !== "over";
  const [round, setRound] = useState(0);
  const sample = useSample(sampleOn, round);
  const guide = useGuide({
    playing: sampleOn,
    landed: sampleOn && sample.stage === "question",
    busy: inPlay(turn?.hand),
    replay: () => setRound(round + 1),
  });
  const [size, pickSize] = useTextSize();
  const stage = useRef<HTMLDivElement>(null);
  const watch = () => {
    setRound(round + 1);
    stage.current?.scrollIntoView({ block: "center" });
  };

  const checking = useCheck(hasFloor(turn?.hand));
  const coming = !turn && !trouble && is !== "over";
  const says =
    is === "over"
      ? { lines: WORDS.stage.ended, town: true }
      : live && lost
        ? { lines: WORDS.stage.lost, town: false }
        : returning
          ? { coming: "talk" as const, town: false }
          : undefined;

  return (
    <main className="app-main">
      <div className="top">
        <ShowSidebar />
        <h1>{WORDS.app.bigScreen}</h1>
        <SizePicker size={size} pick={pickSize} />
        {turn && (
          <Link
            name="full-screen"
            href={`/r/${turn.room.code}/stage`}
            target="_blank"
            className="btn"
          >
            <Icon name="full" />
            {WORDS.stage.fullScreen}
          </Link>
        )}
        {coming && (
          <Bones quiet>
            <Block width="9.5rem" />
          </Bones>
        )}
      </div>
      <div className="duo">
        <div ref={stage}>
          <SafePart>
            <Stage
              view={live ?? sample}
              code={turn?.room.code ?? ""}
              says={says}
              mine={live !== undefined && mine}
              size={size}
              sample
            />
          </SafePart>
        </div>
        <SafePart>
          {checking ? (
            <Panel
              now={checking.is === "steps" ? "mic-steps" : "check"}
              moment={checkMoment(checking, { place: turn?.hand?.place, type: turn?.raiseAndType })}
            />
          ) : is === "over" ? (
            <Panel
              now="over"
              moment={{
                says: WORDS.phone.ended,
                buttons: (
                  <Button name="watch-sample" main onClick={renew}>
                    {WORDS.buttons.watchTheSample}
                  </Button>
                ),
              }}
            />
          ) : trouble ? (
            <Trouble trouble={trouble} renew={renew} watch={watch} />
          ) : (
            <YourTurn turn={turn} lost={lost} guide={guide} />
          )}
        </SafePart>
      </div>
      {turn && (
        <div className="scan">
          <Qr code={turn.room.code} />
          <p>{WORDS.app.scan}</p>
        </div>
      )}
      {coming && (
        <div className="scan">
          <Bones quiet>
            <i className="bone square" />
            <Line width="16rem" />
          </Bones>
        </div>
      )}
    </main>
  );
}

function YourTurn({
  turn,
  lost,
  guide,
}: {
  turn: Turn | null;
  lost: boolean;
  guide: ReturnType<typeof useGuide>;
}) {
  const slow = useAfter(3, !turn);
  const writing = turn?.now === "typing" || turn?.now === "editing";
  if (lost && !holdsWords(turn?.now)) {
    return (
      <Panel
        now="offline"
        moment={{
          says: WORDS.offline,
          buttons: (
            <Button
              name="try-again"
              main
              onClick={() => navigator.onLine && window.location.reload()}
            >
              {WORDS.buttons.tryAgain}
            </Button>
          ),
        }}
      />
    );
  }
  if (!turn) {
    return slow ? <Panel now="loading" moment={{ says: WORDS.loading }} /> : <PanelBones />;
  }
  if (guide.on && !turn.refused) {
    return (
      <Guide
        card={guide.card}
        close={guide.close}
        checkMic={
          CAN_TALK
            ? () => {
                guide.close();
                void check.start();
              }
            : undefined
        }
      >
        {CAN_TALK && (
          <Button name="talk" main icon="mic" disabled={turn.busy} onClick={turn.raiseAndTalk}>
            {WORDS.buttons.startTalking}
          </Button>
        )}
        <Button name="type" main={!CAN_TALK} disabled={turn.busy} onClick={turn.raiseAndType}>
          {CAN_TALK ? WORDS.buttons.typeInstead : WORDS.buttons.typeIt}
        </Button>
      </Guide>
    );
  }
  const moment = momentOf(turn, "panel");
  if (lost && writing) moment.says = WORDS.stillWriting;
  return <Panel now={turn.refused ? "refused" : turn.now} moment={moment} />;
}

/** No sample room to be had. The sample itself needs none, so it plays on. */
function Trouble({
  trouble: { code, until },
  renew,
  watch,
}: {
  trouble: Refusal;
  renew: () => void;
  watch: () => void;
}) {
  const left = Math.ceil(useSecondsLeft(until ?? null, Infinity));
  const again = usePassed(until);
  useEffect(() => {
    if (again) renew();
  }, [again, renew]);

  const tooMany = code === "too_many" && until !== undefined;
  // The whole site's limit clears within a minute. One browser's takes longer.
  const [wasLong] = useState(left > 60);
  const { lotOfTries, busy } = WORDS.app;
  const moment: Moment = tooMany
    ? {
        says: wasLong
          ? { title: lotOfTries.title, line: lotOfTries.line(Math.max(1, Math.ceil(left / 60))) }
          : { title: busy.title, line: busy.line(Math.max(1, left)) },
        buttons: (
          <Button name="watch-sample" main onClick={watch}>
            {WORDS.buttons.watchTheSample}
          </Button>
        ),
      }
    : {
        says: linesFor(code) ?? WORDS.broke,
        buttons: (
          <Button name="reload" main onClick={() => window.location.reload()}>
            {WORDS.buttons.reload}
          </Button>
        ),
      };
  return <Panel now="trouble" moment={moment} />;
}
