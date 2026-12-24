// Asking from the app, at /app/ask: type the room's four letters, then take your turn.
import { useEffect, useState } from "react";
import { useAfter, useLost } from "../clock";
import { go } from "../path";
import { Block, Bones, Line } from "../parts/Bones";
import { Button } from "../parts/Button";
import { momentOf, type Moment } from "../parts/moment";
import { Town } from "../parts/Season";
import { useRoom } from "../useRoom";
import { useTurn } from "../useTurn";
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

function Page({
  now,
  moment: { says, clock, head, body, buttons },
  picture = false,
}: {
  now: string;
  moment: Moment;
  picture?: boolean;
}) {
  return (
    <main className="app-main ask" data-now={now}>
      {(clock || head) && <div className="head">{clock ?? head}</div>}
      <div aria-live="polite">
        <h1>{says.title}</h1>
        {says.line && <p>{says.line}</p>}
      </div>
      {body}
      <div className="page-buttons">{buttons}</div>
      {picture && (
        <div className="peek">
          <Town />
        </div>
      )}
    </main>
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
                  setTyped(event.target.value.replace(/[^a-z]/gi, "").slice(0, 4).toUpperCase())
                }
                placeholder={WORDS.app.exampleCode}
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                enterKeyHint="go"
              />
            </label>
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
  const slow = useAfter(3, is === "loading");

  // The room from last time is over, so back to the four letters.
  const forget = is === "none" && !justTyped;
  useEffect(() => {
    if (forget) startOver();
  });

  if (is === "over") {
    return (
      <Page
        now="over"
        picture
        moment={{ says: WORDS.phone.ended, buttons: watchSample(true) }}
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
  if (lost && turn?.now !== "typing") {
    const reload = again(() => navigator.onLine && window.location.reload());
    return <Page now="offline" moment={{ says: WORDS.offline, buttons: reload }} />;
  }
  if (!turn && slow) return <Page now="loading" moment={{ says: WORDS.loading }} />;
  if (!turn) {
    return (
      <main className="app-main ask" data-now="loading">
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
  return (
    <Page now={turn.refused ? "refused" : turn.now} moment={momentOf(turn, "page")} />
  );
}
