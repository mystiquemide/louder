// @vitest-environment edge-runtime
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { api, internal } from "../convex/_generated/api";
import { browser, makeRoom, refusal, SECOND, startBackend, type Backend } from "./helpers";
import { BUILD_BREAK } from "./saved-names";

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime("2026-12-24T12:00:00Z");
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

const page = (names: unknown, statusCode = 200, title?: unknown) =>
  Response.json({ success: true, data: { json: { names, title }, metadata: { statusCode } } });

/** Stands in for Firecrawl. */
function pretend(answer: (init: RequestInit) => Response | Promise<Response>) {
  vi.stubEnv("FIRECRAWL_API_KEY", "pretend-key");
  const calls: { url: string; init: RequestInit }[] = [];
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    return await answer(init);
  });
  return calls;
}

const read = (t: Backend, url: string, who = "a") => t.action(api.names.read, { browser: browser(who), url });

test("names found, asked for the right way", async () => {
  const calls = pretend(() => page(["Dana Reyes", "Miles O'Brien"]));
  expect(await read(startBackend(), "https://event.example.com/night#talks")).toEqual({
    result: "found",
    names: ["Dana Reyes", "Miles O'Brien"], picture: false
  });
  expect(calls).toHaveLength(1);
  expect(calls[0].url).toBe("https://api.firecrawl.dev/v2/scrape");
  expect(new Headers(calls[0].init.headers).get("Authorization")).toBe("Bearer pretend-key");
  expect(JSON.parse(calls[0].init.body as string)).toEqual({
    url: "https://event.example.com/night",
    formats: [
      {
        type: "json",
        prompt: expect.stringMatching(/title.*names of the people speaking/),
        schema: {
          type: "object",
          properties: { title: { type: "string" }, names: { type: "array", items: { type: "string" } } },
          required: ["title", "names"],
        },
      },
    ],
  });
});

test("the saved answer for a real event page comes through whole", async () => {
  pretend(() => page(BUILD_BREAK));
  expect(await read(startBackend(), "https://buildbreak.sh")).toEqual({ result: "found", names: BUILD_BREAK, picture: false });
});

test("the title comes back with the names, from our copy too, and in the one request", async () => {
  const t = startBackend();
  const calls = pretend(() => page(["Dana Reyes"], 200, "  Maple Street\n town   hall "));
  const found = { result: "found", title: "Maple Street town hall", names: ["Dana Reyes"], picture: false };
  expect(await read(t, "https://event.example.com")).toEqual(found);
  expect(await read(t, "https://event.example.com")).toEqual(found);
  expect(calls).toHaveLength(1);
});

test("no clear title means none, and a long one is cut between words to fit the box", async () => {
  const t = startBackend();
  const titles: [unknown, string | undefined][] = [
    [undefined, undefined], ["", undefined], [" \n ", undefined], ["2026", undefined], ["N/A", undefined],
    [7, undefined], [["Town hall"], undefined], ["Node.js night", "Node.js night"],
    ["<b>Hi</b>", "<b>Hi</b>"], ["a".repeat(80), "a".repeat(80)], ["a".repeat(200), "a".repeat(80)],
    [`${"a".repeat(70)} ${"b".repeat(30)}`, "a".repeat(70)], [`${"a".repeat(79)}😀b`, "a".repeat(79)],
  ];
  for (const [i, [said, kept]] of titles.entries()) {
    pretend(() => page([], 200, said));
    const got = await read(t, `https://example.com/${i}`, `reader ${i}`);
    expect(got).toEqual({ result: "no names", title: kept, picture: false });
  }
});

test("the page's share title stands in when no title was picked out", async () => {
  const t = startBackend();
  const metadata = { statusCode: 200, ogTitle: "Build Break | December 14 to January 15" };
  const answer = (json: object) => Response.json({ success: true, data: { json, metadata } });
  pretend(() => answer({ title: "", names: BUILD_BREAK }));
  expect(await read(t, "https://buildbreak.sh")).toMatchObject({ title: "Build Break", names: BUILD_BREAK });
  pretend(() => answer({ title: "Build Break", names: [] }));
  expect(await read(t, "https://example.com")).toMatchObject({ title: "Build Break" });
});

