// The host's own events, under the page link box: the open ones, then the past ones.
import { useMutation } from "convex/react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { api } from "../../convex/_generated/api";
import { clockTime } from "../clock";
import { host } from "../hosting";
import { changeMyEvent, deleteMyEvent, useMyEvents, type MyEvent } from "../myEvents";
import { go } from "../path";
import { readRefusal } from "../refusal";
import { linesFor, WORDS } from "../words";
import { Button } from "./Button";
import { Icon, Mark } from "./Icon";

const { events: words, buttons } = WORDS;

export function YourEvents({ say }: { say: (line: string) => void }) {
  const { open, past } = useMyEvents();
  // The one they're asked about: ending it when it's open, deleting it when it's past.
  const [sure, setSure] = useState<string>();
  const list = useRef<HTMLElement>(null);
  const keepIt = (id: string) => {
    setSure(undefined);
    // Back to the button they came from.
    requestAnimationFrame(() =>
      list.current?.querySelector<HTMLElement>(`[data-event="${id}"] [data-asks]`)?.focus(),
    );
  };
  const done = (line: string) => {
    setSure(undefined);
    say(line);
    // The list goes with its last event, so then it's the page's title.
    requestAnimationFrame(() =>
      (list.current?.querySelector("h2") ?? document.querySelector<HTMLElement>("main h1"))?.focus({
        preventScroll: true,
      }),
    );
  };
  if (open.length + past.length === 0) return null;
  return (
    <section className="events" ref={list}>
      <h2 tabIndex={-1}>{words.title}</h2>
      {open.length > 0 && (
        <>
          <h3>{words.open}</h3>
          <ul>
            {open.map((event) => (
              <li key={event.id} data-event={event.id}>
                {sure === event.id ? (
                  <EndIt event={event} done={done} keepIt={() => keepIt(event.id)} />
                ) : (
                  <Open event={event} onEnd={() => setSure(event.id)} />
                )}
              </li>
            ))}
          </ul>
        </>
      )}
      {past.length > 0 && (
        <>
          <h3>{words.past}</h3>
          <ul>
            {past.map((event) => (
              <li key={event.id} data-event={event.id}>
                {sure === event.id ? (
                  <DeleteIt event={event} done={done} keepIt={() => keepIt(event.id)} />
                ) : (
                  <Past event={event} onDelete={() => setSure(event.id)} />
                )}
              </li>
            ))}
          </ul>
        </>
      )}
      <p>{words.onlyHere}</p>
    </section>
  );
}

/** Its picture, or the logo on blue. */
export function Shot({ picture }: { picture?: string }) {
  return <span className="shot">{picture ? <img src={picture} alt="" /> : <Mark />}</span>;
}

function Open({ event, onEnd }: { event: MyEvent; onEnd: () => void }) {
  const { code, hostKey, title, picture, closesAt } = event;
  const run = () => {
    host({ code, hostKey });
    go("/app/room");
  };
  return (
    <div className="event">
      <Shot picture={picture} />
      <span>
        <strong dir="auto">{title}</strong>
        <b>{words.openNow(code)}</b>
        <span>{words.closes(day(closesAt), clockTime(closesAt))}</span>
      </span>
      <div className="event-buttons">
        <Button name="run-event" main onClick={run}>
          {buttons.runTheRoom}
        </Button>
        <Button name="end-event" data-asks onClick={onEnd}>
          {buttons.endEvent}
        </Button>
      </div>
    </div>
  );
}

function Past({ event, onDelete }: { event: MyEvent; onDelete: () => void }) {
  const { id, title, picture, madeAt, questions } = event;
  return (
    <div className="event past">
      <button type="button" data-button="open-event" onClick={() => go("/app/new", `event ${id}`)}>
        <Shot picture={picture} />
        <span>
          <strong dir="auto">{title}</strong>
          <span>{words.date(madeAt)}</span>
          <span>{words.questions(questions.length)}</span>
        </span>
      </button>
      <button
        type="button"
        className="bin"
        data-button="delete-event"
        data-asks
        aria-label={words.deleteOne(title)}
        onClick={onDelete}
      >
        <Icon name="trash" />
      </button>
    </div>
  );
}

function EndIt({
  event: { id, code, hostKey, title },
  done,
  keepIt,
}: {
  event: MyEvent;
  done: (line: string) => void;
  keepIt: () => void;
}) {
  const endEvent = useMutation(api.rooms.end);
  const [busy, setBusy] = useState(false);
  const end = async () => {
    setBusy(true);
    try {
      // It answers with every question, so the last ones can't slip by.
      const questions = await endEvent({ code, hostKey });
      changeMyEvent(id, { questions, over: true });
      done(words.ended);
    } catch (thrown) {
      const { code } = readRefusal(thrown);
      // It closed by itself a moment ago.
      if (code === "no_room") changeMyEvent(id, { over: true });
      done(code === "no_room" ? words.ended : (linesFor(code)?.title ?? WORDS.broke.title));
    }
  };
  return (
    <Sure says={words.sureEnd(title)} keepIt={keepIt} keep={buttons.keepItOpen} busy={busy}>
      <Button name="yes-end" main disabled={busy} onClick={() => void end()}>
        {buttons.endEvent}
      </Button>
    </Sure>
  );
}

export function DeleteIt({
  event: { id, title },
  done,
  keepIt,
}: {
  event: MyEvent;
  done: (line: string) => void;
  keepIt: () => void;
}) {
  const remove = () => {
    deleteMyEvent(id);
    done(words.deleted);
  };
  return (
    <Sure says={words.sureDelete(title)} keepIt={keepIt} keep={buttons.keepIt}>
      <Button name="yes-delete" main onClick={remove}>
        {buttons.delete}
      </Button>
    </Sure>
  );
}

/** Asks first, right where the button was. */
function Sure({
  says,
  keep,
  keepIt,
  busy = false,
  children,
}: {
  says: string;
  keep: string;
  keepIt: () => void;
  busy?: boolean;
  children: ReactNode;
}) {
  const line = useId();
  const safe = useRef<HTMLDivElement>(null);
  useEffect(() => safe.current?.querySelector<HTMLElement>('[data-button="keep-it"]')?.focus(), []);
  return (
    <div
      className="event sure"
      ref={safe}
      role="alertdialog"
      aria-labelledby={line}
      onKeyDown={({ key }) => key === "Escape" && !busy && keepIt()}
    >
      <p id={line} dir="auto">
        {says}
      </p>
      <div className="event-buttons">
        {children}
        <Button name="keep-it" disabled={busy} onClick={keepIt}>
          {keep}
        </Button>
      </div>
    </div>
  );
}

/** Events last a day, so an open one closes today or tomorrow. */
const day = (at: number) =>
  new Date(at).toDateString() === new Date().toDateString() ? words.today : words.tomorrow;
