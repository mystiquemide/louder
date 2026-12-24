// Four linked cards: how a question gets from a phone to the big screen.
import type { ReactNode } from "react";
import { HOME } from "../homeWords";
import { Rows } from "../parts/LineList";
import { WORDS } from "../words";

const { title, raise, louder, time, stays } = HOME.cards;
/** How loud each moment was. The tall ones are the loud word. */
const LOUD = [18, 30, 24, 40, 28, 36, 22, 34, 96, 100, 92, 38, 26, 34, 20, 28];

export function Cards() {
  return (
    <section className="cards" data-part>
      <h2 id="mic-to-screen" tabIndex={-1}>
        {title}
      </h2>
      <Card {...raise}>
        <Rows rows={raise.rows} />
        <p className="loud">{WORDS.phone.next.title}</p>
        <p>{WORDS.phone.next.line}</p>
      </Card>
      <Card {...louder}>
        <p className="loud">
          {louder.speech[0]}
          <em>{louder.speech[1]}</em>
          {louder.speech[2]}
        </p>
        <div className="bars" aria-hidden="true">
          {LOUD.map((loud, i) => (
            <i key={i} style={{ height: `${loud}%` }} />
          ))}
        </div>
      </Card>
      <Card {...time}>
        <p className="loud push">{WORDS.stage.nudge}</p>
        <p className="count">
          <svg className="ring" viewBox="0 0 40 40" aria-hidden="true">
            <circle cx="20" cy="20" r="15.9" />
            <circle cx="20" cy="20" r="15.9" pathLength="100" strokeDashoffset="50" />
          </svg>
          {time.left}
        </p>
      </Card>
      <Card {...stays}>
        <div className="lands-here">
          <p>{WORDS.neighbor.name}</p>
          <p className="loud">{stays.question}</p>
          <p className="count">{WORDS.stage.same(4)}</p>
        </div>
      </Card>
    </section>
  );
}

function Card({ title, line, children }: { title: string; line: string; children: ReactNode }) {
  return (
    <article className="card">
      <div>
        <h3>{title}</h3>
        <p>{line}</p>
      </div>
      <div className="show">{children}</div>
    </article>
  );
}
