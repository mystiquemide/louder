// The front page. Nothing is saved until someone presses Try it.
import "../look/home.css";
import { Mark } from "../parts/Icon";
import { HolidaySwitch, Town } from "../parts/Season";
import { Link } from "../parts/Link";
import { WORDS } from "../words";

export function Home() {
  return (
    <div className="front">
      <header>
        <Link name="home" href="/" className="brand">
          <Mark />
          {WORDS.louder}
        </Link>
        <HolidaySwitch />
      </header>
      <main>
        <h1>{WORDS.headline}</h1>
        <p>{WORDS.underHeadline}</p>
        <Link name="try" href="/app" className="btn main big">
          {WORDS.buttons.tryIt}
        </Link>
      </main>
      <Town />
    </div>
  );
}
