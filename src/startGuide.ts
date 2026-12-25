// Which of a host's first three things are done, and whether to show them at all.
import { useEffect } from "react";
import { keep, useKept } from "./keep";
import type { View } from "./parts/Stage";

const GUIDE = "hostGuide";
const DONE = "done";

/** This browser opened an event's big screen, or pressed Next after a question. */
export const didOpenScreen = (code: string) => keep("openedScreen", code);
export const didPressNext = (code: string) => keep("pressedNext", code);

/** Which of the three are done, or null once the guide has nothing left to say. */
export function useStartGuide(code: string, view: View | undefined | null) {
  const over = useKept(GUIDE) === DONE;
  const opened = useKept("openedScreen") === code;
  // The room only moves off its first step when a hand goes up.
  const raised = (view?.step ?? 0) > 0;
  const next = useKept("pressedNext") === code;
  const all = opened && raised && next;
  useEffect(() => {
    if (all) closeStartGuide();
  }, [all]);
  return over || all ? null : [opened, raised, next];
}

/** Closes it for good. */
export const closeStartGuide = () => keep(GUIDE, DONE);
