// The holiday look: on from December 1 to January 6 unless someone chose otherwise.
import { useSyncExternalStore } from "react";
import { keep, recall } from "./keep";

const changed = new Set<() => void>();

export function inSeason(today: Date) {
  const month = today.getMonth();
  return month === 11 || (month === 0 && today.getDate() <= 6);
}

function isOn() {
  const chosen = recall("holiday");
  return chosen === null ? inSeason(new Date()) : chosen === "on";
}

export function useHoliday() {
  const on = useSyncExternalStore((tell) => {
    changed.add(tell);
    return () => changed.delete(tell);
  }, isOn);
  const flip = () => {
    keep("holiday", on ? "off" : "on");
    changed.forEach((tell) => tell());
  };
  return [on, flip] as const;
}
