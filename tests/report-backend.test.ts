// @vitest-environment edge-runtime
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { api, internal } from "../convex/_generated/api";
import { browser, SECOND, startBackend, wait, type Backend } from "./helpers";

const PRIVATE = ["dana", "secret-night", "example.com", "pretend-key", "browser-", "public-key"];

let sent: { url: string; body: string; headers: Headers }[];
let sentry: () => Response | Promise<Response>;

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime("2026-12-24T12:00:00Z");
  vi.stubEnv("FIRECRAWL_API_KEY", "pretend-key");
  vi.stubEnv("SENTRY_DSN", "https://public-key@sentry.example/42");
  vi.stubEnv("CONVEX_CLOUD_URL", "https://quiet-fox-1.convex.cloud");
  sent = [];
  sentry = () => new Response("{}");
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

/** Sentry answers one way, and everything else on the web another. */
function pretend(answer: (init: RequestInit) => Response | Promise<Response>) {
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    if (!url.startsWith("https://sentry.example/")) return await answer(init);
    sent.push({ url, body: init.body as string, headers: new Headers(init.headers) });
    return await sentry();
  });
}
let page = 0;
const read = async (t: Backend) => {
  const url = `https://example.com/secret-night/${page++}`;
  const result = await t.action(api.names.read, { browser: browser(`dana ${page}`), url });
  await wait(t, 1);
  return result;
};
const kinds = () => sent.map(({ body }) => JSON.parse(body.split("\n")[2]).exception.values[0]);
const no = (status: number, more: object = {}) => () =>
  Response.json({ success: false, error: "Dana's page at example.com", ...more }, { status });

test("Firecrawl failing is told, with nothing private in it", async () => {
  const t = startBackend();
  for (const answer of [
    no(402),
    no(401),
    () => new Response("<html>dana</html>", { status: 502 }),
    () => Response.json({ success: true, data: { json: { people: ["Dana"] } } }),
    () => Promise.reject(new TypeError("no way to example.com")),
  ]) {
    pretend(answer);
    expect(await read(t)).toEqual({ result: "won't open" });
  }
  const value = "reading an event page";
  expect(kinds()).toEqual([
    { type: "OutOfCredits", value: `${value}, status 402` },
    { type: "Refused", value: `${value}, status 401` },
    { type: "Refused", value: `${value}, status 502` },
    { type: "StrangeAnswer", value },
    { type: "Unreachable", value },
  ]);
  expect(sent[0].url).toBe("https://sentry.example/api/42/envelope/");
  expect(sent[0].headers.get("X-Sentry-Auth")).toContain("sentry_key=public-key");
  for (const { body } of sent) {
    for (const word of PRIVATE) expect(body.toLowerCase()).not.toContain(word);
  }
});

test("running out of time is told too", async () => {
  const t = startBackend();
  pretend(({ signal }) => new Promise((_, no) => signal!.addEventListener("abort", () => no(signal!.reason))));
  const slow = t.action(api.names.read, { browser: browser("dana"), url: "https://example.com" });
  await vi.advanceTimersByTimeAsync(20 * SECOND);
  expect(await slow).toEqual({ result: "won't open" });
  await wait(t, 1);
  expect(kinds()).toMatchObject([{ type: "TimedOut" }]);
});

test("a page's own trouble isn't an error", async () => {
  const t = startBackend();
  for (const answer of [
    () => Response.json({ success: true, data: { json: { names: [] }, metadata: { statusCode: 404 } } }),
    no(500, { code: "SCRAPE_DNS_RESOLUTION_ERROR" }),
    no(403, { code: "UNSUPPORTED_SITE" }),
  ]) {
    pretend(answer);
    expect(await read(t)).toEqual({ result: "won't open" });
  }
  expect(sent).toEqual([]);
});

test("a picture that won't download is told, and one that isn't there isn't", async () => {
  const t = startBackend();
  const url = "https://example.com/";
  await t.mutation(internal.names.keepCopy, { url, names: [], picture: `${url}dana.jpg` });
  for (const answer of [no(404), no(503), () => new Response("not a picture")]) {
    pretend(answer);
    expect(await t.action(api.pictures.fromPage, { browser: browser("dana"), url })).toBeNull();
    await wait(t, 1);
  }
  const value = "fetching a page's picture";
  expect(kinds()).toEqual([
    { type: "Refused", value: `${value}, status 503` },
    { type: "StrangeAnswer", value },
  ]);
  for (const word of PRIVATE) expect(JSON.stringify(sent.map((one) => one.body)).toLowerCase()).not.toContain(word);
});

test("without an address nothing is sent", async () => {
  vi.stubEnv("SENTRY_DSN", "");
  const t = startBackend();
  pretend(no(402));
  expect(await read(t)).toEqual({ result: "won't open" });
  await t.action(internal.report.send, { where: "getting a mic pass", what: "TimedOut" });
  expect(sent).toEqual([]);
});

test("nobody notices when Sentry is down", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const t = startBackend();
  pretend(no(402));
  sentry = () => Promise.reject(new TypeError("offline"));
  expect(await read(t)).toEqual({ result: "won't open" });
  expect(sent).toHaveLength(1);
});

test("the same problem goes once an hour, and 20 go in a day", async () => {
  const t = startBackend();
  pretend(() => new Response());
  const send = (status: number) =>
    t.action(internal.report.send, { where: "reading an event page", what: "Refused", status });
  await send(500);
  await send(500);
  expect(sent).toHaveLength(1);
  vi.setSystemTime("2026-12-24T13:00:00Z");
  await send(500);
  expect(sent).toHaveLength(2);
  for (let status = 501; status < 530; status++) await send(status);
  expect(sent).toHaveLength(20);
});
