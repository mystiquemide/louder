// @vitest-environment jsdom
import { beforeAll, beforeEach, expect, test, vi } from "vitest";
import { ignoreEchoes } from "../src/oneTap";

const pressed: string[] = [];
const at = (x: number, y: number) => ({ bubbles: true, cancelable: true, detail: 1, clientX: x, clientY: y });
const tap = () => document.querySelector("button")!.dispatchEvent(new MouseEvent("click", at(200, 700)));

/** The next screen's button takes the last one's place, and React keeps the element. */
function show(now: string, button: string) {
  document.querySelector("main")!.dataset.now = now;
  document.querySelector("button")!.dataset.button = button;
}

beforeAll(() => {
  vi.useFakeTimers({ toFake: ["performance"] });
  ignoreEchoes();
});
beforeEach(() => {
  vi.advanceTimersByTime(5000);
  pressed.length = 0;
  document.body.innerHTML = "<main><input><button></button></main>";
  const button = document.querySelector("button")!;
  button.getBoundingClientRect = () => new DOMRect(0, 650, 400, 100);
  button.addEventListener("click", () => pressed.push(button.dataset.button!));
  show("guide", "got-it");
  tap();
  show("name", "raise");
});

test("a double tap doesn't press the next screen's button", () => {
  vi.advanceTimersByTime(300);
  tap();
  expect(pressed).toEqual(["got-it"]);
});

test("a name filled in at once still lets them raise their hand", () => {
  vi.advanceTimersByTime(100);
  document.querySelector("input")!.dispatchEvent(new Event("input", { bubbles: true }));
  tap();
  expect(pressed).toEqual(["got-it", "raise"]);
});

test("a quick second tap goes through after half a second", () => {
  vi.advanceTimersByTime(600);
  tap();
  expect(pressed).toEqual(["got-it", "raise"]);
});
