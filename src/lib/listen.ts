// Sends the mic's sound to AssemblyAI, which answers with words while they're being said.
import pcm from "./pcm.js?url&no-inline";

const ADDRESS = "wss://streaming.assemblyai.com/v3/ws";
const RATE = 16_000;
const PIECE_MS = 100;
/** Samples in 50 ms. */
const SLICE = RATE / 20;
const LAST_WORDS_MS = 3000;

/** Times are in milliseconds from the first sound sent. */
export type Heard = { text: string; start: number; end: number };

type Message =
  | { type: "Turn"; turn_order: number; words: Heard[] }
  | { type: "Begin" | "SpeechStarted" | "Termination" | "Error" };

/**
 * Opens the mic and starts listening. Throws if either won't open.
 * `onWords` gets everything heard so far, each time it changes.
 */
export async function listen({
  getPass,
  names = [],
  onWords,
  onMessage,
  onEnd,
}: {
  getPass: () => Promise<string>;
  /** How the speakers' names are spelled. */
  names?: string[];
  onWords: (words: Heard[]) => void;
  onMessage?: (message: Message) => void;
  /** It stopped by itself, like when the connection drops. */
  onEnd?: () => void;
}) {
  const mic = await navigator.mediaDevices.getUserMedia({
    audio: {
      channelCount: 1,
      autoGainControl: false,
      noiseSuppression: false,
      echoCancellation: true,
    },
  });
  let sound: AudioContext | undefined;
  let socket: WebSocket | undefined;
  let stopping: Promise<void> | undefined;

  /** Closes the mic at once, then waits a moment for the last words. */
  const stop = () => (stopping ??= close());
  async function close() {
    window.removeEventListener("pagehide", stop);
    mic.getTracks().forEach((track) => track.stop());
    if (socket?.readyState === WebSocket.OPEN) {
      const over = lastMessage(socket);
      socket.send(JSON.stringify({ type: "Terminate" }));
      await over;
    }
    socket?.close();
    await sound?.close();
  }
  window.addEventListener("pagehide", stop);

  try {
    sound = new AudioContext({ sampleRate: RATE });
    await sound.audioWorklet.addModule(pcm);
    const pieces = new AudioWorkletNode(sound, "pcm", { numberOfOutputs: 0 });
    socket = await open(await getPass(), names);

    // Each message carries its whole turn again, so it replaces what that turn had.
    const turns: Heard[][] = [];
    socket.addEventListener("message", ({ data }) => {
      const message: Message = JSON.parse(data);
      onMessage?.(message);
      if (message.type !== "Turn") return;
      turns[message.turn_order] = message.words.map(({ text, start, end }) => ({ text, start, end }));
      onWords(turns.flat());
    });
    socket.addEventListener("close", () => {
      if (stopping) return;
      void stop();
      onEnd?.();
    });

    const loudness: number[] = [];
    const heard = { startedAt: Infinity };
    let sent = 0;
    pieces.port.onmessage = ({ data }: MessageEvent<ArrayBuffer>) => {
      if (stopping || socket?.readyState !== WebSocket.OPEN) return;
      socket.send(data);
      sent += PIECE_MS;
      // Pieces can reach the page late but never early, so the earliest one is right.
      heard.startedAt = Math.min(heard.startedAt, Date.now() - sent);
      const samples = new Int16Array(data);
      for (let at = 0; at < samples.length; at += SLICE) {
        loudness.push(loud(samples.subarray(at, at + SLICE)));
      }
    };
    sound.createMediaStreamSource(mic).connect(pieces);

    return {
      stop,
      /** How loud every 50 ms was, in decibels below the loudest a mic can go. */
      loudness,
      /** When the first sound was made, by this machine's clock. */
      startedAt: () => heard.startedAt,
      /** What the browser really did with the mic. Some ignore what they're asked. */
      settings: mic.getAudioTracks()[0].getSettings(),
    };
  } catch (error) {
    await stop();
    throw error;
  }
}

function open(pass: string, names: string[]) {
  const asked = new URLSearchParams({
    token: pass,
    speech_model: "assemblyai-stt-3-7-realtime-agent",
    sample_rate: String(RATE),
    encoding: "pcm_s16le",
    mode: "min_latency",
    voice_focus: "near-field",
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
