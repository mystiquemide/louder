import { expect, test } from "vitest";
import { kindOf, micKind, pageName } from "../src/lib/report";

test("the room code never leaves with the page", () => {
  const pages = {
    "/": "/",
    "/r/BCDF": "/r/CODE",
    "/r/BCDF/stage": "/r/CODE/stage",
    "/app": "/app",
    "/app/ask": "/app/ask",
    "/app/new": "/app/new",
    "/app/room": "/app/room",
    "/app/room/BCDF": "/app/room/CODE",
    "/app/room/picture": "/app/room/picture",
    "/app/BCDF": "/app/other",
    "/BCDF/anything": "/other",
  };
  for (const [path, page] of Object.entries(pages)) expect(pageName(path)).toBe(page);
});

test("only the kind of error is sent, never its message", () => {
  expect(kindOf(new TypeError("Dana asked when the bridge opens"))).toBe("TypeError");
  expect(kindOf("Dana asked")).toBe("Unknown");
  expect(kindOf(new Error("Minified React error #418; visit https://react.dev?args[]=Dana"))).toBe(
    "Minified React error #418",
  );
});

test("a mic problem is only its own name", () => {
  expect(micKind("nothing_heard")).toBe("Mic: nothing heard");
});
