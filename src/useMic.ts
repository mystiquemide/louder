// This phone's mic, kept in step with the turn it belongs to.
import { useConvex, type ConvexReactClient } from "convex/react";
import { useEffect, useMemo, useRef, useSyncExternalStore } from "react";
import { api } from "../convex/_generated/api";
import { useLost, usePassed } from "./clock";
import { listen } from "./lib/listen";
import { reportMic } from "./lib/report";
import { makeMic } from "./lib/talk";
import type { View } from "./parts/Stage";
import type { Hand } from "./whatNow";

export function useMic({
  code,
  browser,
  hand,
  view,
}: {
  code: string;
  browser: string;
  hand: Hand | undefined;
  view: View | null | undefined;
}) {
  const convex = useConvex();
  const mic = useMemo(
    () => makeMic(roomFor(convex, { code, browser }), reportMic),
    [convex, code, browser],
  );
  const now = useSyncExternalStore(mic.watch, mic.now);

  // The mic never outlives the turn, the page, or a screen the host has cleared.
  const theirs =
    ["up", "opening", "talking"].includes(hand?.state ?? "") && view?.stage !== "cleared";
  useEffect(() => {
    if (!theirs) return;
    return () => mic.reset();
  }, [mic, theirs]);

  // Time's up when the clock says so here, or when the room does. That moves the end to right now.
  const endsAt = view?.endsAt ?? undefined;
  const up = usePassed(endsAt);
  const talking = hand?.state === "talking" && now.is === "on";
  const promised = useRef<number>(undefined);
  useEffect(() => {
    if (!talking) promised.current = undefined;
    else {
      promised.current ??= endsAt;
      if (up || endsAt !== promised.current) void mic.finish();
    }
  }, [mic, talking, up, endsAt]);

  // Without the internet nobody can hear them. It carries on by itself once they're back.
  const lost = useLost();
  const dropped = now.trouble === "offline" && theirs && !lost;
  useEffect(() => {
    if (lost) mic.offline();
  }, [mic, lost, now.is]);
  useEffect(() => {
    if (dropped) void mic.start(mic.now().words);
  }, [mic, dropped]);

  // A busy mic is free again when its wait is over.
  const free = usePassed(now.trouble === "busy" ? now.until : undefined);
  useEffect(() => {
    if (free) mic.clear();
  }, [mic, free]);

  return { ...mic, now };
}

const roomFor = (convex: ConvexReactClient, me: { code: string; browser: string }) => ({
  open: listen,
  talk: () => convex.mutation(api.floor.talk, me),
  getPass: () => convex.action(api.mic.getPass, me),
  listening: () => convex.mutation(api.floor.listening, me),
  save: (said: string[]) => {
    const words = said.map((text) => ({ text, size: 0 as const }));
    return convex.mutation(api.words.save, { ...me, words, save: Date.now() });
  },
  finish: () => convex.mutation(api.floor.finish, me),
  lastWordsSaved: () => convex.mutation(api.floor.lastWordsSaved, me),
});
