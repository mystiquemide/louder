// Starting an event, one question at a time, at /app/new.
import { useMutation } from "convex/react";
import { useId, useLayoutEffect, useRef, useState } from "react";
import "../look/host.css";
import { api } from "../../convex/_generated/api";
import { openDraft, useDraft, type Draft } from "../draft";
import { host, hostLink, type Hosting } from "../hosting";
import { browserId } from "../keep";
import { go, goInstead, useStep } from "../path";
import { Button } from "../parts/Button";
import { HostLink } from "../parts/HostLink";
import { Icon } from "../parts/Icon";
import { Link } from "../parts/Link";
import { Page } from "../parts/Page";
import { readRefusal } from "../refusal";
import { linesFor, WORDS } from "../words";

const { newEvent, buttons } = WORDS;
const MOST_IN_TITLE = 80;
const tidy = (text: string) => text.replace(/\s+/g, " ").trim();

export function NewEvent() {
  // Each step remembers whose it is, so Back from a newer event can't mix two up.
  const at = useStep();
  useLayoutEffect(() => {
    if (!at) goInstead("/app/new", `name ${openDraft().id}`);
  }, [at]);
  if (!at) return null;
  const [step, id] = at.split(" ");
  return <Steps key={id} id={id} step={step} />;
}

function Steps({ id, step }: { id: string; step: string }) {
  const [draft, change] = useDraft(id);
  const [refused, setRefused] = useState<string>();
  const busy = useRef(false);
  const createEvent = useMutation(api.rooms.createEvent);
  const rename = useMutation(api.rooms.rename);
  const next = (to: string) => go("/app/new", `${to} ${id}`);

  // An older event's step, reached with the back button.
  useLayoutEffect(() => {
    if (!draft) goInstead("/app/room");
  }, [draft]);
  if (!draft) return null;

  /** Makes the event the first time through. After that it only changes what's different. */
  const make = async () => {
    if (busy.current) return;
    busy.current = true;
    const title = tidy(draft.title);
    try {
      let { made } = draft;
      if (!made) {
        const { code, hostKey } = await createEvent({ browser: browserId(), title });
        made = { code, hostKey, title };
        host({ code, hostKey });
      } else if (made.title !== title) {
        await rename({ code: made.code, hostKey: made.hostKey, title });
        made = { ...made, title };
      }
      change({ made });
      next("ready");
    } catch (thrown) {
      setRefused(readRefusal(thrown).code);
    } finally {
      busy.current = false;
    }
  };

  if (refused) return <Refused code={refused} />;
  if (step === "ready" && draft.made) return <Ready event={draft.made} />;
  return <NameIt draft={draft} change={change} onDone={() => void make()} />;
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

function Ready({ event }: { event: Hosting }) {
  return (
    <Page
      now="ready"
      moment={{
        says: newEvent.ready,
        body: <HostLink link={hostLink(event)} />,
        buttons: (
          <Link
            name="open-screen"
            href={`/r/${event.code}/stage`}
            target="_blank"
            className="btn main"
          >
            <Icon name="monitor" />
            {buttons.openBigScreen}
          </Link>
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
