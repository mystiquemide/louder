// A bare page for testing live words, /test/talk. It isn't in a production build.
import { useAction, useMutation } from "convex/react";
import { useRef, useState } from "react";
import { api } from "../../convex/_generated/api";
import { browserId } from "../keep";
import { listen } from "../lib/listen";
import { useSampleRoom } from "../useSampleRoom";

type Listening = Awaited<ReturnType<typeof listen>>;

export function VoiceTest() {
  const { code } = useSampleRoom(true);
  return code ? <Talk code={code} /> : <p>Making a sample room</p>;
}

function Talk({ code }: { code: string }) {
  const me = { code, browser: browserId() };
  const raise = useMutation(api.line.raise);
  const talk = useMutation(api.floor.talk);
  const listening = useMutation(api.floor.listening);
  const finish = useMutation(api.floor.finish);
  const lastWordsSaved = useMutation(api.floor.lastWordsSaved);
  const getPass = useAction(api.mic.getPass);
  const live = useRef<Listening>(undefined);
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
      live.current = await listen({
        getPass: () => getPass(me),
        onWords: (heard) => setText(heard.map((word) => word.text).join(" ")),
        onMessage: (message) => messages.current.push({ at: Date.now(), message }),
        onEnd: () => setNow("cut off"),
      });
      await listening(me);
      setNow("listening");
    } catch (error) {
      setNow(`failed: ${error}`);
    }
  }

  async function done() {
    const { stop, loudness, startedAt, settings } = live.current!;
    setNow("finishing");
    await finish(me);
    await stop();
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
