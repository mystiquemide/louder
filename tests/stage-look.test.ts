// The big screen's own class names. If the host's pages style the same one, it changes the big screen too.
import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import stage from "../src/parts/Stage.tsx?raw";

// Vitest leaves CSS out of imports.
const host = readFileSync("src/look/host.css", "utf8");

test("nothing on the host's pages restyles the big screen", () => {
  const names = [...stage.matchAll(/className="([^"]+)"/g)].flatMap(([, all]) => all.split(" "));
  expect(names).toContain("event-name");
  const styled = new Set([...host.matchAll(/^\s*\.([\w-]+)/gm)].map(([, name]) => name));
  expect(styled).toContain("event");
  expect(names.filter((name) => styled.has(name))).toEqual([]);
});
