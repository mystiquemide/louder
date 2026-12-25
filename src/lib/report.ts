// Tells Sentry when something breaks: the browser, the kind of problem and the page. Error messages
// stay here, because they can hold what someone typed. Nothing is recorded and nothing is traced.

import type { Trouble } from "./talk";

const DSN = import.meta.env.VITE_SENTRY_DSN as string | undefined;
/** One broken page can fail over and over. */
const MOST = 5;
const sent = new Set<string>();

/** Where someone is, with the room code cut out. */
export function pageName(path: string) {
  const [first, second, third] = path.split("/").filter(Boolean);
  if (!first) return "/";
  if (first === "r") return third === "stage" ? "/r/CODE/stage" : "/r/CODE";
  if (first !== "app") return "/other";
  if (!second) return "/app";
  if (!["ask", "new", "room"].includes(second)) return "/app/other";
  if (second === "room" && third) return `/app/room/${third === "picture" ? "picture" : "CODE"}`;
  return `/app/${second}`;
}

/** What kind of error it was. React's numbered ones say which, and never hold anyone's words. */
export function kindOf(thrown: unknown) {
  if (!(thrown instanceof Error)) return "Unknown";
  return thrown.message.match(/^Minified React error #\d+/)?.[0] ?? thrown.name;
}

export function reportCrash(thrown: unknown) {
  void send(kindOf(thrown), thrown instanceof Error ? thrown.stack : undefined);
}

/** Which mic problem it was, and nothing about who or what. Being offline or in another app is nobody's bug. */
export function reportMic(trouble: Trouble) {
  if (trouble !== "offline" && trouble !== "left") void send(micKind(trouble));
}
export const micKind = (trouble: Trouble) => `Mic: ${trouble.replaceAll("_", " ")}`;

export async function send(kind: string, stack = "") {
  const page = pageName(window.location.pathname);
  const once = `${kind} ${page}`;
  if (!DSN || sent.has(once) || sent.size >= MOST) return;
  sent.add(once);
  try {
    const { client, parse } = await sentry();
    // Only our own files, so no address with a code in it gets through.
    const frames = parse(stack)
      .filter(({ filename }) => filename?.startsWith(`${window.location.origin}/assets/`))
      .map(({ filename, function: name, lineno, colno }) => ({
        filename,
        function: name,
        lineno,
        colno,
      }));
    client.captureEvent({
      level: "error",
      transaction: page,
      exception: { values: [{ type: kind, value: page, stacktrace: { frames } }] },
      request: {
        url: window.location.origin + page,
        headers: { "User-Agent": navigator.userAgent },
      },
    });
  } catch {
    // Reporting a problem should never be one.
  }
}

/** Fetched the first time it's needed, so it never slows a page down. */
let loading: ReturnType<typeof load> | undefined;
export const sentry = () => (loading ??= load());

async function load() {
  const { BrowserClient, defaultStackParser, makeFetchTransport } =
    await import("@sentry/browser");
  const client = new BrowserClient({
    dsn: DSN,
    environment: window.location.hostname.split(".")[0],
    transport: makeFetchTransport,
    stackParser: defaultStackParser,
    integrations: [],
    sendClientReports: false,
    dataCollection: { userInfo: false },
  });
  client.init();
  return { client, parse: defaultStackParser };
}

/** Listens for anything that breaks outside of React. */
export function watchForCrashes() {
  window.addEventListener("error", ({ error }) => error && reportCrash(error));
  window.addEventListener("unhandledrejection", ({ reason }) => reportCrash(reason));
}
