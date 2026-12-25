// Everything one person can do in a room: raise a hand, type, pick a line, tap Same question.
import { useConvex, useMutation, useQuery } from "convex/react";
import { useEffect, useRef, useState } from "react";
import { api } from "../convex/_generated/api";
import { browserId, keep, recall } from "./keep";
import { isPhone } from "./micHelp";
import { readRefusal, type Refusal } from "./refusal";
import { useMic } from "./useMic";
import type { Room } from "./useRoom";
import { whatNow, type Hand, type Now } from "./whatNow";
import { linesFor } from "./words";

const MOST_IN_NAME = 20;
export const MOST_IN_QUESTION = 1000;
/** How often the room hears that someone's still typing, or still there. */
const SAY_SO = 5000;
export const letters = (text: string) => Array.from(text).length;

/** In the middle of their own turn. */
export const hasFloor = (hand: Hand | undefined) =>
  ["up", "opening", "talking", "picking"].includes(hand?.state ?? "");

/** Screens that stay put when the Wi-Fi drops, because they hold someone's words. */
export const holdsWords = (now: Now | undefined) =>
  now !== undefined && ["typing", "editing", "opening", "listening", "no-mic"].includes(now);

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
  // Shown before the room answers, so typing opens even with no internet.
  const type = useMutation(api.floor.type).withOptimisticUpdate((now, { code, browser }) => {
    const mine = now.getQuery(api.line.mine, { code, browser });
    if (!mine || mine.state === "waiting") return;
    const typing = { ...mine, state: "opening" as const, using: "typed" as const };
    now.setQuery(api.line.mine, { code, browser }, typing);
  });
  const stillTyping = useMutation(api.floor.stillTyping);
  const stillHere = useMutation(api.floor.stillHere);
  const skip = useMutation(api.floor.skip);
  const ask = useMutation(api.words.ask);
  const choose = useMutation(api.words.choose);
  const edit = useMutation(api.words.edit);
  const takeDown = useMutation(api.words.takeDown);
  const same = useMutation(api.words.same);

  const [name, setName] = useState(() => recall("name") ?? "");
  const [named, setNamed] = useState(() => recall("name") !== null);
  const [naming, setNaming] = useState(false);
  // The step whose screen they've put away. The next step brings screens back.
  const [putAway, setPutAway] = useState<string>();
  // The step whose question they're fixing. If the room moves on first, their words are kept.
  const [fixing, setFixing] = useState<string>();
  const [down, setDown] = useState(false);
  // The step they asked to see how to turn the mic on in.
  const [helping, setHelping] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [refused, setRefused] = useState<Refusal>();
  // Kept with its room, so a reload in the middle of typing loses nothing.
  const [draft, setDraft] = useState(() => recall("draft") ?? "");
  const text = draft.startsWith(code) ? draft.slice(code.length) : "";
  const begun = text !== "";
  const told = useRef({ begun, at: 0 });

  const thisStep = `${code}:${view?.step}`;
  const editing = fixing === thisStep;
  // The last step they had the floor for. Closing a turn takes two, so a thank you right after is theirs.
  const [had, setHad] = useState(-9);
  if (view && hasFloor(hand) && had !== view.step) setHad(view.step);
  const thanked = view?.stage === "thanks" && view.step - had <= 2;
  // It's up, so the box starts empty next time.
  const mine = Boolean(said?.question);
  const sent = mine && !editing;
  if (sent && begun) setDraft("");
  // A new turn has news of its own, so what happened to the last question is over.
  if (hasFloor(hand) && (fixing || down)) {
    setFixing(undefined);
    setDown(false);
  }
  useEffect(() => {
    if (sent) keep("draft", null);
  }, [sent]);

  // With the typing box open, so the line only moves on early if they've really gone.
  const boxOpen = hand?.state === "opening" && hand.using === "typed";
  useEffect(() => {
    if (!boxOpen) return;
    // One that's lost doesn't matter, because the next one says it again.
    const timer = setInterval(() => stillHere({ code, browser }).catch(() => {}), SAY_SO);
    return () => clearInterval(timer);
  }, [boxOpen, code, browser, stillHere]);

  const mic = useMic({ code, browser, hand, view });

  if (!room || !view || hand === undefined || said === undefined || tapped === undefined || !line) {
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

  /** Their first letter is always news, because it starts the clock. */
  function startTyping() {
    told.current = { begun, at: 0 };
    return type({ ...me, begun });
  }

  /** Not awaited, so typing stays one tap away while the mic opens. */
  function startTalking() {
    const said = view!.words.map((one) => one.text);
    const kept = hand?.state === "talking" ? (mic.now.words.length > 0 ? mic.now.words : said) : [];
    void mic.start(kept, room!.names);
  }

  function putAwayNow() {
    setPutAway(thisStep);
    setFixing(undefined);
    setDown(false);
  }

  function raiseHand() {
    keep("name", name.trim());
    setNamed(true);
    setNaming(false);
    putAwayNow();
    return raise({ ...me, name });
  }

  function fill(oneLine: string) {
    setDraft(code + oneLine);
    keep("draft", oneLine ? code + oneLine : null);
  }

  function write(typed: string) {
    // One line, because that's how it goes up.
    const oneLine = typed.replace(/\s*\n\s*/g, " ");
    fill(oneLine);
    if (editing) return;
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
      mic: mic.now,
      hand,
      view,
      mine,
      tapped: tapped === true,
      named,
      naming,
      putAway: putAway === thisStep,
      editing,
      after: fixing && !editing ? "off" : down ? "down" : null,
    }),
    /** Their question is on the screen, so they can fix it or take it down. */
    canFix: mine && view.stage === "question",
    /** What's on the stage is theirs. */
    onStage: mine || hasFloor(hand) || thanked,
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
      putAwayNow();
    },
    /** Raises a hand, asking who they are first if we've never been told. */
    raise: () => {
      if (named || naming) return void tap(raiseHand);
      setRefused(undefined);
      setFixing(undefined);
      setDown(false);
      setNaming(true);
    },
    joinLine: () => void tap(raiseHand),
    /** For the computer: straight to typing if nobody's ahead, or into the line. */
    raiseAndType: () =>
      void tap(
        () => {
          setFixing(undefined);
          setDown(false);
          return raise({ ...me, name });
        },
        async () => {
          const now = await convex.query(api.line.mine, me);
          if (now?.state === "up") await startTyping();
        },
      ),
    leave: () => void tap(() => lower(me)),
    mic: mic.now,
    loudness: mic.loudness,
    resetMic: mic.reset,
    /** Their browser says the mic is on now, so they get the button back. */
    micTurnedOn: mic.clear,
    showMicHelp: () => setHelping(thisStep),
    seesMicHelp: helping === thisStep || !isPhone(),
    talk: startTalking,
    /** For the computer: straight to the mic if nobody's ahead, or into the line. */
    raiseAndTalk: () =>
      void tap(
        () => {
          setFixing(undefined);
          setDown(false);
          return raise({ ...me, name });
        },
        async () => {
          const now = await convex.query(api.line.mine, me);
          if (now?.state === "up") startTalking();
        },
      ),
    type: () =>
      void tap(async () => {
        // Whatever they'd said goes in the box, so nothing's lost.
        const { words } = mic.now;
        mic.reset();
        if (!begun && words.length > 0) fill(words.join(" "));
        told.current = { begun: begun || words.length > 0, at: 0 };
        await type({ ...me, begun: told.current.begun });
      }),
    putUp: () =>
      void tap(async () => {
        if (!editing) return ask({ ...me, question: text });
        await edit({ ...me, question: text });
        setFixing(undefined);
      }),
    edit: () => {
      fill(said?.sentences.join(" ") ?? "");
      setFixing(thisStep);
    },
    keepOld: () => setFixing(undefined),
    takeDown: () =>
      void tap(async () => {
        await takeDown(me);
        setFixing(undefined);
        setDown(true);
      }),
    finish: mic.finish,
    skip: () => void tap(() => skip(me)),
    /** Gives up the turn they're in, if they're in one, and gets back in line. */
    startOver: () =>
      void tap(async () => {
        if (hand?.state === "picking") await skip(me);
        else if (hasFloor(hand)) await lower(me);
        await raiseHand();
      }),
    askAgain: () => void tap(() => skip(me), raiseHand),
    choose: (sentence: number) => void tap(() => choose({ ...me, sentence })),
    same: () => void tap(() => same({ ...me, step, leaveLine: false })),
  };
}
