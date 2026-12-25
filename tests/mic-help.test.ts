import { expect, test } from "vitest";
import { HELP, isPhone, whichBrowser, type Browser } from "../src/micHelp";

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)";
const MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit";
const CHROME = "/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36";
const ANDROID = "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko)";

type Device = Parameters<typeof whichBrowser>[0];
const on = (userAgent: string, more: Partial<Device> = {}) => ({ userAgent, maxTouchPoints: 0, ...more });
const named = (brand: string) => ({ userAgentData: { brands: [{ brand: "Chromium" }, { brand }] } });
const touch = { maxTouchPoints: 5 };

const devices: [string, Browser, NonNullable<Device>][] = [
  ["Safari on iPhone", "ios-safari", on(`${IPHONE} Version/26.1 Mobile/15E148 Safari/604.1`, touch)],
  ["Chrome on iPhone", "ios-chrome", on(`${IPHONE} CriOS/143.0.0.0 Mobile/15E148 Safari/604.1`, touch)],
  ["Firefox on iPhone", "other", on(`${IPHONE} FxiOS/146.0 Mobile/15E148 Safari/605.1.15`, touch)],
  ["Edge on iPhone", "other", on(`${IPHONE} Version/26.0 EdgiOS/143.0 Mobile/15E148 Safari/604.1`, touch)],
  ["Brave on iPhone", "other", on(`${IPHONE} Version/26.1 Mobile/15E148 Safari/604.1`, { ...touch, brave: {} })],
  ["Safari on an iPad", "ios-safari", on(`${MAC}/605.1.15 (KHTML, like Gecko) Version/26.1 Safari/605.1.15`, touch)],
  ["Chrome on an iPad", "ios-chrome", on(`${MAC}/605.1.15 (KHTML, like Gecko) CriOS/143 Version/26.1 Safari/605.1.15`, touch)],
  ["Safari on a Mac", "mac-safari", on(`${MAC}/605.1.15 (KHTML, like Gecko) Version/26.1 Safari/605.1.15`)],
  ["Chrome on a Mac", "chrome", on(MAC + CHROME, named("Google Chrome"))],
  ["Edge on a computer", "edge", on(`${MAC}${CHROME} Edg/143.0.0.0`, named("Microsoft Edge"))],
  ["Brave on a computer", "other", on(MAC + CHROME, named("Brave"))],
  ["Firefox on a computer", "firefox", on("Mozilla/5.0 (X11; Linux x86_64; rv:146.0) Gecko/20100101 Firefox/146.0")],
  ["Chrome on Android", "android", on(`${ANDROID} Chrome/143.0.0.0 Mobile Safari/537.36`, { ...touch, ...named("Google Chrome") })],
  ["Samsung's browser", "other", on(`${ANDROID} SamsungBrowser/29.0 Chrome/136.0.0.0 Mobile Safari/537.36`, touch)],
  ["Edge on Android", "other", on(`${ANDROID} Chrome/143.0.0.0 Mobile Safari/537.36 EdgA/143.0.0.0`, touch)],
  ["Firefox on Android", "other", on("Mozilla/5.0 (Android 16; Mobile; rv:146.0) Gecko/146.0 Firefox/146.0", touch)],
  ["Android asking for the computer's page", "other", on(`Mozilla/5.0 (X11; Linux x86_64) AppleWebKit${CHROME}`, { ...touch, ...named("Google Chrome") })],
  ["something else", "other", on("Teapot/1.0")],
];

test.each(devices)("%s opens on %s", (_, browser, device) => {
  expect(whichBrowser(device)).toBe(browser);
});

test("an iPad is a phone here, and a computer isn't", () => {
  const phones = devices.filter(([, , device]) => isPhone(device)).map(([name]) => name);
  expect(phones).toContain("Safari on an iPad");
  expect(phones).toContain("Samsung's browser");
  expect(phones).not.toContain("Safari on a Mac");
  expect(phones).not.toContain("Firefox on a computer");
});

test("every browser has its steps, and what to do if it's still off", () => {
  for (const { steps, still } of Object.values(HELP)) {
    expect(steps.length).toBeGreaterThan(1);
    for (const says of [still, ...steps.map((step) => step.says)]) {
      // Every bold word is closed again.
      expect(says.split("*").length % 2, says).toBe(1);
    }
  }
});
