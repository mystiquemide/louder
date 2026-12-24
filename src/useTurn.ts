// Everything one person can do in a room: raise a hand, type, pick a line, tap Same question.
import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { api } from "../convex/_generated/api";
import { browserId, keep, recall } from "./keep";
import { readRefusal, type Refusal } from "./refusal";
import type { Room } from "./useRoom";
import { whatNow } from "./whatNow";
import { linesFor } from "./words";

const MOST_IN_NAME = 20;
export const MOST_IN_QUESTION = 280;
export const letters = (text: string) => Array.from(text).length;

export type Turn = NonNullable<ReturnType<typeof useTurn>>;

export function useTurn(room: Room) {
  const { code } = room;
  const [browser] = useState(browserId);
  const me = { code, browser };

  const view = useQuery(api.floor.stage, { code });
  const hand = useQuery(api.line.mine, me);
  const said = useQuery(api.words.mySentences, me);
  const tapped = useQuery(api.words.tappedSame, me);
  const line = useQuery(api.line.list, { code });

  const raise = useMutation(api.line.raise);
  const lower = useMutation(api.line.lower);
  const type = useMutation(api.floor.type);
  const finish = useMutation(api.floor.finish);
  const skip = useMutation(api.floor.skip);
  const ask = useMutation(api.words.ask);
  const choose = useMutation(api.words.choose);
  const same = useMutation(api.words.same);

  const [name, setName] = useState(() => recall("name") ?? "");
  const [named, setNamed] = useState(() => recall("name") !== null);
  const [naming, setNaming] = useState(false);
  // The step whose screen they've put away. The next step brings screens back.
  const [putAway, setPutAway] = useState<number>();
  const [busy, setBusy] = useState(false);
  const [refused, setRefused] = useState<Refusal>();
  // Kept with its room, so a reload in the middle of typing loses nothing.
  const [text, setText] = useState(() => {
    const draft = recall("draft");
    return draft?.startsWith(code) ? draft.slice(code.length) : "";
  });

  if (!view || hand === undefined || said === undefined || tapped === undefined || !line) {
    return null;
  }

  const { step } = view;

  /** Runs one tap. A no from the backend turns into its own screen, or into nothing at all. */
  async function tap(...steps: (() => Promise<unknown>)[]) {
    if (busy) return;
    setBusy(true);
    setRefused(undefined);
    try {
      for (const step of steps) await step();
    } catch (thrown) {
      const refusal = readRefusal(thrown);
      if (linesFor(refusal.code)) setRefused(refusal);
    } finally {
      setBusy(false);
    }
  }

  function raiseHand() {
    keep("name", name.trim());
    setNamed(true);
    setNaming(false);
    setPutAway(step);
    return raise({ ...me, name });
  }

  function write(typed: string) {
    // One line, because that's how it goes up.
    const text = typed.replace(/\s*\n\s*/g, " ");
    setText(text);
    keep("draft", text ? code + text : null);
  }

  return {
    room,
    view,
    hand,
    line,
    sentences: said?.sentences ?? [],
    question: said?.question ?? null,
    now: whatNow({
      hand,
      view,
      mine: said !== null && said.question !== null,
      tapped: tapped === true,
      named,
      naming,
      putAway: putAway === step,
    }),
    busy,
    refused,
    name,
    setName,
    canRaise: letters(name.trim()) <= MOST_IN_NAME,
    text,
    canPutUp: text.trim() !== "" && letters(text) <= MOST_IN_QUESTION,
    write,
    putAway: () => {
      setRefused(undefined);
      setPutAway(step);
    },
    /** Raises a hand, asking who they are first if we've never been told. */
    raise: () => {
      if (named || naming) return void tap(raiseHand);
      setRefused(undefined);
      setNaming(true);
    },
    joinLine: () => void tap(raiseHand),
    /** For the computer: straight to typing if nobody's ahead, or into the line. */
    raiseAndType: () =>
      void tap(() => raise({ ...me, name }), () =>
        type(me).catch((thrown: unknown) => {
          if (readRefusal(thrown).code !== "not_your_turn") throw thrown;
        }),
      ),
    leave: () => void tap(() => lower(me)),
    type: () => void tap(() => type(me)),
    putUp: () =>
      void tap(async () => {
        await ask({ ...me, question: text });
        write("");
      }),
    finish: () => void tap(() => finish(me)),
    skip: () => void tap(() => skip(me)),
    askAgain: () => void tap(() => skip(me), raiseHand),
    choose: (sentence: number) => void tap(() => choose({ ...me, sentence })),
    same: () => void tap(() => same({ ...me, step, leaveLine: false })),
  };
}
