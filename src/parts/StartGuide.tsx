// The host's first event: three things to do, and each one ticks itself off when it really happens.
import "../look/guide.css";
import { closeStartGuide } from "../startGuide";
import { WORDS } from "../words";
import { Button } from "./Button";
import { Icon } from "./Icon";
import { OpenScreen } from "./OpenScreen";

const { title, steps, skip } = WORDS.guide.host;

export function StartGuide({
  code,
  done,
  asked,
}: {
  code: string;
  done: boolean[];
  /** A question is up, so it's time for Next. Any sooner and it skips someone. */
  asked: boolean;
}) {
  const first = done.indexOf(false);
  const now = first === 2 && !asked ? -1 : first;
  return (
    <section className="now-card starting" data-part="start-guide">
      <div>
        <h2>{title}</h2>
        <ol aria-live="polite">
          {steps.map(({ title, line }, i) => (
            <li key={title} className={i === now ? "now" : undefined}>
              <span className={done[i] ? "tick done" : "tick"}>
                {done[i] ? <Icon name="check" /> : i + 1}
              </span>
              <div>
                <strong>{title}</strong>
                {done[i] && <span className="unseen">{WORDS.app.done}</span>}
                {i === now && <p>{line}</p>}
                {i === now && i === 0 && <OpenScreen code={code} main />}
              </div>
            </li>
          ))}
        </ol>
      </div>
      <div className="now-buttons">
        <Button name="skip-start" onClick={closeStartGuide}>
          {skip}
        </Button>
      </div>
    </section>
  );
}
