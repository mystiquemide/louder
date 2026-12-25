// The front page. Nothing on it touches the backend.
import "../look/app.css";
import "../look/home.css";
import "../look/preview.css";
import "../look/home-parts.css";
import { useEffect, useRef } from "react";
import { Cards } from "../home/Cards";
import { Answers, Foot, Tools, Voice } from "../home/End";
import { Hosts } from "../home/Hosts";
import { Ramble } from "../home/Ramble";
import { Rooms } from "../home/Rooms";
import { Snow } from "../home/Snow";
import { Square } from "../home/Square";
import { StartEvent, ThumbTryIt, TryIt } from "../home/TryIt";
import { HOME } from "../homeWords";
import { useKeepPlace } from "../onScreen";
import { Mark } from "../parts/Icon";
import { Link } from "../parts/Link";
import { HolidaySwitch } from "../parts/Season";
import { showPart } from "../path";
import { GITHUB, WORDS } from "../words";

export function Home() {
  const page = useRef<HTMLDivElement>(null);
  useKeepPlace(page);
  // Opened at an address like /hosts. The fonts can move things, so it looks again once they're in.
  useEffect(() => {
    const path = window.location.pathname;
    if (path === "/") return;
    showPart(path, false);
    const from = window.scrollY;
    document.fonts.ready.then(() => {
      if (window.scrollY === from) showPart(path, false);
    });
  }, []);

  return (
    <div className="front" id="top" tabIndex={-1} ref={page}>
      <a
        className="skip"
        href="#main"
        onClick={(event) => {
          event.preventDefault();
          document.getElementById("main")?.focus();
        }}
      >
        {HOME.skip}
      </a>
      <header>
        <Link name="home" href="/" className="brand">
          <Mark />
          {WORDS.louder}
        </Link>
        <nav>
          <Link name="menu-screen" href="/mic-to-screen">
            {HOME.menu.micToScreen}
          </Link>
          <Link name="menu-hosts" href="/hosts">
            {HOME.menu.hosts}
          </Link>
          <Link name="menu-answers" href="/answers">
            {HOME.menu.answers}
          </Link>
          <a href={GITHUB}>{HOME.menu.source}</a>
        </nav>
        <HolidaySwitch />
        <TryIt name="menu-try" />
      </header>
      <main id="main" tabIndex={-1}>
        <section className="hero" data-part>
          <Snow />
          <div className="say">
            <h1>{WORDS.headline}</h1>
            <p>{WORDS.underHeadline}</p>
            <div className="starts">
              <TryIt />
              <StartEvent />
            </div>
            <Link name="got-code" href="/app/ask" className="got-code">
              {HOME.gotACode}
            </Link>
            <small>{HOME.small}</small>
          </div>
          <Square />
        </section>
        <Ramble />
        <Cards />
        <Rooms />
        <Hosts />
        <Voice />
        <Answers />
        <Tools />
      </main>
      <Foot />
      <ThumbTryIt />
    </div>
  );
}
