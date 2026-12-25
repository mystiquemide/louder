// Starting an event, one question at a time, at /app/new.
import { useAction, useMutation } from "convex/react";
import { useId, useLayoutEffect, useRef, useState } from "react";
import "../look/host.css";
import { api } from "../../convex/_generated/api";
import { useAfter } from "../clock";
import { openDraft, useDraft, type Draft } from "../draft";
import { host, hostLink, type Hosting } from "../hosting";
import { browserId } from "../keep";
import { addMyEvent } from "../myEvents";
import { go, goInstead, useStep } from "../path";
import { Block, Bones } from "../parts/Bones";
import { Button } from "../parts/Button";
import { HostLink } from "../parts/HostLink";
import { NameBoxes } from "../parts/NameBoxes";
import { OpenScreen } from "../parts/OpenScreen";
import { Page } from "../parts/Page";
import { Toast } from "../parts/Toast";
import { YourEvents } from "../parts/YourEvents";
import { readRefusal } from "../refusal";
import { useRoom } from "../useRoom";
import { linesFor, WORDS } from "../words";
import { PastEvent } from "./PastEvent";
import { PictureSteps } from "./PictureSteps";

const { newEvent, buttons } = WORDS;
const MOST_IN_TITLE = 80;
/** The backend gives up on a page after 20 seconds. This is for when we never hear back. */
const LONGEST_READ = 25_000;
const tidy = (text: string) => text.replace(/\s+/g, " ").trim();

export function NewEvent() {
  // Each step remembers whose it is, so Back from a newer event can't mix two up.
  const at = useStep();
  const [said, say] = useState<string>();
  useLayoutEffect(() => {
    if (!at) goInstead("/app/new", `page ${openDraft().id}`);
  }, [at]);
  if (!at) return null;
  const [step, id] = at.split(" ");
  return (
    <>
      {step === "event" ? (
        <PastEvent key={id} id={id} say={say} />
      ) : (
        <Steps key={id} id={id} step={step} say={say} />
      )}
      {said && <Toast says={said} gone={() => say(undefined)} />}
    </>
  );
}

function Steps({ id, step, say }: { id: string; step: string; say: (line: string) => void }) {
  const [draft, change] = useDraft(id);
  const [refused, setRefused] = useState<string>();
  const busy = useRef(false);
  const createEvent = useMutation(api.rooms.createEvent);
  const rename = useMutation(api.rooms.rename);
  const saveNames = useMutation(api.names.save);
  const next = (to: string) => go("/app/new", `${to} ${id}`);

  // An older event's step, reached with the back button.
  useLayoutEffect(() => {
    if (!draft) goInstead("/app/room");
  }, [draft]);
  if (!draft) return null;

  /** Makes the event the first time through. After that it only changes what's different. */
  const make = async (typed: string[]) => {
    if (busy.current) return;
    busy.current = true;
    const title = tidy(draft.title);
    try {
      let { made } = draft;
      if (!made) {
        const { code, hostKey } = await createEvent({ browser: browserId(), title });
        made = { code, hostKey, title };
        host({ code, hostKey });
        addMyEvent({ code, hostKey, title });
      } else if (made.title !== title) {
        await rename({ code: made.code, hostKey: made.hostKey, title });
        made = { ...made, title };
      }
      // Kept before the names go, so losing the connection now can't make a second event.
      change({ made });
      const { code, hostKey } = made;
      change({ names: await saveNames({ code, hostKey, names: typed }) });
      next("picture");
    } catch (thrown) {
      setRefused(readRefusal(thrown).code);
    } finally {
      busy.current = false;
    }
  };

  if (refused) return <Refused code={refused} />;
  if (step === "picture" && draft.made) {
    return <PictureStep event={draft.made} onDone={() => next("ready")} />;
  }
  if (step === "ready" && draft.made) return <Ready event={draft.made} />;
  if (step === "names") return <Names draft={draft} change={change} onDone={() => next("name")} />;
  if (step === "name") {
    return <NameIt draft={draft} change={change} onDone={() => void make(draft.names)} />;
  }
  return (
    <PageLink
      draft={draft}
      change={change}
      onRead={() => next("names")}
      onSkip={() => next("name")}
      say={say}
    />
  );
}

function NameIt({
  draft: { title },
  change,
  onDone,
}: {
  draft: Draft;
  change: (changes: Partial<Draft>) => void;
  onDone: () => void;
}) {
  const hint = useId();
  const [tried, setTried] = useState(false);
  const { length } = tidy(title);
  const tooLong = length > MOST_IN_TITLE;
  const done = () => {
    setTried(true);
    if (length && !tooLong) onDone();
  };
  return (
    <Page
      now="name-event"
      moment={{
        says: { title: newEvent.whatName },
        body: (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              done();
            }}
          >
            <label>
              <span className="unseen">{newEvent.eventName}</span>
              <input
                data-field="event-name"
                value={title}
                onChange={(event) => change({ title: event.target.value })}
                placeholder={newEvent.exampleName}
                autoComplete="off"
                enterKeyHint="next"
                aria-describedby={hint}
              />
            </label>
            <p className="hint" id={hint} aria-live="polite">
              {tooLong ? newEvent.longName : tried && !length && newEvent.noName}
            </p>
          </form>
        ),
        buttons: (
          <Button name="next" main disabled={tooLong} onClick={done}>
            {buttons.next}
          </Button>
        ),
      }}
    />
  );
}

