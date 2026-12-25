// @vitest-environment edge-runtime
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { api, internal } from "../convex/_generated/api";
import { browser, jpeg, SECOND, startBackend, type Backend } from "./helpers";

const PAGE = "https://event.example.com/";
const SHARED = "https://cdn.example.com/share.jpg";

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime("2026-12-24T12:00:00Z");
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

async function savedPage(picture: string | undefined = SHARED) {
  const t = startBackend();
  await t.mutation(internal.names.keepCopy, { url: PAGE, names: [], picture });
  return t;
}
const get = (t: Backend, who = "host", url = PAGE) =>
  t.action(api.pictures.fromPage, { browser: browser(who), url });

/** Stands in for the other site. Gives back the addresses it was asked for. */
function pretend(answer: (address: string, init: RequestInit) => Response | Promise<Response>) {
  const asked: string[] = [];
  vi.stubGlobal("fetch", async (address: string, init: RequestInit) => {
    asked.push(address);
    expect(init.redirect).toBe("manual");
    return await answer(address, init);
  });
  return asked;
}
const sendTo = (Location: string) => new Response(null, { status: 302, headers: { Location } });

test("the picture comes back whole, through redirects between public sites", async () => {
  const t = await savedPage();
  const asked = pretend((address) => (address === SHARED ? sendTo("/real.jpg") : new Response(jpeg(5000))));
  expect((await get(t))?.byteLength).toBe(5000);
  expect(asked).toEqual([SHARED, "https://cdn.example.com/real.jpg"]);
});

test("a redirect to anywhere private, or one that never ends, gives nothing", async () => {
  const t = await savedPage();
  for (const to of ["http://169.254.169.254/latest", "http://localhost/a.jpg", "file:///etc/passwd", "https://me:pw@example.com"]) {
    const asked = pretend(() => sendTo(to));
    expect(await get(t)).toBeNull();
    expect(asked).toEqual([SHARED]);
  }
  const asked = pretend(() => sendTo(SHARED));
  expect(await get(t)).toBeNull();
  expect(asked).toHaveLength(6);
});

test("only real pictures under 10 MB get through", async () => {
  const t = await savedPage();
  for (const answer of [
    () => new Response("<svg></svg>", { headers: { "Content-Type": "image/svg+xml" } }),
    () => new Response(""),
    () => new Response(jpeg(10_000_001)),
    () => new Response(jpeg(), { status: 404 }),
    () => Promise.reject(new TypeError("offline")),
  ]) {
    pretend(answer);
    expect(await get(t)).toBeNull();
  }
});

test("it stops waiting at 10 seconds", async () => {
  const t = await savedPage();
  pretend((_, { signal }) => new Promise((_, no) => signal!.addEventListener("abort", () => no(signal!.reason))));
  let settled = false;
  const slow = get(t).finally(() => (settled = true));
  await vi.advanceTimersByTimeAsync(10 * SECOND - 1);
  expect(settled).toBe(false);
  await vi.advanceTimersByTimeAsync(1);
  expect(await slow).toBeNull();
});

test("a page we haven't read, or one with no picture, is never visited", async () => {
  const asked = pretend(() => new Response(jpeg()));
  expect(await get(await savedPage(), "host", "https://other.example.com")).toBeNull();
  const none = startBackend();
  await none.mutation(internal.names.keepCopy, { url: PAGE, names: [] });
  expect(await get(none)).toBeNull();
  expect(asked).toEqual([]);
});

test("15 a day from one browser", async () => {
  const t = await savedPage();
  const asked = pretend(() => new Response(jpeg()));
  for (let i = 0; i < 15; i++) expect(await get(t)).not.toBeNull();
  expect(await get(t)).toBeNull();
  expect(await get(t, "someone else")).not.toBeNull();
  expect(asked).toHaveLength(16);
});
