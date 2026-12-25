// The host's page, at /app/room. A host link opens /app/room/CODE with the key after a #.
import { useMutation, useQuery } from "convex/react";
import { useCallback, useEffect, useRef, useState } from "react";
import "../look/host.css";
import { api } from "../../convex/_generated/api";
import { useAfter, useLost } from "../clock";
import { isSet } from "../../shared/colorSets";
import { COLORS, setFor } from "../colors";
import { host, useHosting, type Hosting } from "../hosting";
import { useDark } from "../lights";
import { go, goInstead, useHash } from "../path";
import { Block, Bones, Line } from "../parts/Bones";
import { Button } from "../parts/Button";
import { ShowSidebar } from "../parts/HideSidebar";
import { Rows } from "../parts/LineList";
import { Lights } from "../parts/Lights";
import { Icon } from "../parts/Icon";
import { NameBoxes } from "../parts/NameBoxes";
import { NowCard } from "../parts/NowCard";
import { OpenScreen } from "../parts/OpenScreen";
import { Page } from "../parts/Page";
import { placeRow } from "../parts/rows";
import { Scene, type Picture } from "../parts/Scene";
import { StartGuide } from "../parts/StartGuide";
import { Swatches } from "../parts/Swatches";
import { Toast } from "../parts/Toast";
import { didPressNext, useStartGuide } from "../startGuide";
import { useRoom, type Room } from "../useRoom";
import { WORDS, type Lines } from "../words";
import { PictureSteps } from "./PictureSteps";

const { room: words, buttons } = WORDS;

export function RunTheRoom({ link, changing }: { link?: string; changing: boolean }) {
  const keyInLink = useHash();
  const hosting = useHosting();
  const code = link ?? hosting?.code ?? null;
  const kept = hosting?.code === code ? hosting?.hostKey : undefined;
  const hostKey = (link && keyInLink) || kept;
  const { is, room } = useRoom(code);
  const isHost = useQuery(api.rooms.isHost, code && hostKey && room ? { code, hostKey } : "skip");
  const lost = useLost();

  useEffect(() => {
    if (link && hostKey && is === "open" && isHost) {
      // This browser hosts it from now on, and the key leaves the address bar.
      host({ code: link, hostKey });
      goInstead("/app/room");
    } else if (link && keyInLink && (isHost === false || is === "none" || is === "over")) {
      goInstead(`/app/room/${link}`);
    } else if (!link && is === "none") {
      host(null);
    }
  }, [link, keyInLink, hostKey, is, isHost]);

  if (!code || (!link && is === "none")) {
    return <Instead now="no-event" says={words.noEvent} start={buttons.startAnEvent} />;
  }
  if (is === "none") {
    return <Instead now="none" says={WORDS.nothingHere} start={buttons.startAnEvent} />;
  }
  if (is === "over") {
    return (
      <Instead now="over" says={words.ended} start={buttons.startANewEvent} own={room.picture} />
    );
  }
  // Someone adding a picture has a message of their own for this.
  if (lost && !changing) return <Page now="offline" moment={{ says: words.offline }} />;
  if (is === "loading" || (hostKey && isHost === undefined)) return <Loading />;
  if (!hostKey || !isHost) {
    return <Instead now="not-host" says={words.notHost} own={room.picture} />;
  }
  const event = { code: room.code, hostKey };
  if (changing) {
    return (
      <PictureSteps event={event} room={room} fromRoom onDone={() => go("/app/room")} />
    );
  }
  return <Controls room={room} event={event} />;
}

/** Why there are no controls, and where to go from here. */
function Instead({
  now,
  says,
  start,
  own,
}: {
  now: string;
  says: Lines;
  start?: string;
  own?: Picture | null;
}) {
  return (
    <Page
      now={now}
      picture
      own={own}
      moment={{
        says,
        buttons: start ? (
          <Button name="start-event" main icon="plus" onClick={() => go("/app/new")}>
            {start}
          </Button>
        ) : (
          <Button name="ask-instead" main onClick={() => go("/app/ask")}>
            {buttons.askInstead}
          </Button>
        ),
      }}
    />
  );
}

