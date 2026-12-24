// Everything one person can do in a room: raise a hand, type, pick a line, tap Same question.
import { useConvex, useMutation, useQuery } from "convex/react";
import { useEffect, useRef, useState } from "react";
import { api } from "../convex/_generated/api";
import { browserId, keep, recall } from "./keep";
import { readRefusal, type Refusal } from "./refusal";
import type { Room } from "./useRoom";
import { whatNow, type Hand } from "./whatNow";
import { linesFor } from "./words";

const MOST_IN_NAME = 20;
export const MOST_IN_QUESTION = 1000;
/** How often the room hears that someone's still typing. */
const SAY_SO = 5000;
export const letters = (text: string) => Array.from(text).length;

/** In the middle of their own turn. */
export const hasFloor = (hand: Hand | undefined) =>
  ["up", "opening", "talking", "picking"].includes(hand?.state ?? "");

/** In line, or in the middle of their turn. */
export const inPlay = (hand: Hand | undefined) => hand?.state === "waiting" || hasFloor(hand);

export type Turn = NonNullable<ReturnType<typeof useTurn>>;

/** Null while it loads, or when there's no room yet. */
export function useTurn(room: Room | undefined) {
  const code = room?.code ?? "";
  const [browser] = useState(browserId);
  const me = { code, browser };

  const view = useQuery(api.floor.stage, room ? { code } : "skip");
  const hand = useQuery(api.line.mine, room ? me : "skip");
  const said = useQuery(api.words.mySentences, room ? me : "skip");
  const tapped = useQuery(api.words.tappedSame, room ? me : "skip");
  const line = useQuery(api.line.list, room ? { code } : "skip");

  const convex = useConvex();
  const raise = useMutation(api.line.raise);
  const lower = useMutation(api.line.lower);
  const type = useMutation(api.floor.type);
  const stillTyping = useMutation(api.floor.stillTyping);
  const finish = useMutation(api.floor.finish);
  const skip = useMutation(api.floor.skip);
  const ask = useMutation(api.words.ask);
  const choose = useMutation(api.words.choose);
  const same = useMutation(api.words.same);

  const [name, setName] = useState(() => recall("name") ?? "");
  const [named, setNamed] = useState(() => recall("name") !== null);
  const [naming, setNaming] = useState(false);
  // The step whose screen they've put away. The next step brings screens back.
  const [putAway, setPutAway] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [refused, setRefused] = useState<Refusal>();
  // Kept with its room, so a reload in the middle of typing loses nothing.
  const [draft, setDraft] = useState(() => recall("draft") ?? "");
  const text = draft.startsWith(code) ? draft.slice(code.length) : "";
  const begun = text !== "";
  const told = useRef({ begun, at: 0 });

  // It's up, so the box starts empty next time.
  const mine = Boolean(said?.question);
  if (mine && begun) setDraft("");
  useEffect(() => {
    if (mine) keep("draft", null);
  }, [mine]);

  if (!room || !view || hand === undefined || said === undefined || tapped === undefined || !line) {
    return null;
  }

  const { step } = view;
  const thisStep = `${code}:${step}`;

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
    setPutAway(thisStep);
    return raise({ ...me, name });
  }

  function write(typed: string) {
    // One line, because that's how it goes up.
    const oneLine = typed.replace(/\s*\n\s*/g, " ");
    setDraft(code + oneLine);
    keep("draft", oneLine ? code + oneLine : null);
    const begun = oneLine !== "";
    if (begun === told.current.begun && Date.now() - told.current.at < SAY_SO) return;
    told.current = { begun, at: Date.now() };
    // If this one is lost, the next letters say it again.
    stillTyping({ ...me, begun }).catch(() => {});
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
      mine,
      tapped: tapped === true,
      named,
      naming,
      putAway: putAway === thisStep,
    }),
    /** What's on the stage is theirs. */
    onStage: mine || hasFloor(hand),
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
      setPutAway(thisStep);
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
      void tap(
        () => raise({ ...me, name }),
        async () => {
          const now = await convex.query(api.line.mine, me);
          if (now?.state === "up") await type({ ...me, begun });
        },
      ),
    leave: () => void tap(() => lower(me)),
    type: () => void tap(() => type({ ...me, begun })),
    putUp: () => void tap(() => ask({ ...me, question: text })),
    finish: () => void tap(() => finish(me)),
    skip: () => void tap(() => skip(me)),
    askAgain: () => void tap(() => skip(me), raiseHand),
    choose: (sentence: number) => void tap(() => choose({ ...me, sentence })),
    same: () => void tap(() => same({ ...me, step, leaveLine: false })),
  };
}
