// The app's sidebar. In a narrow window it's a slim column, and on a phone it's tabs under the thumb.
import { useQuery } from "convex/react";
import { useState } from "react";
import { api } from "../../convex/_generated/api";
import { CAN_TALK } from "../canTalk";
import { browserId } from "../keep";
import { go } from "../path";
import { check } from "../useCheck";
import { showGuide } from "../useGuide";
import { hasFloor, inPlay } from "../useTurn";
import { WORDS } from "../words";
import { Bones, Line, RowBones } from "./Bones";
import { HideSidebar } from "./HideSidebar";
import { Icon, Mark, type IconName } from "./Icon";
import { Rows } from "./LineList";
import { Link } from "./Link";
import { Qr } from "./Qr";
import { onFloor, placeRow } from "./rows";
import { SafePart } from "./SafePart";
import { HolidaySwitch } from "./Season";
import { Settings } from "./Settings";

const PAGES: { href: string; name: string; icon: IconName; long: string; short: string }[] = [
  {
    href: "/app",
    name: "nav-screen",
    icon: "monitor",
    long: WORDS.app.bigScreen,
    short: WORDS.app.screen,
  },
  {
    href: "/app/ask",
    name: "nav-ask",
    icon: "mic",
    long: WORDS.app.askAQuestion,
    short: WORDS.app.ask,
  },
  {
    href: "/app/room",
    name: "nav-room",
    icon: "users",
    long: WORDS.buttons.runTheRoom,
    short: WORDS.app.room,
  },
  {
    href: "/app/new",
    name: "nav-new",
    icon: "plus",
    long: WORDS.app.newEvent,
    short: WORDS.app.new,
  },
];

export function Sidebar({
  here,
  colors,
  code,
  screen,
  making,
  leaveRoom,
}: {
  here: string;
  /** The event's, when someone is asking in one. */
  colors?: string;
  code: string | null;
  /** Their event's own big screen. Without an event it's the sample's page. */
  screen?: string;
  /** The room is on its way. */
  making: boolean;
  /** Back to the four letters, for joining another room. */
  leaveRoom: () => void;
}) {
  const [browser] = useState(browserId);
  const hand = useQuery(api.line.mine, code ? { code, browser } : "skip");
  const busy = inPlay(hand);
  return (
    <div className="side">
      <div className="side-head">
        <Link name="home" href="/" className="brand" aria-label={WORDS.louder}>
          <Mark />
          <span>{WORDS.louder}</span>
        </Link>
        <HideSidebar />
      </div>
      <nav>
        {PAGES.map(({ href, name, icon, long, short }) => (
          <Link
            key={href}
            name={name}
            {...(href === "/app" && screen ? { href: screen, target: "_blank" } : { href })}
            aria-label={long}
            // On the sample's page this one leads to their own screen instead.
            aria-current={href === here && !(href === "/app" && screen) ? "page" : undefined}
            onPress={href === here && href === "/app/ask" && !busy ? leaveRoom : undefined}
          >
            <Icon name={icon} />
            <span>{long}</span>
            <span>{short}</span>
          </Link>
        ))}
      </nav>
      <SafePart small>
        <InLine code={code} making={making} />
      </SafePart>
      <HolidaySwitch />
      <Settings
        called={hasFloor(hand)}
        event={colors}
        showHow={
          busy
            ? undefined
            : () => {
                check.close();
                go("/app");
                showGuide();
              }
        }
        checkMic={
          CAN_TALK && !hasFloor(hand)
            ? () => {
                void check.start();
                // In line, it opens right where they're waiting.
                if (here !== "/app/ask" || hand?.state !== "waiting") go("/app");
              }
            : undefined
        }
      />
      <Link name="back-home" href="/" className="back" aria-label={WORDS.app.backToHome}>
        <Icon name="house" />
        <span>{WORDS.app.backToHome}</span>
        <span>{WORDS.app.home}</span>
      </Link>
    </div>
  );
}

const MOST_SHOWN = 4;

function InLine({ code, making }: { code: string | null; making: boolean }) {
  const view = useQuery(api.floor.stage, code ? { code } : "skip");
  const line = useQuery(api.line.list, code ? { code } : "skip");
  const [browser] = useState(browserId);
  const me = code ? { code, browser } : "skip";
  const hand = useQuery(api.line.mine, me);
  const said = useQuery(api.words.mySentences, me);
  const rows = [
    ...(view ? onFloor(view, hasFloor(hand) || Boolean(said)) : []),
    ...(line?.next
      .slice(0, MOST_SHOWN)
      .map((name, i) => placeRow(i + 1 === hand?.place ? WORDS.you : name, i)) ?? []),
  ];
  const coming = making || (code !== null && (view === undefined || line === undefined));
  return (
    <>
      <div className="in-line">
        <h2>{WORDS.app.inLine}</h2>
        {coming ? (
          <RowBones />
        ) : rows.length > 0 ? (
          <Rows rows={rows} />
        ) : (
          <p>{WORDS.app.nobodyYet}</p>
        )}
      </div>
      {coming && (
        <div className="join">
          <Bones quiet>
            <span>
              <Line width="4rem" />
              <strong>
                <Line width="5rem" />
              </strong>
            </span>
            <i className="bone square" />
          </Bones>
        </div>
      )}
      {!coming && code && view && (
        <div className="join">
          <span>
            {WORDS.app.joinWith}
            <strong data-code>{code}</strong>
          </span>
          <Qr code={code} />
        </div>
      )}
    </>
  );
}
