// How to turn the mic on in each browser, and a guess at which one this is.
// The steps come from the help pages of Apple, Google, Microsoft and Mozilla.
import type { IconName } from "./parts/Icon";

/** What a step's small picture shows. */
export type Picture =
  | { bar: IconName; end?: boolean }
  | { row: string; set?: string; icon?: IconName }
  | { switch: string };

/** Words between stars are bold. */
type Help = { name: string; steps: { picture: Picture; says: string }[]; still: string };

const allow: Picture = { row: "Microphone", set: "Allow" };
const setToAllow = "Set *Microphone* to *Allow*.";
const COMPUTER =
  "Your computer may be blocking the browser. On Windows, open *Settings*, *Privacy & security*, *Microphone*, and let desktop apps use it. On a Mac, open *System Settings*, *Privacy & Security*, *Microphone*, and turn on your browser.";

export const HELP = {
  "ios-safari": {
    name: "Safari on iPhone",
    steps: [
      { picture: { bar: "page" }, says: "Tap the page menu button, on the left of the search field." },
      { picture: { row: "Website Settings" }, says: "Tap *Website Settings*." },
      { picture: allow, says: setToAllow },
    ],
    still:
      "Your phone may be blocking Safari. Open *Settings*, tap *Apps*, then *Safari*, then *Microphone*, and pick *Ask*.",
  },
  "ios-chrome": {
    name: "Chrome on iPhone",
    steps: [
      { picture: { bar: "mic-off" }, says: "Tap the small mic on the left of the address bar." },
      { picture: { switch: "Microphone" }, says: "Turn the microphone on." },
    ],
    still:
      "No mic there? Your phone is blocking Chrome. Open *Settings*, tap *Privacy & Security*, then *Microphone*, and turn on *Chrome*.",
  },
  android: {
    name: "Chrome on Android",
    steps: [
      { picture: { bar: "dots", end: true }, says: "Tap the three dots by the address bar." },
      { picture: { row: "Permissions" }, says: "Tap *Site controls*, then *Permissions*." },
      { picture: allow, says: "Tap *Microphone* and allow it." },
    ],
    still:
      "Your phone may be blocking Chrome. Open *Settings*, tap *Apps*, then *Chrome*, then *Permissions*, and allow *Microphone*.",
  },
  chrome: {
    name: "Chrome on a computer",
    steps: [
      { picture: { bar: "sliders" }, says: "Click the small icon on the left of the web address." },
      { picture: { row: "Site settings" }, says: "Click *Site settings*." },
      { picture: allow, says: "Set *Microphone* to *Allow*, then come back here." },
    ],
    still: COMPUTER,
  },
  edge: {
    name: "Edge",
    steps: [
      { picture: { bar: "lock" }, says: "Click the lock in the address bar." },
      { picture: allow, says: setToAllow },
    ],
    still: COMPUTER,
  },
  "mac-safari": {
    name: "Safari on a Mac",
    steps: [
      { picture: { bar: "page" }, says: "Click the page menu button, on the left of the search field." },
      { picture: { row: "Website Settings" }, says: "Click *Website Settings*." },
      { picture: allow, says: setToAllow },
    ],
    still: COMPUTER,
  },
  firefox: {
    name: "Firefox",
    steps: [
      { picture: { bar: "mic-off" }, says: "Click the crossed-out mic on the left of the web address." },
      { picture: { row: "Microphone", set: "Blocked", icon: "x" }, says: "Click the *X* next to *Blocked*." },
      { picture: { row: "Allow" }, says: "Press *Try again* here and pick *Allow*." },
    ],
    still: COMPUTER,
  },
  other: {
    name: "Another browser",
    steps: [
      { picture: { bar: "lock" }, says: "Look for a small icon on the left of the web address and tap it." },
      { picture: allow, says: "Find *Microphone* and set it to *Allow*." },
    ],
    still:
      "If you can’t find it, open your device’s settings, look for *Privacy*, then *Microphone*, and turn on your browser.",
  },
} satisfies Record<string, Help>;

export type Browser = keyof typeof HELP;
export const isBrowser = (one: string | null): one is Browser => one !== null && one in HELP;

type Device = Pick<Navigator, "userAgent" | "maxTouchPoints"> & {
  /** Newer Chrome and its relatives say who they really are. */
  userAgentData?: { brands: { brand: string }[] };
  brave?: unknown;
};

/** An iPad says it's a Mac, but no Mac has a touch screen. */
const isApplePhone = ({ userAgent, maxTouchPoints }: Device) =>
  /iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1);

export const isPhone = (device: Device = navigator) =>
  isApplePhone(device) || /Android|Mobile/.test(device.userAgent);

/** Anything we're not sure of is Another browser, and the list is one tap away. */
export function whichBrowser(device: Device = navigator): Browser {
  const { userAgent: says, maxTouchPoints, userAgentData, brave } = device;
  if (brave) return "other";
  if (isApplePhone(device)) {
    if (/CriOS/.test(says)) return "ios-chrome";
    // The others put their own name in, where Safari only has these.
    const names: string[] = says.match(/\w+(?=\/)/g) ?? [];
    const onlySafari = names.every((one) => /^(Mozilla|AppleWebKit|Version|Mobile|Safari)$/.test(one));
    return onlySafari && names.includes("Version") ? "ios-safari" : "other";
  }
  if (/Firefox/.test(says)) return isPhone(device) ? "other" : "firefox";
  if (/Chrome/.test(says)) {
    const brands = userAgentData?.brands.map(({ brand }) => brand);
    const is = (brand: string, others: RegExp) => (brands ? brands.includes(brand) : !others.test(says));
    if (/Edg\//.test(says)) return isPhone(device) ? "other" : "edge";
    if (!is("Google Chrome", /EdgA|SamsungBrowser|OPR|Vivaldi|YaBrowser|DuckDuckGo|HuaweiBrowser|; wv\)/)) return "other";
    if (/Android/.test(says)) return "android";
    // An Android phone asking for the computer's page says it's Linux.
    return /X11; Linux/.test(says) && maxTouchPoints > 1 ? "other" : "chrome";
  }
  return /Macintosh.*Version\/.*Safari/.test(says) ? "mac-safari" : "other";
}
