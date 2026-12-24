// Two people raise a hand at the same moment, 20 times, on the development deployment.
// Run by hand: node --env-file=.env.local tests/live/two-taps.ts
import { ConvexHttpClient } from "convex/browser";
import { api } from "../../convex/_generated/api.js";

const url = process.env.VITE_CONVEX_URL!;
const people = ["Ana", "Ben"].map((name) => ({
  name,
  browser: crypto.randomUUID(),
  convex: new ConvexHttpClient(url),
}));
const [ana] = people;
const { code } = await ana.convex.mutation(api.rooms.createSample, { browser: ana.browser });

const wins: Record<string, number> = { Ana: 0, Ben: 0 };
let wrong = 0;
for (let round = 1; round <= 20; round++) {
  await Promise.all(
    people.map(({ convex, browser, name }) => convex.mutation(api.line.raise, { code, browser, name })),
  );
  const hands = await Promise.all(
    people.map(({ convex, browser }) => convex.query(api.line.mine, { code, browser })),
  );
  const stage = await ana.convex.query(api.floor.stage, { code });
  const up = hands.filter((hand) => hand?.state === "up");
  const next = hands.filter((hand) => hand?.state === "waiting" && hand.place === 1);
  if (up.length === 1 && next.length === 1 && stage?.name === up[0]!.name) wins[up[0]!.name]++;
  else wrong++;
  // Whoever's waiting leaves first, so the floor is empty for the next round.
  for (const state of ["waiting", "up"]) {
    const person = people[hands.findIndex((hand) => hand?.state === state)];
    await person?.convex.mutation(api.line.lower, { code, browser: person.browser });
  }
}
console.log(`20 rounds: Ana first ${wins.Ana}, Ben first ${wins.Ben}, wrong ${wrong}`);
process.exitCode = wrong ? 1 : 0;
