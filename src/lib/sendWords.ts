// Sends what's been heard so far to every screen, a few times a second.
import type { Heard } from "./listen";

/** Convex takes four saves a second. */
const GAP_MS = 260;

/** One save at a time, and always the newest words, so a slow connection skips ahead. */
export function sendWords(save: (words: Heard[]) => Promise<string>) {
  let newest: Heard[] | null = null;
  let sending: Promise<void> | undefined;

  async function sendAll() {
    while (newest) {
      const words = newest;
      newest = null;
      const gap = new Promise((done) => setTimeout(done, GAP_MS));
      if ((await save(words)) === "too fast") newest ??= words;
      await gap;
    }
  }
  return {
    send(words: Heard[]) {
      newest = words;
      // A refusal means the turn is over, so there's nothing left to send.
      sending ??= sendAll()
        .catch(() => {})
        .finally(() => (sending = undefined));
    },
    /** Once everything heard so far is saved. */
    done: async () => await sending,
  };
}
