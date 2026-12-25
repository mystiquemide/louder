// Sends the mic's sound to AssemblyAI, which answers with words while they're being said.
import { whenAway } from "./away";
import pcm from "./pcm.js?url&no-inline";
import { steady } from "./steady";

const ADDRESS = "wss://streaming.assemblyai.com/v3/ws";
const RATE = 16_000;
/** Firefox won't take a mic at any speed but the machine's own. */
const OWN_RATE = "mozInnerScreenX" in globalThis;
const LAST_WORDS_MS = 3000;

/** Times are in milliseconds from the first sound sent. */
export type Heard = { text: string; start: number; end: number };

export type Message =
  | { type: "Turn"; turn_order: number; end_of_turn: boolean; words: Heard[] }
  | { type: "Begin" | "SpeechStarted" | "Termination" | "Error" };

/**
 * Puts each message where it belongs, and gives back everything heard so far.
 * A lone word waits for a second one, or for AssemblyAI to settle on it. In a
 * noisy room it hears a stray "Oh" or "What" before anyone has said a thing.
 */
export function putTogether() {
  // Each message carries its whole turn again. A settled one replaces what that turn had.
  const turns: Heard[][] = [];
  let settled = false;
  return (message: Message) => {
    if (message.type !== "Turn") return null;
    const heard = message.words.map(({ text, start, end }) => ({ text, start, end }));
    const shown = turns[message.turn_order] ?? [];
    turns[message.turn_order] = message.end_of_turn ? heard : steady(shown, heard);
    settled ||= message.end_of_turn;
    const words = turns.flat();
    return words.length > 1 || settled ? words : [];
  };
}

/**
 * Opens the mic and starts listening. Throws if either won't open. Call it right
 * from a tap, because some phones only let a tap turn sound on.
 * `onWords` gets everything heard so far, each time it changes.
 */
export async function listen({
  getPass,
  names = [],
  signal,
  onWords,
  onMessage,
  onEnd,
  onLeave,
}: {
  getPass: () => Promise<string>;
  /** How the speakers' names are spelled. */
  names?: string[];
  /** Gives up, even while the mic is still opening. */
  signal?: AbortSignal;
  onWords: (words: Heard[]) => void;
  onMessage?: (message: Message) => void;
  /** It stopped by itself, like when the connection drops. */
  onEnd?: () => void;
  /** They went to another app, so it stopped. */
  onLeave?: () => void;
}) {
  const sound = new AudioContext(OWN_RATE ? {} : { sampleRate: RATE });
  void sound.resume();
  let mic: MediaStream | undefined;
  let socket: WebSocket | undefined;
  let awake: WakeLockSentinel | undefined;
  let stopping: Promise<void> | undefined;
  let stopLooking: (() => void) | undefined;

  /** Closes the mic at once, then waits a moment for the last words. */
  const stop = () => (stopping ??= close());
  async function close() {
    window.removeEventListener("pagehide", stop);
    signal?.removeEventListener("abort", stop);
    stopLooking?.();
    mic?.getTracks().forEach((track) => track.stop());
    void awake?.release();
    if (socket?.readyState === WebSocket.OPEN) {
      const over = lastMessage(socket);
      socket.send(JSON.stringify({ type: "Terminate" }));
      await over;
    }
    socket?.close();
    await sound.close();
  }
  /** Something let go of the mic, or it was told to stop while it was still opening. */
  const stopped = () => {
    if (stopping) throw new DOMException("Stopped", "AbortError");
  };
  window.addEventListener("pagehide", stop);
  signal?.addEventListener("abort", stop);

  try {
    mic = await navigator.mediaDevices.getUserMedia({
      audio: {
        channelCount: 1,
        autoGainControl: false,
        noiseSuppression: false,
        echoCancellation: true,
      },
    });
    if (stopping) mic.getTracks().forEach((track) => track.stop());
    stopped();
    await sound.audioWorklet.addModule(pcm);
    const pieces = new AudioWorkletNode(sound, "pcm", { numberOfOutputs: 0 });
    const pass = await getPass();
    stopped();
    socket = await open(pass, sound.sampleRate, names);
    stopped();

    const put = putTogether();
    socket.addEventListener("message", ({ data }) => {
      const message: Message = JSON.parse(data);
      onMessage?.(message);
      const words = put(message);
      if (words) onWords(words);
    });
    const endedByItself = () => {
      if (stopping) return;
      void stop();
      onEnd?.();
    };
    socket.addEventListener("close", endedByItself);
    const [track] = mic.getAudioTracks();
    track.addEventListener("ended", endedByItself);
    // So the screen doesn't lock halfway through. Not every browser can.
    navigator.wakeLock?.request("screen").then(
      (lock) => (stopping ? void lock.release() : (awake = lock)),
      () => {},
    );

    const loudness: number[] = [];
    const heard = { startedAt: Infinity };
    let sent = 0;
    const flowing = new Promise<void>((begin) => {
      pieces.port.onmessage = ({ data }: MessageEvent<ArrayBuffer>) => {
        if (stopping || socket?.readyState !== WebSocket.OPEN) return;
        socket.send(data);
        const samples = new Int16Array(data);
        sent += (samples.length / sound.sampleRate) * 1000;
        // Pieces can reach the page late but never early, so the earliest one is right.
        heard.startedAt = Math.min(heard.startedAt, Date.now() - sent);
        const half = samples.length / 2;
        loudness.push(loud(samples.subarray(0, half)), loud(samples.subarray(half)));
        begin();
      };
    });
    sound.createMediaStreamSource(mic).connect(pieces);
    await Promise.race([flowing, new Promise<void>((over) => signal?.addEventListener("abort", () => over()))]);
    stopped();
    // Only from here, because the browser asking for the mic can hide the page.
    stopLooking = whenAway(() => {
      void stop();
      onLeave?.();
    });

    return {
      stop,
      /** How loud every 50 ms was, in decibels below the loudest a mic can go. */
      loudness,
      /** When the first sound was made, by this machine's clock. */
      startedAt: () => heard.startedAt,
      /** What the browser really did with the mic. Some ignore what they're asked. */
      settings: track.getSettings(),
    };
  } catch (error) {
    await stop();
    throw error;
  }
}

function open(pass: string, rate: number, names: string[]) {
  const asked = new URLSearchParams({
    token: pass,
    speech_model: "assemblyai-stt-3-7-realtime",
    language_codes: '["en"]',
    sample_rate: String(rate),
    encoding: "pcm_s16le",
    mode: "min_latency",
    filter_profanity: "true",
    inactivity_timeout: "10",
  });
  if (names.length > 0) asked.set("keyterms_prompt", JSON.stringify(names));
  return new Promise<WebSocket>((opened, failed) => {
    const socket = new WebSocket(`${ADDRESS}?${asked}`);
    socket.onopen = () => opened(socket);
    socket.onerror = () => failed(new Error("AssemblyAI didn't open"));
  });
}

/** AssemblyAI's goodbye, or 3 seconds without one. */
function lastMessage(socket: WebSocket) {
  return new Promise<void>((done) => {
    setTimeout(done, LAST_WORDS_MS);
    socket.addEventListener("close", () => done());
    socket.addEventListener("message", ({ data }) => {
      if ((JSON.parse(data) as Message).type === "Termination") done();
    });
  });
}

function loud(samples: Int16Array) {
  const power = samples.reduce((sum, one) => sum + (one / 0x8000) ** 2, 0) / samples.length;
  return Math.round(100 * Math.log10(Math.max(power, 1e-10))) / 10;
}
