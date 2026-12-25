// Asking from the app, at /app/ask: type the room's four letters, then take your turn.
import { useState } from "react";
import { useAfter, useLost } from "../clock";
import { go } from "../path";
import { Block, Bones, Line } from "../parts/Bones";
import { Button } from "../parts/Button";
import { checkMoment, stillInLine } from "../parts/check";
import { ShowSidebar } from "../parts/HideSidebar";
import { momentOf } from "../parts/moment";
import { Page } from "../parts/Page";
import { Panel } from "../parts/Panel";
import { useTextSize } from "../textSize";
import { useCheck } from "../useCheck";
import { useRoom } from "../useRoom";
import { hasFloor, holdsWords, inPlay, useTurn } from "../useTurn";
import { WORDS } from "../words";

export function AskPage({
  code,
  justTyped,
  setCode,
}: {
  code: string | null;
  justTyped: boolean;
  setCode: (code: string | null) => void;
}) {
  if (!code) return <Join setCode={setCode} />;
  return (
    <InRoom key={code} code={code} justTyped={justTyped} startOver={() => setCode(null)} />
  );
}

const watchSample = (main = false) => (
  <Button name="watch-sample" main={main} onClick={() => go("/app")}>
    {WORDS.buttons.watchTheSample}
  </Button>
);

function Join({ setCode }: { setCode: (code: string) => void }) {
  const [typed, setTyped] = useState("");
  const ready = typed.length === 4;
  const join = () => ready && setCode(typed);
  return (
    <Page
      now="join"
      moment={{
        says: { title: WORDS.app.join },
        body: (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              join();
            }}
          >
            <label>
              <span>{WORDS.app.fourLetters}</span>
              <input
                data-field="code"
                className="code"
                value={typed}
                onChange={(event) =>
                  setTyped(event.target.value.replace(/8/g, "B").replace(/[^a-z]/gi, "").slice(0, 4).toUpperCase())
                }
                aria-describedby="code-example"
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                enterKeyHint="go"
              />
            </label>
            <p className="hint" id="code-example">
              {WORDS.app.exampleCode}
            </p>
          </form>
        ),
        buttons: (
          <>
            <Button name="join" main disabled={!ready} onClick={join}>
              {WORDS.buttons.join}
            </Button>
            {watchSample()}
          </>
        ),
      }}
    />
  );
}

function InRoom({
  code,
  justTyped,
  startOver,
}: {
  code: string;
  justTyped: boolean;
  startOver: () => void;
}) {
  const { is, room } = useRoom(code);
  const turn = useTurn(is === "open" ? room : undefined);
  const lost = useLost();
  const [size] = useTextSize();
  const slow = useAfter(3, is === "loading");
  const checking = useCheck(hasFloor(turn?.hand));

  if (is === "over") {
    return (
      <Page
        now="over"
        picture
        own={room.picture}
        moment={{
          says: WORDS.phone.ended,
          buttons: (
            <>
              {watchSample(true)}
              <Button name="start-event" onClick={() => go("/app/new")}>
                {WORDS.buttons.startAnEvent}
              </Button>
            </>
          ),
        }}
      />
    );
  }
  const again = (act: () => void) => (
    <Button name="try-again" main onClick={act}>
      {WORDS.buttons.tryAgain}
    </Button>
  );
  if (is === "none" && justTyped) {
    const buttons = (
      <>
        {again(startOver)}
        {watchSample()}
      </>
    );
    return <Page now="none" picture moment={{ says: WORDS.noEvent, buttons }} />;
  }
  const writing = turn?.now === "typing" || turn?.now === "editing";
  if (lost && !holdsWords(turn?.now)) {
    const reload = again(() => navigator.onLine && window.location.reload());
    return <Page now="offline" moment={{ says: WORDS.offline, buttons: reload }} />;
  }
  if (!turn && slow) return <Page now="loading" moment={{ says: WORDS.loading }} />;
  if (!turn) {
    return (
      <main className="app-main ask" data-now="loading">
        <ShowSidebar />
        <Bones>
          <div className="head">
            <Line width="8rem" />
          </div>
          <h1>
            <Line width="7rem" />
          </h1>
          <label>
            <span>
              <Line width="16rem" />
            </span>
            <Block height="3.5625rem" />
            <p className="hint">
              <Line width="75%" />
            </p>
          </label>
          <div className="page-buttons">
            <Block width="12.5rem" />
          </div>
        </Bones>
      </main>
    );
  }
  if (checking) {
    const place = turn.hand?.place;
    const moment = checkMoment(checking, { place });
    if (checking.is === "steps") return <Page now="mic-steps" moment={moment} />;
    return (
      <Page
        now="check"
        moment={{
          says: { title: WORDS.phone.check.page, line: stillInLine(place) },
          body: <Panel moment={checkMoment(checking, {})} />,
        }}
      />
    );
  }
  const moment = momentOf(turn, "page", size);
  if (lost && writing) moment.says = WORDS.stillWriting;
  // Free to go: not in line, not in their turn, and not looking at their own question.
  if (!inPlay(turn.hand) && !turn.onStage) {
    moment.buttons = (
      <>
        {moment.buttons}
        <Button name="different-code" disabled={turn.busy} onClick={startOver}>
          {WORDS.buttons.differentCode}
        </Button>
      </>
    );
  }
  if (moment.tone === "night") {
    return (
      <main className="app-main ask">
        <ShowSidebar />
        <Panel now={turn.now} moment={moment} />
      </main>
    );
  }
  const naming = turn.now === "name" && !turn.refused;
  return (
    <Page
      now={turn.refused ? "refused" : turn.now}
      picture={naming && room?.picture != null}
      own={room?.picture}
      moment={moment}
    />
  );
}
