// A double tap counts once. The second one often lands on a button that only just took
// the first one's place, so for half a second it's ignored there. Every other tap goes through at once.

const JUST_NOW = 500;
/** How far apart two taps of a double tap can land, in pixels. */
const SAME_SPOT = 48;

type Tap = {
  at: number;
  x: number;
  y: number;
  keys: boolean;
  target: Element | null;
  /** Every button that was there when they tapped. */
  there: Map<Element, { is: string; box: DOMRect }>;
};

/** What a button does. React reuses the same element for the next screen's button. */
const whatItIs = (button: HTMLElement) =>
  `${button.closest<HTMLElement>("[data-now]")?.dataset.now} ${button.dataset.button}`;

let last: Tap | undefined;

function remember(target: Element | null, x = 0, y = 0, keys = true) {
  const buttons = [...document.querySelectorAll<HTMLElement>("button, a")];
  const there = new Map(
    buttons.map((one) => [one, { is: whatItIs(one), box: one.getBoundingClientRect() }]),
  );
  last = { at: performance.now(), x, y, keys, target, there };
}

function isEcho(target: HTMLElement, x: number, y: number, keys: boolean) {
  if (!last || performance.now() - last.at > JUST_NOW || keys !== last.keys) return false;
  if (Math.hypot(x - last.x, y - last.y) > SAME_SPOT) return false;
  // Next does something new each time, so a double tap there would skip somebody.
  if (target === last.target && target.dataset.once !== undefined) return true;
  const was = last.there.get(target);
  if (!was || was.is !== whatItIs(target)) return true;
  const { left, right, top, bottom } = was.box;
  return !keys && (x < left || x > right || y < top || y > bottom);
}

export function ignoreEchoes() {
  window.addEventListener(
    "click",
    (event) => {
      const target = (event.target as Element).closest?.<HTMLElement>("button, a");
      if (!target) return;
      const keys = event.detail === 0;
      const [x, y] = keys ? [0, 0] : [event.clientX, event.clientY];
      if (isEcho(target, x, y, keys)) {
        event.preventDefault();
        event.stopImmediatePropagation();
      } else {
        remember(target, x, y, keys);
      }
    },
    true,
  );
  // Enter in a box sends it, and a second Enter would press the next screen's button.
  // Any other key means they've moved on, so what they press next is meant.
  window.addEventListener(
    "keydown",
    (event) => {
      if (event.key !== "Enter" && event.key !== " ") {
        last = undefined;
        return;
      }
      const box = event.target instanceof Element && event.target.matches("input, textarea");
      if (box && event.key === "Enter" && !event.repeat) remember(null);
    },
    true,
  );
  // So does filling something in, even without a key, like autofill, voice or paste.
  window.addEventListener("input", () => (last = undefined), true);
}