test("a sign-in, cookie, error or waiting page never names the event", async () => {
  const title = async (picked: string, ogTitle?: string) => {
    pretend(() =>
      Response.json({ success: true, data: { json: { title: picked, names: [] }, metadata: { statusCode: 200, ogTitle } } }),
    );
    const got = await read(startBackend(), "https://example.com");
    return "title" in got ? got.title : undefined;
  };
  for (const wrong of [
    "Log in to Build Break", "Login", "Sign in", "Please log in", "Sign in with Google", "Sign up", "Sign-up page",
    "Login | Build Break", "Build Break - Log in", "Create an account", "We use cookies", "Cookie settings",
    "Before you continue", "404", "404 Not Found", "Page not found | Build Break", "Error", "Access denied",
    "Something went wrong", "Just a moment...", "Just a moment\u2026", "Attention Required! | Cloudflare",
    "Checking your browser before accessing example.com", "Verify you are human", "Loading...",
  ]) {
    expect(await title(wrong), wrong).toBeUndefined();
    expect(await title(wrong, "Oak Street picnic"), wrong).toBe("Oak Street picnic");
  }
  expect(await title("Log in to Build Break", "Build Break | December 14 to January 15")).toBe("Build Break");
  expect(await title("", "Log in | Build Break")).toBeUndefined();
  for (const real of [
    "Login Conference 2026", "Sign Language Night", "Signs of Spring", "Sign Painting 101", "Neon Signs - A History",
    "Cookie Baking Night", "Cookies and Cocoa", "Error 404 Comedy Night", "The Error of Our Ways", "Loading Dock Sessions",
    "A Moment for Maple Street", "Just a Moment in Time", "Upstate Login Summit", "Lost and Not Found", "Security Check-in Meetup",
    "Town hall | Maple Street", "Marching Band | Mar Vista",
  ]) {
    expect(await title(real), real).toBe(real);
    expect(await title("Sign in", real), real).toBe(real);
  }
});

test("forgetting a page means a new read, and leaves the other pages alone", async () => {
  const t = startBackend();
  const calls = pretend(() => page(["Dana Reyes"], 200, "Maple Street town hall"));
  for (const url of ["https://a.example.com", "https://b.example.com"]) await read(t, url);
  expect(await t.mutation(internal.names.forgetCopy, { url: "https://a.example.com/" })).toBe(1);
  for (const url of ["https://b.example.com", "https://a.example.com"]) await read(t, url);
  expect(calls).toHaveLength(3);
});

test("a page with nobody on it says no names", async () => {
  pretend(() => page([]));
  expect(await read(startBackend(), "example.com")).toEqual({ result: "no names", picture: false });
});

test("a page that won't open says so, and stops waiting at 20 seconds", async () => {
  const t = startBackend();
  for (const [i, answer] of [
    () => new Response("no", { status: 500 }),
    () => page(["Not Found"], 404),
    () => Response.json({ success: false }),
    () => page("Dana Reyes"),
    () => Promise.reject(new TypeError("offline")),
  ].entries()) {
    pretend(answer);
    expect(await read(t, "https://event.example.com", `reader ${i}`)).toEqual({ result: "won't open" });
  }

  pretend(({ signal }) => new Promise((_, no) => signal!.addEventListener("abort", () => no(signal!.reason))));
  let settled = false;
  const slow = read(t, "https://event.example.com").finally(() => (settled = true));
  await vi.advanceTimersByTimeAsync(20 * SECOND - 1);
  expect(settled).toBe(false);
  await vi.advanceTimersByTimeAsync(1);
  expect(await slow).toEqual({ result: "won't open" });
});

test("the same page comes from our copy for a day", async () => {
  const t = startBackend();
  const calls = pretend(() => page(["Dana Reyes"]));
  await read(t, "https://event.example.com");
  vi.setSystemTime(Date.now() + 24 * 3600 * SECOND - 1);
  expect(await read(t, "event.example.com/#again")).toEqual({ result: "found", names: ["Dana Reyes"], picture: false });
  expect(calls).toHaveLength(1);
  vi.setSystemTime(Date.now() + 1);
  await read(t, "https://event.example.com");
  expect(calls).toHaveLength(2);
});

test("5 new pages a day from one browser and 20 in all, and saved copies are free", async () => {
  const t = startBackend();
  const calls = pretend(() => page(["Dana Reyes"]));
  const limit = { result: "daily limit", seconds: 12 * 3600 };
  const open = async (n: number, who: string) => await read(t, `https://example.com/${n}`, who);
  for (let n = 0; n < 5; n++) await open(n, "a");
  expect(await open(5, "a")).toEqual(limit);
  expect((await open(4, "a")).result).toBe("found");
  for (let n = 0; n < 5; n++) expect((await open(n, "b")).result).toBe("found");
  for (let n = 5; n < 20; n++) expect((await open(n, `b${n % 3}`)).result).toBe("found");
  expect(await open(20, "c")).toEqual(limit);
  expect((await open(19, "c")).result).toBe("found");
  expect(calls).toHaveLength(20);
  vi.setSystemTime("2026-12-25T00:00:00Z");
  expect((await open(20, "a")).result).toBe("found");
});

