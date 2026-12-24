// Asks AssemblyAI for one real mic pass on the development deployment, and never opens it.
// Run by hand: node --env-file=.env.local tests/live/mic-pass.ts
import { ConvexHttpClient } from "convex/browser";
import { ConvexError } from "convex/values";
import { api } from "../../convex/_generated/api.js";

const convex = new ConvexHttpClient(process.env.VITE_CONVEX_URL!);
const browser = crypto.randomUUID();
const { code } = await convex.mutation(api.rooms.createSample, { browser });
const me = { code, browser };
await convex.mutation(api.line.raise, { ...me, name: "Ana" });
await convex.mutation(api.floor.talk, me);

const why = (error: unknown) => (error instanceof ConvexError ? error.data : error);
const stranger = { code, browser: crypto.randomUUID() };
await convex.action(api.mic.getPass, stranger).then(
  () => console.log("a stranger got a pass, which is wrong"),
  (error) => console.log("a stranger is refused:", why(error)),
);
await convex.action(api.mic.getPass, me).then(
  (pass) => console.log(`got a real pass, ${pass.length} letters long`),
  (error) => console.log("no pass:", why(error)),
);
await convex.mutation(api.line.lower, me);
