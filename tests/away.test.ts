import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { whenAway } from "../src/lib/away";

let page: EventTarget & { hidden: boolean };
const then = vi.fn();
const hide = (hidden: boolean) => {
  page.hidden = hidden;
  page.dispatchEvent(new Event("visibilitychange"));
};

beforeEach(() => {
  vi.useFakeTimers();
  then.mockClear();
  page = Object.assign(new EventTarget(), { hidden: false });
  vi.stubGlobal("document", page);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test("two seconds in another app is leaving, and it's said once", () => {
  whenAway(then);
  hide(true);
  vi.advanceTimersByTime(1900);
  expect(then).not.toHaveBeenCalled();
  vi.advanceTimersByTime(200);
  expect(then).toHaveBeenCalledOnce();
  hide(false);
  hide(true);
  vi.advanceTimersByTime(10_000);
  expect(then).toHaveBeenCalledOnce();
});

test("turning the phone or a quick notification isn't, however many there are", () => {
  whenAway(then);
  for (let i = 0; i < 5; i++) {
    hide(true);
    vi.advanceTimersByTime(1500);
    hide(false);
    vi.advanceTimersByTime(100);
  }
  vi.advanceTimersByTime(10_000);
  expect(then).not.toHaveBeenCalled();
});

test("a phone that froze the page finds out on the way back", () => {
  whenAway(then);
  hide(true);
  vi.setSystemTime(Date.now() + 60_000);
  hide(false);
  expect(then).toHaveBeenCalledOnce();
});

test("nothing happens once the mic is off anyway", () => {
  const stop = whenAway(then);
  hide(true);
  stop();
  vi.advanceTimersByTime(10_000);
  expect(then).not.toHaveBeenCalled();
});
