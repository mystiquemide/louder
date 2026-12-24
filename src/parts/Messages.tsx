// Whole-page messages for an address that has nothing to show.
import { go } from "../path";
import { WORDS } from "../words";
import { Button } from "./Button";
import { Link } from "./Link";
import type { Picture } from "./Scene";
import { Screen } from "./Screen";

export function NothingHere() {
  return (
    <Screen
      tone="ice"
      says={WORDS.nothingHere}
      picture
      buttons={
        <Link name="go-home" href="/" className="btn main">
          {WORDS.buttons.goToLouder}
        </Link>
      }
    />
  );
}

export function NoEvent() {
  return (
    <Screen
      tone="ice"
      says={WORDS.noEvent}
      picture
      buttons={
        <>
          <Button name="try-again" main onClick={() => go("/app/ask")}>
            {WORDS.buttons.tryAgain}
          </Button>
          <Button name="watch-sample" onClick={() => go("/app")}>
            {WORDS.buttons.watchTheSample}
          </Button>
        </>
      }
    />
  );
}

export function Ended({ picture }: { picture: Picture | null }) {
  return (
    <Screen
      tone="ice"
      says={WORDS.phone.ended}
      picture
      own={picture}
      buttons={
        <Button name="watch-sample" main onClick={() => go("/app")}>
          {WORDS.buttons.watchTheSample}
        </Button>
      }
    />
  );
}

/** The page comes back by itself. The button is for anyone who can't wait. */
export function Offline() {
  return (
    <Screen
      tone="ice"
      says={WORDS.offline}
      buttons={
        <Button
          name="try-again"
          main
          // Reloading with no internet would lose the page we have.
          onClick={() => navigator.onLine && window.location.reload()}
        >
          {WORDS.buttons.tryAgain}
        </Button>
      }
    />
  );
}
