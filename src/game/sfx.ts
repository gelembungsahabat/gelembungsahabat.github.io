// Synthesised sound effects (WebAudio, no audio files). The AudioContext is
// only created after a user gesture, so nothing plays before the visitor
// interacts with the page.

export type Sfx = "hit" | "break" | "place" | "ore" | "achieve" | "click";

const MUTE_KEY = "wildan.muted";
let ctx: AudioContext | null = null;
let noise: AudioBuffer | null = null;
let muted: boolean | null = null;
const listeners = new Set<(m: boolean) => void>();

export function isMuted(): boolean {
  if (muted === null) {
    try {
      muted = window.localStorage.getItem(MUTE_KEY) === "1";
    } catch {
      muted = false;
    }
  }
  return muted;
}

export function setMuted(m: boolean): void {
  muted = m;
  try {
    window.localStorage.setItem(MUTE_KEY, m ? "1" : "0");
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l(m));
}

export function onMuteChange(cb: (m: boolean) => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

/** Call from a user-gesture handler (pointerdown / keydown). */
export function unlockAudio(): void {
  if (typeof window === "undefined") return;
  if (!ctx) {
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    ctx = new Ctor();
  }
  if (ctx.state === "suspended") void ctx.resume();
}

function noiseBuffer(a: AudioContext): AudioBuffer {
  if (!noise) {
    noise = a.createBuffer(1, a.sampleRate * 0.3, a.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return noise;
}

function burst(a: AudioContext, dur: number, freq: number, vol: number) {
  const src = a.createBufferSource();
  src.buffer = noiseBuffer(a);
  const filter = a.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(freq, a.currentTime);
  filter.frequency.exponentialRampToValueAtTime(freq * 0.3, a.currentTime + dur);
  const gain = a.createGain();
  gain.gain.setValueAtTime(vol, a.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, a.currentTime + dur);
  src.connect(filter).connect(gain).connect(a.destination);
  src.start();
  src.stop(a.currentTime + dur);
}

function tone(
  a: AudioContext,
  type: OscillatorType,
  from: number,
  to: number,
  start: number,
  dur: number,
  vol: number,
) {
  const osc = a.createOscillator();
  osc.type = type;
  const t0 = a.currentTime + start;
  osc.frequency.setValueAtTime(from, t0);
  osc.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  const gain = a.createGain();
  gain.gain.setValueAtTime(0.0001, a.currentTime);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain).connect(a.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export function play(name: Sfx): void {
  if (!ctx || ctx.state !== "running" || isMuted()) return;
  const a = ctx;
  switch (name) {
    case "hit":
      burst(a, 0.05, 1400, 0.12);
      break;
    case "break":
      burst(a, 0.16, 2200, 0.25);
      break;
    case "place":
      tone(a, "square", 240, 150, 0, 0.07, 0.08);
      burst(a, 0.06, 900, 0.1);
      break;
    case "ore":
      tone(a, "sine", 660, 990, 0, 0.09, 0.15);
      tone(a, "sine", 990, 1480, 0.08, 0.12, 0.12);
      break;
    case "achieve":
      [523, 659, 784, 1046].forEach((f, i) => tone(a, "square", f, f, i * 0.075, 0.1, 0.05));
      break;
    case "click":
      tone(a, "square", 880, 700, 0, 0.035, 0.04);
      break;
  }
}
