// Checking the mic before a turn. The sound never leaves this device: no pass, nothing sent, nothing kept.
import { whenAway } from "./away";
import { REST, tall } from "./loudness";
import { troubleIn, type Trouble } from "./talk";

const LONGEST_MS = 30_000;
/** The same pace as the bars. */
const LOOK_MS = 70;
/** This many looks out of the last second with a moving bar is somebody talking, not a click. */
const MOVING = 5;
const LAST_SECOND = 15;

export type CheckNow = {
  is: "off" | "opening" | "listening" | "heard" | "steps";
  trouble: Trouble | null;
};
const OFF: CheckNow = { is: "off", trouble: null };

export function makeCheck(open = openMic) {
  let now = OFF;
  let current: AbortController | null = null;
  let loudness = () => -100;
  let looking: ReturnType<typeof setInterval> | undefined;
  let longest: ReturnType<typeof setTimeout> | undefined;
  const watchers = new Set<() => void>();

  function set(next: CheckNow) {
    now = next;
    watchers.forEach((watch) => watch());
  }

  function stop() {
    clearInterval(looking);
    clearTimeout(longest);
    current?.abort();
    current = null;
    loudness = () => -100;
  }

  function close() {
    stop();
    if (now.is !== "off") set(OFF);
  }

  return {
    /** Call it right from the tap, because some phones only let a tap turn sound on. */
    async start() {
      stop();
      const mine = new AbortController();
      current = mine;
      set({ is: "opening", trouble: null });
      try {
        const level = await open({ signal: mine.signal, onEnd: () => current === mine && close() });
        if (current !== mine) return;
        loudness = level;
      } catch (thrown) {
        if (current !== mine) return;
        stop();
        return set({ is: "steps", trouble: troubleIn(thrown).trouble });
      }
      set({ is: "listening", trouble: null });
      longest = setTimeout(close, LONGEST_MS);
      let looks: boolean[] = [];
      looking = setInterval(() => {
        looks = [...looks, tall(loudness()) > REST].slice(-LAST_SECOND);
        if (looks.filter(Boolean).length < MOVING) return;
        clearInterval(looking);
        set({ is: "heard", trouble: null });
      }, LOOK_MS);
    },
    /** Nothing's moving, so the mic goes off and the steps come up. */
    notMoving() {
      stop();
      set({ is: "steps", trouble: null });
    },
    close,
    loudness: () => loudness(),
    now: () => now,
    /** With nobody looking any more, the mic goes off. */
    watch(watch: () => void) {
      watchers.add(watch);
      return () => {
        watchers.delete(watch);
        setTimeout(() => watchers.size === 0 && close());
      };
    },
  };
}

/** Opens the mic and gives back how loud it is right now, in decibels. */
async function openMic({ signal, onEnd }: { signal: AbortSignal; onEnd: () => void }) {
  const sound = new AudioContext();
  void sound.resume();
  let mic: MediaStream | undefined;
  let stopLooking: (() => void) | undefined;
  const off = () => {
    window.removeEventListener("pagehide", off);
    stopLooking?.();
    mic?.getTracks().forEach((track) => track.stop());
    if (sound.state !== "closed") void sound.close();
  };
  window.addEventListener("pagehide", off);
  signal.addEventListener("abort", off);
  try {
    mic = await navigator.mediaDevices.getUserMedia({
      audio: { channelCount: 1, autoGainControl: false, noiseSuppression: false, echoCancellation: true },
    });
    if (signal.aborted) throw new DOMException("Stopped", "AbortError");
    mic.getAudioTracks()[0].addEventListener("ended", onEnd);
    stopLooking = whenAway(onEnd);
    const meter = sound.createAnalyser();
    sound.createMediaStreamSource(mic).connect(meter);
    const samples = new Float32Array(meter.fftSize);
    return () => {
      meter.getFloatTimeDomainData(samples);
      const power = samples.reduce((sum, one) => sum + one ** 2, 0) / samples.length;
      return 10 * Math.log10(Math.max(power, 1e-10));
    };
  } catch (error) {
    off();
    throw error;
  }
}
