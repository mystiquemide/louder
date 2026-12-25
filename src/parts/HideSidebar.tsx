// Hides the sidebar, and brings it back from the top of the page. This browser remembers which.
import { flushSync } from "react-dom";
import { keep, recall, useKept } from "../keep";
import { WORDS } from "../words";
import { Icon, Mark } from "./Icon";
import { Link } from "./Link";

const { hideSidebar, showSidebar } = WORDS.app;

function flip() {
  const hide = recall("sidebar") !== "hidden";
  flushSync(() => keep("sidebar", hide ? "hidden" : null));
  // The button they pressed is gone, so the keyboard goes to the other one.
  document
    .querySelector<HTMLElement>(`[data-button="${hide ? "show" : "hide"}-sidebar"]`)
    ?.focus({ preventScroll: true });
}

export function HideSidebar() {
  return (
    <button
      type="button"
      className="flip"
      data-button="hide-sidebar"
      aria-label={hideSidebar}
      title={hideSidebar}
      onClick={flip}
    >
      <Icon name="panel" />
    </button>
  );
}

/** Goes first on every page. It's only there while the sidebar isn't. */
export function ShowSidebar() {
  if (useKept("sidebar") !== "hidden") return null;
  return (
    <div className="bar">
      <button
        type="button"
        className="flip"
        data-button="show-sidebar"
        aria-label={showSidebar}
        title={showSidebar}
        onClick={flip}
      >
        <Icon name="panel" />
      </button>
      <Link name="home" href="/" className="brand" aria-label={WORDS.louder}>
        <Mark />
        <span>{WORDS.louder}</span>
      </Link>
    </div>
  );
}