function PageLink({
  draft: { url, title, read: last },
  change,
  onRead,
  onSkip,
  say,
}: {
  draft: Draft;
  change: (changes: Partial<Draft>) => void;
  onRead: () => void;
  onSkip: () => void;
  say: (line: string) => void;
}) {
  const hint = useId();
  const readPage = useAction(api.names.read);
  const [reading, setReading] = useState(false);
  const [notAnAddress, setNotAnAddress] = useState(false);
  // An answer that comes after Skip is too late.
  const wanted = useRef(true);
  useLayoutEffect(() => {
    wanted.current = true;
    return () => {
      wanted.current = false;
    };
  }, []);

  const read = async () => {
    if (!url.trim()) return setNotAnAddress(true);
    setReading(true);
    const late = new Promise<{ result: "won't open" }>((done) =>
      setTimeout(() => done({ result: "won't open" }), LONGEST_READ),
    );
    const answer = await Promise.race([
      readPage({ browser: browserId(), url }).catch(() => ({ result: "won't open" as const })),
      late,
    ]);
    if (!wanted.current) return;
    if (answer.result === "not a web address") {
      setReading(false);
      setNotAnAddress(true);
      return;
    }
    const { result } = answer;
    const picture = "picture" in answer && answer.picture;
    // Only an empty box, or a title another page filled in, gets this page's title.
    const typed = tidy(title) !== "" && title !== last?.title;
    const found = "title" in answer ? answer.title : undefined;
    if (!typed) change({ title: found ?? "" });
    const read = { result, picture, title: typed ? undefined : found };
    if (answer.result === "found") {
      change({ names: answer.names, read: { ...read, count: answer.names.length } });
    } else {
      change({ read: { ...read, count: 0 } });
    }
    onRead();
  };
  const skip = (
    <Button name="skip" big onClick={onSkip}>
      {buttons.skip}
    </Button>
  );

  if (reading) {
    return (
      <Page
        now="reading"
        moment={{
          says: newEvent.reading,
          body: (
            <div className="name-boxes">
              <Bones quiet>
                {[9, 10, 8, 8.5, 9.5, 7].map((width) => (
                  <Block key={width} width={`${width}rem`} />
                ))}
              </Bones>
            </div>
          ),
          buttons: skip,
        }}
      />
    );
  }
  return (
    <Page
      now="event-page"
      moment={{
        says: newEvent.page,
        body: (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void read();
            }}
          >
            <label>
              <span className="unseen">{newEvent.pageLink}</span>
              <input
                data-field="event-page"
                inputMode="url"
                value={url}
                onChange={(event) => {
                  setNotAnAddress(false);
                  change({ url: event.target.value });
                }}
                placeholder={newEvent.pasteHere}
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                enterKeyHint="go"
                aria-describedby={hint}
              />
            </label>
            <p className="hint" id={hint} aria-live="polite">
              {notAnAddress && newEvent.notAnAddress}
            </p>
          </form>
        ),
        buttons: (
          <>
            <Button name="read-page" main onClick={() => void read()}>
              {buttons.readThePage}
            </Button>
            {skip}
          </>
        ),
      }}
    >
      <YourEvents say={say} />
    </Page>
  );
}

function Names({
  draft: { names, read },
  change,
  onDone,
}: {
  draft: Draft;
  change: (changes: Partial<Draft>) => void;
  onDone: () => void;
}) {
  const result = read?.result ?? "no names";
  const says = {
    found: newEvent.found(read?.count ?? 0),
    "no names": newEvent.noNames,
    "won't open": newEvent.wontOpen,
    "daily limit": newEvent.dailyLimit,
  }[result];
  return (
    <Page
      now="names"
      moment={{
        says,
        body: (
          <NameBoxes
            names={names}
            change={(names) => change({ names })}
            free={result === "found" ? 1 : 6}
          />
        ),
        buttons: (
          <Button name="next" main onClick={onDone}>
            {buttons.next}
          </Button>
        ),
      }}
    />
  );
}

function PictureStep({ event, onDone }: { event: Hosting; onDone: () => void }) {
  const { is, room } = useRoom(event.code);
  const slow = useAfter(3, is === "loading");
  const gone = is === "none" || is === "over";
  useLayoutEffect(() => {
    if (gone) goInstead("/app/room");
  }, [gone]);
  if (is === "open") return <PictureSteps event={event} room={room} onDone={onDone} />;
  return (
    <Page
      now="loading"
      moment={{
        says: slow ? WORDS.loading : WORDS.picture.add,
        body: !slow && (
          <div className="choices">
            <Bones quiet>
              <Block height="13rem" />
            </Bones>
          </div>
        ),
      }}
    />
  );
}

function Ready({ event }: { event: Hosting }) {
  return (
    <Page
      now="ready"
      moment={{
        says: newEvent.ready,
        body: <HostLink link={hostLink(event)} />,
        buttons: (
          <>
            <OpenScreen code={event.code} main />
            <Button name="run-room" big onClick={() => go("/app/room")}>
              {buttons.runTheRoom}
            </Button>
          </>
        ),
      }}
    />
  );
}

function Refused({ code }: { code: string }) {
  return (
    <Page
      now="refused"
      moment={
        code === "too_many"
          ? {
              says: newEvent.lotOfEvents,
              buttons: (
                <Button name="watch-sample" main onClick={() => go("/app")}>
                  {buttons.watchTheSample}
                </Button>
              ),
            }
          : {
              says: linesFor(code) ?? WORDS.broke,
              buttons: (
                <Button name="reload" main onClick={() => window.location.reload()}>
                  {buttons.reload}
                </Button>
              ),
            }
      }
    />
  );
}
