// Settings: one button, and a sheet that opens over the page. It comes in from the side,
// or from the bottom on a phone. It never opens by itself.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import "../look/settings.css";
import { pickMyColors, useMyColors } from "../colors";
import { useTextSize } from "../textSize";
import { WORDS } from "../words";
import { Button } from "./Button";
import { Icon } from "./Icon";
import { Link } from "./Link";
import { HolidaySwitch } from "./Season";
import { SizePicker } from "./SizePicker";
import { Swatches } from "./Swatches";

const { settings: words, app } = WORDS;

export function Settings({
  called,
  showHow,
  checkMic,
  event = "louder",
}: {
  /** It's this person's turn, so nothing gets in their way. */
  called: boolean;
  /** Opens the guide again. Left out while there's nowhere to show it. */
  showHow?: () => void;
  /** Opens the mic check. Left out in the middle of a turn. */
  checkMic?: () => void;
  /** The colors here until they pick their own. */
  event?: string;
}) {
  const [open, setOpen] = useState(false);
  const [was, setWas] = useState(called);
  if (called !== was) {
    setWas(called);
    if (called) setOpen(false);
  }
  return (
    <>
      <button
        type="button"
        className="gear"
        data-button="settings"
        aria-label={words.title}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <Icon name="gear" />
        <span>{words.title}</span>
        <span>{words.title}</span>
      </button>
      {open && (
        <Sheet showHow={showHow} checkMic={checkMic} event={event} close={() => setOpen(false)} />
      )}
    </>
  );
}

function Sheet({
  showHow,
  checkMic,
  event,
  close,
}: {
  showHow?: () => void;
  checkMic?: () => void;
  event: string;
  close: () => void;
}) {
  const sheet = useRef<HTMLDialogElement>(null);
  const [size, pickSize] = useTextSize();
  const colors = useMyColors() ?? event;
  const pick = (colors: string) => pickMyColors(colors, event);
  // The browser keeps the keyboard inside it, closes it on Escape, and goes back to the button after.
  useLayoutEffect(() => {
    const dialog = sheet.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  useEffect(() => {
    const dialog = sheet.current;
    const closed = () => !dialog?.open && close();
    dialog?.addEventListener("close", closed);
    return () => dialog?.removeEventListener("close", closed);
  }, [close]);
  return (
    <dialog
      ref={sheet}
      className="settings"
      aria-label={words.title}
      onClick={(event) => event.target === sheet.current && close()}
    >
      <div>
        <header>
          <h2>{words.title}</h2>
          <button
            type="button"
            data-button="close-settings"
            aria-label={words.close}
            onClick={close}
          >
            <Icon name="x" />
          </button>
        </header>
        <section>
          <h3>{WORDS.colors.title}</h3>
          <p>{WORDS.colors.justYou}</p>
          <Swatches picked={colors} pick={pick} />
          {colors !== "louder" && (
            <Button name="back-to-blue" onClick={() => pick("louder")}>
              {WORDS.colors.backToBlue}
            </Button>
          )}
        </section>
        <HolidaySwitch />
        <section>
          <h3>{WORDS.stage.textSize}</h3>
          <SizePicker size={size} pick={pickSize} />
        </section>
        <section>
          <h3>{words.help}</h3>
          {showHow && (
            <Button
              name="show-how"
              icon="help"
              onClick={() => {
                close();
                showHow();
              }}
            >
              {words.howItWorks}
            </Button>
          )}
          {checkMic && (
            <Button
              name="check-mic"
              icon="mic"
              onClick={() => {
                close();
                checkMic();
              }}
            >
              {WORDS.buttons.checkMyMic}
            </Button>
          )}
          <Link name="settings-home" href="/" className="btn">
            <Icon name="house" />
            {app.backToHome}
          </Link>
        </section>
      </div>
    </dialog>
  );
}
