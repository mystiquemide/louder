// The words on the stage: they land one by one, the ramble falls away, and the question stays.
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { WORDS } from "../words";
import { Mark } from "./Icon";
import { Ring } from "./Ring";
import { findIn, questionSize, split, talkSize } from "./speech";
import type { View } from "./Stage";

/** What to call them while they talk, and once the question is up. */
type Who = { asking: string; typing: string; asked: string };

const TO_TALK = 30;
const TO_TYPE = 60;
/** Words start no smaller than the names around them, and only shrink more to fit. */
const LEAST = 2.8;
const LEAST_PX = 17;
const SMALLEST = 0.8;
/** How long the extra words stay on, dimmed, so the room sees what's being cut. */
const SEE_THE_CUT = 1500;
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function Speech({
  view,
  who,
  join,
  sample,
  scale,
}: {
  view: View;
  who: Who;
  /** The code, small, on an event's own big screen. */
  join: ReactNode;
  sample: boolean;
  /** From the text size this screen is set to. */
  scale: number;
}) {
  const talking = view.stage === "talking";
  const now = split(talking ? view.words.map((one) => one.text).join(" ") : (view.question ?? ""));

  // The words from a moment ago, so the ones around the question have something to fall from.
  const [spoken, setSpoken] = useState<string[]>([]);
  if (talking && now.join(" ") !== spoken.join(" ")) setSpoken(now);
  const [landed, setLanded] = useState(false);
  if (talking && landed) setLanded(false);

  const start = talking ? -1 : findIn(spoken, now);
  const falling = start >= 0 && !landed;
  const kept = !talking && !falling;
  const words = falling ? spoken : now;
  const stays = (i: number) => i >= start && i < start + now.length;

  const box = useRef<HTMLDivElement>(null);
  const before = useRef<DOMRect[]>([]);

  // Start from the size in the design, then shrink until it all fits.
  useLayoutEffect(() => {
    const fit = () => {
      const words = box.current;
      const stage = words?.closest<HTMLElement>(".stage");
      if (!words || !stage) return;
      const letters = words.textContent!.length;
      const unit = Math.min(stage.clientWidth, stage.clientHeight * 1.778) / 100;
      const wanted = scale * (kept ? questionSize(letters) : talkSize(letters));
      let size = Math.max(wanted, LEAST, LEAST_PX / unit);
      const others = [...words.parentElement!.children].filter((one) => one !== words);
      const room =
        stage.clientHeight - others.reduce((sum, one) => sum + one.clientHeight, 0);
      do {
        words.style.setProperty("--fs", String(size));
        size *= 0.95;
      } while (words.offsetHeight > room && size > SMALLEST);
      // The names never outgrow a very long question.
      stage.style.setProperty("--most", `${parseFloat(getComputedStyle(words).fontSize) * 0.85}px`);
    };
    fit();
    const watch = new ResizeObserver(fit);
    if (box.current) watch.observe(box.current.closest(".stage")!);
    document.fonts?.ready.then(fit);
    return () => watch.disconnect();
  });

  // Everything but the question goes faint, waits a moment, then drops away.
  useLayoutEffect(() => {
    if (!falling || !box.current) return;
    if (calm()) {
      const timer = setTimeout(() => setLanded(true), SEE_THE_CUT);
      return () => clearTimeout(timer);
    }
    const all = [...box.current.querySelectorAll("span")];
    const far = box.current.closest(".stage")!.clientHeight;
    const drops = all
      .filter((one) => one.dataset.falls)
      .map((one, i) => {
        const lean = i % 2 ? 14 : -12;
        return one.animate(
          [
            { transform: "none" },
            { transform: `translateY(${far * 0.6}px) rotate(${lean * 1.3}deg)`, opacity: 0 },
          ],
          {
            duration: 720,
            delay: SEE_THE_CUT + ((i * 47) % 420),
            fill: "forwards",
            easing: "cubic-bezier(.5,0,.9,.6)",
          },
        );
      });
    let here = true;
    Promise.all(drops.map((one) => one.finished)).then(
      () => {
        if (!here) return;
        before.current = all
          .filter((one) => !one.dataset.falls)
          .map((one) => one.getBoundingClientRect());
        setLanded(true);
      },
      () => {},
    );
    return () => {
      here = false;
      drops.forEach((one) => one.cancel());
    };
  }, [falling]);

  // The question glides from where it was said to the middle, and grows.
  useLayoutEffect(() => {
    if (!landed || !box.current) return;
    // The small screen on the front page is scaled down, so moves are measured in its own size.
    const zoom = box.current.getBoundingClientRect().width / box.current.offsetWidth;
    box.current.querySelectorAll("span").forEach((one, i) => {
      const was = before.current[i];
      const is = one.getBoundingClientRect();
      if (!was || !is.width) return;
      const move = `translate(${(was.left - is.left) / zoom}px, ${(was.top - is.top) / zoom}px) scale(${was.width / is.width})`;
      one.animate(
        [
          { transformOrigin: "0 0", transform: move },
          { transformOrigin: "0 0", transform: "none" },
        ],
        { duration: 620, easing: "cubic-bezier(.2,.8,.2,1)" },
      );
    });
    before.current = [];
  }, [landed]);

  return (
    <>
      <div className="who">
        {!kept && <Ring endsAt={view.endsAt} total={TO_TALK} />}
        <span>{kept ? who.asked : who.asking}</span>
        {sample && <span className="sample">{WORDS.stage.sample}</span>}
        {join}
      </div>
      <div
        ref={box}
        dir="auto"
        className={`words${kept ? " kept" : ""}${falling ? " falling" : ""}`}
        // A swapped question lands fresh, and a kept one carries on from the speech.
        key={kept && start < 0 ? now.join(" ") : "speech"}
      >
        {words.map((word, i) => {
          const place = kept && start >= 0 ? start + i : i;
          const step = Math.min(60, 1500 / words.length);
          return [
            <span
              key={place}
              className={start < 0 ? "lands" : undefined}
              style={kept && start < 0 ? { animationDelay: `${i * step}ms` } : undefined}
              data-falls={falling && !stays(i) ? "yes" : undefined}
            >
              {falling && stays(i) ? now[i - start] : word}
            </span>,
            " ",
          ];
        })}
      </div>
      <div className="foot">
        {kept && view.shared > 0 && <span>{WORDS.stage.same(view.shared)}</span>}
        {talking && view.nudge && <span className="nudge">{WORDS.stage.nudge}</span>}
      </div>
    </>
  );
}

/** While they type, with an example in the words' place until the first letter. */
export function Typing({ view, who, join }: { view: View; who: Who; join: ReactNode }) {
  const nothing = view.typing === "nothing yet";
  return (
    <>
      <div className="who">
        <Ring endsAt={view.endsAt} total={TO_TYPE} />
        <span>{who.typing}</span>
        {nothing && (
          <span className="sample" aria-hidden="true">
            {WORDS.stage.example}
          </span>
        )}
        {join}
      </div>
      <div className={nothing ? "words" : "dots"} aria-hidden="true">
        {nothing ? <p className="ghost">{WORDS.phone.ghost}</p> : <Mark />}
      </div>
      <div className="foot" />
    </>
  );
}
