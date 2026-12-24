// The holiday look: on from December 1 to January 6 unless someone chose otherwise.
import { keep, useKept } from "./keep";

export function inSeason(today: Date) {
  const month = today.getMonth();
  return month === 11 || (month === 0 && today.getDate() <= 6);
}

export function useHoliday() {
  const chosen = useKept("holiday");
  const on = chosen === null ? inSeason(new Date()) : chosen === "on";
  return [on, () => keep("holiday", on ? "off" : "on")] as const;
}
