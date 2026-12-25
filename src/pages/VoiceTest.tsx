// Two bare pages for testing live words, /test/talk and /test/watch. Neither is in a production build.
import { useMutation, useAction, useQuery } from "convex/react";
import { useEffect, useRef, useState } from "react";
import { api } from "../../convex/_generated/api";
import { browserId } from "../keep";
import { listen } from "../lib/listen";
import { sendWords } from "../lib/sendWords";
import { useSampleRoom } from "../useSampleRoom";

type Listening = Awaited<ReturnType<typeof listen>>;

export function VoiceTest({ page }: { page: string }) {
  const { code } = useSampleRoom(page === "talk");
  if (!code) return <p>No sample room yet. Open /test/talk first.</p>;
  return page === "talk" ? <Talk code={code} /> : <Watch code={code} />;
}

function Talk({ code }: { code: string }) {
  const me = { code, browser: browserId() };
  const raise = useMutation(api.line.raise);
  const talk = useMutation(api.floor.talk);
  const listening = useMutation(api.floor.listening);
  const finish = useMutation(api.floor.finish);
  const lastWordsSaved = useMutation(api.floor.lastWordsSaved);
  const save = useMutation(api.words.save);
  const getPass = useAction(api.mic.getPass);
  const live = useRef<Listening & { sent: ReturnType<typeof sendWords> }>(undefined);
  const [now, setNow] = useState("ready");
  const [text, setText] = useState("");
  /** Every message with when it came, for working out how fast words land. */
  const messages = useRef<{ at: number; message: unknown }[]>([]);
  const [notes, setNotes] = useState("");

  async function start() {
    setNow("opening");
    messages.current = [];
    try {
      await raise({ ...me, name: "Voice test" });
      await talk(me);
      const sent = sendWords((words) =>
        save({ ...me, words: words.map((text) => ({ text, size: 0 })), save: Date.now() }),
      );
      const opened = await listen({
        getPass: () => getPass(me),
        onWords: (heard) => {
          setText(heard.map((word) => word.text).join(" "));
          sent.send(heard.map((word) => word.text));
        },
        onMessage: (message) => messages.current.push({ at: Date.now(), message }),
        onEnd: () => setNow("cut off"),
      });
      live.current = { ...opened, sent };
      await listening(me);
      setNow("listening");
    } catch (error) {
      setNow(`failed: ${error}`);
    }
  }

  async function done() {
    const { stop, sent, loudness, startedAt, settings } = live.current!;
    setNow("finishing");
    await finish(me);
    await stop();
    await sent.done();
    await lastWordsSaved(me);
    setNotes(JSON.stringify({ startedAt: startedAt(), settings, loudness, messages: messages.current }));
    setNow("done");
  }

  return (
    <main>
      <p id="now">{now}</p>
      <button type="button" onClick={start}>
        Talk
      </button>
      <button type="button" onClick={done}>
        Done
      </button>
      <p id="heard">{text}</p>
      <textarea id="notes" readOnly value={notes} />
    </main>
  );
}

/** Words that land together come up one after another, faster when there are more of them. */
const ONE_WORD_MS = 60;
const CATCH_UP_MS = 300;

function Watch({ code }: { code: string }) {
  const view = useQuery(api.floor.stage, { code });
  const words = view?.words ?? [];
  const [shown, setShown] = useState(0);
  if (shown > words.length) setShown(words.length);
  const behind = words.length - shown;
  useEffect(() => {
    if (behind <= 0) return;
    const timer = setTimeout(
      () => setShown((was) => was + 1),
      Math.min(ONE_WORD_MS, CATCH_UP_MS / behind),
    );
    return () => clearTimeout(timer);
  }, [behind, shown]);
  return (
    <main>
      <p id="words">{words.slice(0, shown).map((word) => word.text).join(" ")}</p>
      <p id="question">{view?.question}</p>
    </main>
  );
}
