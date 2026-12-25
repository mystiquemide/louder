// A past event and the questions asked in it, from this browser's own copy.
import { useLayoutEffect, useState } from "react";
import { useMyEvents } from "../myEvents";
import { go, goInstead } from "../path";
import { Button } from "../parts/Button";
import { ShowSidebar } from "../parts/HideSidebar";
import { DeleteIt, Shot } from "../parts/YourEvents";
import { useKeyboardPlace } from "../useKeyboardPlace";
import { WORDS } from "../words";

const { events: words, buttons } = WORDS;

export function PastEvent({ id, say }: { id: string; say: (line: string) => void }) {
  const event = useMyEvents().past.find((one) => one.id === id);
  const [sure, setSure] = useState(false);
  const place = useKeyboardPlace<HTMLElement>("past-event");
  // Deleted, and reached with the back button.
  useLayoutEffect(() => {
    if (!event) goInstead("/app/new");
  }, [event]);
  if (!event) return null;
  const { title, picture, madeAt, questions } = event;
  const copy = () =>
    navigator.clipboard?.writeText(questions.map((one, i) => `${i + 1}. ${one}`).join("\n")).then(
      () => say(buttons.copied),
      () => say(words.noCopy),
    ) ?? say(words.noCopy);
  return (
    <main ref={place} className="app-main ask past-event" data-now="past-event">
      <ShowSidebar />
      <div className="head">
        <Button name="your-events" icon="back" onClick={() => go("/app/new")}>
          {words.title}
        </Button>
      </div>
      <div className="past-title">
        <Shot picture={picture} />
        <div>
          <h1 dir="auto" tabIndex={-1}>
            {title}
          </h1>
          <p>{words.date(madeAt)}</p>
        </div>
      </div>
      {sure ? (
        <DeleteIt event={event} done={say} keepIt={() => setSure(false)} />
      ) : (
        <div className="page-buttons">
          {questions.length > 0 && (
            <Button name="copy-questions" main icon="copy" onClick={() => void copy()}>
              {buttons.copyQuestions}
            </Button>
          )}
          <Button name="delete-event" icon="trash" onClick={() => setSure(true)}>
            {buttons.delete}
          </Button>
        </div>
      )}
      <h2>{words.questions(questions.length)}</h2>
      {questions.length > 0 && (
        <ol className="all-asked">
          {questions.map((question, i) => (
            <li key={i} dir="auto">
              {question}
            </li>
          ))}
        </ol>
      )}
    </main>
  );
}
