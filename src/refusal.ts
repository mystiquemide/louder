// Reads the code inside a refusal from the backend. The code itself never reaches the screen.
import { ConvexError } from "convex/values";

export type Refusal = { code: string; until?: number };

export function readRefusal(thrown: unknown): Refusal {
  const data: unknown = thrown instanceof ConvexError ? thrown.data : null;
  if (typeof data !== "object" || data === null || !("code" in data)) {
    return { code: "unknown" };
  }
  const seconds = "seconds" in data ? Number(data.seconds) : NaN;
  const until = seconds > 0 ? Date.now() + seconds * 1000 : undefined;
  return { code: String(data.code), until };
}
