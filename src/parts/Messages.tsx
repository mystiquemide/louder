// Whole-page messages for an address that has nothing to show.
import { go } from "../path";
import { WORDS } from "../words";
import { Button } from "./Button";
import { Link } from "./Link";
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
