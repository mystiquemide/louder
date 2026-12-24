// Remembers which event had its lights down, so its big screen is dark from the first moment.
import { useEffect } from "react";
import { keep, recall } from "./keep";

export function useDark(code: string, room?: { dark: boolean }) {
  const dark = room?.dark;
  useEffect(() => {
    if (dark) keep("dark", code);
    else if (dark === false && recall("dark") === code) keep("dark", null);
  }, [code, dark]);
  return dark ?? recall("dark") === code;
}
