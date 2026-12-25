// What's on the big screen right now, with the host's buttons under it.
import { useMutation } from "convex/react";
import type { ReactNode } from "react";
import { api } from "../../convex/_generated/api";
import { useSecondsLeft } from "../clock";
import type { Hosting } from "../hosting";
import { WORDS } from "../words";
import { Button } from "./Button";
import { Clock, OutLoud } from "./Clock";
import { Lights } from "./Lights";
import { OpenScreen } from "./OpenScreen";
import type { View } from "./Stage";

const { room: words, buttons, stage } = WORDS;

export function NowCard({
  view,
  event,
  dark,
  onNext,
}: {
  view: View;
  event: Hosting;
  dark: boolean;
  onNext: () => void;
}) {
  const goNext = useMutation(api.floor.goNext);
  const clear = useMutation(api.floor.clear);
  const name = view.name ?? "";

  const next = (main = true) => (
    <Button
      name="next"
      main={main}
      big
      icon="right"
      data-once
      onClick={() => {
        void goNext({ ...event, step: view.step }).then(
          (moved) => moved && onNext(),
          () => {},
        );
      }}
    >
      {buttons.next}
    </Button>
  );
  const show = (name: string, says: string, cleared: boolean, main = false) => (
    <Button
      name={name}
      main={main}
      big
      onClick={() => void clear({ ...event, cleared }).catch(() => {})}
    >
      {says}
    </Button>
  );
  const nextAndClear = (
    <>
      {next()}
      {show("clear", buttons.clearTheScreen, true)}
    </>
  );
  const card = (look: string, title: string, line: ReactNode, actions: ReactNode) => (
    <section className={`now-card ${look}`} data-stage={view.stage}>
      <div aria-live="polite">
        <h2 dir="auto" className={title.length > 280 ? "long" : undefined}>{title}</h2>
        {line && <p>{line}</p>}
      </div>
      <div className="now-buttons">{actions}</div>
    </section>
  );

  switch (view.stage) {
    case "empty":
      return card(
        "",
        words.nobody.title,
        words.nobody.line,
        <>
          <OpenScreen code={event.code} main />
          <Lights dark={dark} event={event} big />
        </>,
      );
    case "waiting":
      if (!view.typing) {
        return card("next", words.waitingFor(name), <MovingOn endsAt={view.endsAt} />, next());
      }
      return card(
        "",
        stage.typing(name),
        <Clock endsAt={view.endsAt} total={60} says={WORDS.phone.secondsLeft} before={words.clockWaits} />,
        nextAndClear,
      );
    case "talking":
      return card(
        "",
        stage.asking(name),
        <Clock endsAt={view.endsAt} total={30} says={WORDS.phone.secondsLeft} />,
        nextAndClear,
      );
    case "question":
      return card(
        "question",
        view.question ?? "",
        words.asked(name, view.shared ? stage.same(view.shared) : ""),
        nextAndClear,
      );
    case "thanks":
      return card("", stage.thanks(name), null, nextAndClear);
    case "cleared":
      return card(
        "",
        words.cleared.title,
        words.cleared.line,
        <>
          {show("put-back", buttons.putItBack, false, true)}
          {next(false)}
        </>,
      );
  }
}

function MovingOn({ endsAt }: { endsAt: number | null }) {
  const left = Math.max(1, Math.ceil(useSecondsLeft(endsAt, 20)));
  return (
    <>
      <span aria-hidden="true">{words.moveOn(left)}</span>
      <OutLoud left={left} total={20} says={words.moveOn} />
    </>
  );
}