function Controls({ room, event }: { room: Room; event: Hosting }) {
  useDark(room.code, room);
  const { code } = event;
  const view = useQuery(api.floor.stage, { code });
  const line = useQuery(api.line.list, { code });
  const start = useStartGuide(code, view);
  if (!view || !line) return <Loading />;
  const quiet = view.stage === "empty";
  const asked = view.stage === "question";
  return (
    <main className="app-main" data-now="running">
      <div className="heading">
        <ShowSidebar />
        <h1>{room.title}</h1>
        {(!quiet || start) && (
          <div>
            <OpenScreen code={code} />
            <Lights dark={room.dark} event={event} />
          </div>
        )}
      </div>
      <div className="run">
        {!(quiet && start) && (
          <NowCard view={view} event={event} dark={room.dark} onNext={() => asked && didPressNext(code)} />
        )}
        {start && <StartGuide code={code} done={start} asked={asked} />}
        <section className="box" data-part="line">
          <h2>{WORDS.app.inLine}</h2>
          {line.next.length > 0 ? (
            <Rows
              rows={line.next.map((name, i) =>
                i === 0 ? placeRow(name, i) : { name, says: WORDS.app.placeInLine(i + 1) },
              )}
            />
          ) : (
            <p>{words.handsShow}</p>
          )}
        </section>
        <section className="box wide" data-part="names">
          <h2>{words.names.title}</h2>
          <p>{words.names.line}</p>
          <FixNames names={room.names} event={event} />
        </section>
        <Looks picture={room.picture} colors={room.colors} event={event} />
      </div>
    </main>
  );
}

/** The event's picture, or the town while it hasn't got one. */
function Looks({
  picture,
  colors,
  event,
}: {
  picture: Picture | null;
  colors: string;
  event: Hosting;
}) {
  const remove = useMutation(api.pictures.remove);
  const [removed, setRemoved] = useState(false);
  return (
    <section className="box wide" data-part="looks">
      <h2>{WORDS.picture.looks}</h2>
      <div className="halves">
        <div>
          <div className="shape wide">
            <Scene picture={picture} />
          </div>
          <div className="now-buttons">
            <Button name="change-picture" icon="image" onClick={() => go("/app/room/picture")}>
              {picture ? buttons.changePicture : buttons.addPicture}
            </Button>
            {picture && (
              <Button
                name="remove-picture"
                icon="trash"
                onClick={() =>
                  void remove(event).then(
                    () => setRemoved(true),
                    () => {},
                  )
                }
              >
                {buttons.remove}
              </Button>
            )}
          </div>
        </div>
        <EventColors colors={colors} event={event} />
      </div>
      {removed && <Toast says={WORDS.picture.removed} gone={() => setRemoved(false)} />}
    </section>
  );
}

/** The big screen and every phone in the event change the moment one is picked. */
function EventColors({ colors, event }: { colors: string; event: Hosting }) {
  const pick = useMutation(api.rooms.setColors);
  const { event: title, shown } = WORDS.colors;
  const set = setFor(colors) ?? COLORS.louder;
  return (
    <details className="event-colors">
      <summary data-button="event-colors">
        {title}
        <i style={{ background: set.main }} />
        <span>{isSet(colors) ? WORDS.colors.sets[colors] : WORDS.colors.own}</span>
        <Icon name="plus" />
      </summary>
      <p>{shown}</p>
      <Swatches
        picked={colors}
        pick={(colors) => void pick({ ...event, colors }).catch(() => {})}
      />
    </details>
  );
}

/** Saved on Enter, a moment after the typing stops, and when the host moves on to something else. */
function FixNames({ names, event }: { names: string[]; event: Hosting }) {
  const save = useMutation(api.names.save);
  const [typed, setTyped] = useState<string[]>();
  const latest = useRef(0);
  const { code, hostKey } = event;
  const send = useCallback(
    (names: string[]) => save({ code, hostKey, names }).catch(() => null),
    [save, code, hostKey],
  );
  useEffect(() => {
    if (!typed) return;
    const timer = setTimeout(() => void send(typed), 800);
    return () => clearTimeout(timer);
  }, [typed, send]);
  return (
    <NameBoxes
      names={typed ?? names}
      change={(names) => {
        latest.current++;
        setTyped(names);
      }}
      onEnter={() => typed && void send(typed)}
      onLeave={() => {
        if (!typed) return;
        const mine = latest.current;
        // What was kept comes back with the room. Typing since then is left alone.
        void send(typed).then((kept) => {
          if (kept && latest.current === mine) setTyped(undefined);
        });
      }}
    />
  );
}

function Loading() {
  const slow = useAfter(3, true);
  if (slow) return <Page now="loading" moment={{ says: WORDS.loading }} />;
  return (
    <main className="app-main" data-now="loading">
      <Bones>
        <div className="heading">
          <ShowSidebar />
          <h1>
            <Line width="16rem" />
          </h1>
          <Block width="13.5rem" />
        </div>
        <div className="run">
          <section className="now-card">
            <div>
              <h2>
                <Line width="75%" />
              </h2>
              <p>
                <Line width="90%" />
              </p>
            </div>
            <div className="now-buttons">
              <Block width="7.5rem" />
              <Block width="11rem" />
            </div>
          </section>
          <section className="box">
            <h2>
              <Line width="5rem" />
            </h2>
            <Block />
            <Block />
          </section>
          <section className="box wide">
            <h2>
              <Line width="11rem" />
            </h2>
            <div className="name-boxes">
              {[9, 10, 8].map((width) => (
                <Block key={width} width={`${width}rem`} />
              ))}
            </div>
          </section>
        </div>
      </Bones>
    </main>
  );
}
