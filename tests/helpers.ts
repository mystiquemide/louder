import { register as registerRateLimiter } from "@convex-dev/rate-limiter/test";
import { convexTest, type TestConvex } from "convex-test";
import { ConvexError } from "convex/values";
import { vi } from "vitest";
import schema from "../convex/schema";

const modules = import.meta.glob("../convex/**/*.{ts,js}");

export type Backend = TestConvex<typeof schema>;

export function startBackend(): Backend {
  const t = convexTest(schema, modules);
  registerRateLimiter(t);
  return t;
}

export const SECOND = 1000;

/** Moves the clock, running every timer that comes due on the way. */
export async function wait(t: Backend, ms: number) {
  await vi.advanceTimersByTimeAsync(ms);
  await t.finishInProgressScheduledFunctions();
}

/** A browser's own id, the same for the same name. */
export function browser(name: string) {
  return `browser-${name.replaceAll(" ", "-")}-0000000000000000`.slice(0, 40);
}

/** What the screens would read out of a refused call. */
export async function refusal(call: Promise<unknown>) {
  try {
    await call;
  } catch (error) {
    if (!(error instanceof ConvexError)) throw error;
    const { data } = error;
    return (typeof data === "string" ? JSON.parse(data) : data) as {
      code: string;
      seconds?: number;
    };
  }
  throw new Error("Expected this to be refused, and it went through");
}