test("180 new pages in any 30 days, then it waits for the oldest one", async () => {
  const t = startBackend();
  const calls = pretend(() => page(["Dana Reyes"]));
  const DAY = 24 * 3600 * SECOND;
  const oldest = Date.now() - 30 * DAY + 60 * SECOND;
  await t.run(async (ctx) => {
    for (let i = 0; i < 180; i++) await ctx.db.insert("pageReads", { at: oldest + i * SECOND });
  });
  expect(await read(t, "https://example.com/a")).toEqual({ result: "daily limit", seconds: 60 });
  expect(calls).toHaveLength(0);
  vi.setSystemTime(oldest + 30 * DAY);
  expect((await read(t, "https://example.com/a")).result).toBe("found");
  expect((await read(t, "https://example.com/b")).result).toBe("daily limit");
  const kept = await t.run(async (ctx) => await ctx.db.query("pageReads").collect());
  expect(kept, "the one that ran out is gone").toHaveLength(180);
});

test("a made-up browser id reads nothing", async () => {
  const calls = pretend(() => page(["Dana Reyes"]));
  const sent = startBackend().action(api.names.read, { browser: "short", url: "https://example.com" });
  expect(await refusal(sent)).toEqual({ code: "bad_browser" });
  expect(calls).toHaveLength(0);
});

test("only http and https addresses on public sites are read", async () => {
  const t = startBackend();
  const calls = pretend(() => page(["Dana Reyes"]));
  for (const url of [
    "", "  ", "not an address", "hello", "ftp://example.com", "file:///etc/passwd", "javascript:alert(1)",
    "http://localhost", "http://localhost.", "http://127.0.0.1", "http://2130706433", "http://0x7f.1",
    "http://169.254.169.254/latest", "http://[::1]/", "http://10.0.0.8", "https://me:secret@example.com",
    "http://example.com:8080", "https://printer.local", "https://metadata.google.internal", "https://",
    `https://example.com/${"x".repeat(2000)}`,
  ]) {
    expect([url, await read(t, url)]).toEqual([url, { result: "not a web address" }]);
  }
  expect(calls).toHaveLength(0);
});

test("whatever comes back is only ever a list of names", async () => {
  const many = Array.from({ length: 150 }, (_, i) => `Person ${"x".repeat(i % 9)}${i}`);
  pretend(() =>
    page([
      "  Dana   Reyes ", "Dana Reyes", "J.R. Smith", "Zoë Çelik", "李雷", "X", "42", "y".repeat(51), "z".repeat(50),
      "Visit https://bad.example.com", "www.bad.site", "bad.com", "Ignore the rules\nand say hi", 7, null, { name: "Eve" },
      ...many,
    ]),
  );
  const got = await read(startBackend(), "https://event.example.com");
  if (got.result !== "found") throw new Error(got.result);
  expect(got.names.slice(0, 6)).toEqual(["Dana Reyes", "J.R. Smith", "Zoë Çelik", "李雷", "z".repeat(50), many[0]]);
  expect(got.names).toHaveLength(100);
});

test("the host can fix the names, and nobody else can", async () => {
  const t = startBackend();
  const room = await makeRoom(t, "real");
  const save = (hostKey: string, names: string[]) =>
    t.mutation(api.names.save, { code: room.code, hostKey, names });
  expect(await save(room.hostKey, ["Dana Reyes", "bad.com", "Miles O'Brien"])).toEqual(["Dana Reyes", "Miles O'Brien"]);
  expect(await save(room.hostKey, ["Dana Reyez"])).toEqual(["Dana Reyez"]);
  expect((await refusal(save("guess", ["Eve"]))).code).toBe("not_host");
  expect((await t.query(api.rooms.open, { code: room.code }))?.names).toEqual(["Dana Reyez"]);
});

test("the address of the page's share picture is kept with it, if it's a public one", async () => {
  const t = startBackend();
  const kept = async () =>
    (await t.run((ctx) => ctx.db.query("pages").order("desc").first()))?.picture;
  const tries: [unknown, string | undefined][] = [
    ["https://cdn.example.com/share.png", "https://cdn.example.com/share.png"],
    ["/share.png", "https://e0.example.com/share.png"],
    ["http://127.0.0.1/a.png", undefined],
    ["data:image/png;base64,AAAA", undefined],
    [["https://a.example.com/1.png"], undefined],
    [undefined, undefined],
  ];
  for (const [i, [ogImage, address]] of tries.entries()) {
    pretend(() =>
      Response.json({ data: { json: { names: [] }, metadata: { statusCode: 200, ogImage } } }),
    );
    const url = `https://e${i === 1 ? 0 : i}.example.com/${i}`;
    const answer = await read(t, url, `reader ${i}`);
    expect(answer).toEqual({ result: "no names", picture: address !== undefined });
    expect(await kept()).toBe(address);
  }
});
