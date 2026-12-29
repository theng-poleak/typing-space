/**
 * Small sounds made with the Web Audio API (no files, no third parties). Sound is off
 * until the player turns it on; every call checks `muted` first.
 */
export type SoundName = 'key' | 'good' | 'miss' | 'done' | 'on';

export interface Tone {
  freq: number;
  ms: number;
  type: OscillatorType;
  /** Peak volume, 0–1. */
  gain: number;
}

/** Fade in and out over this long, so a tone never clicks at its edges. */
const EDGE_S = 0.005;

export const TONES: Record<SoundName, readonly Tone[]> = {
  // A soft, short key click: the same for every key, right or wrong (no telling off).
  key: [{ freq: 1200, ms: 40, type: 'triangle', gain: 0.25 }],
  good: [{ freq: 660, ms: 110, type: 'sine', gain: 0.35 }],
  miss: [{ freq: 220, ms: 130, type: 'triangle', gain: 0.3 }],
  done: [
    { freq: 523, ms: 120, type: 'sine', gain: 0.35 },
    { freq: 659, ms: 120, type: 'sine', gain: 0.35 },
    { freq: 784, ms: 220, type: 'sine', gain: 0.35 },
  ],
  // Played when Sound is turned on, so the player knows at once that it works.
  on: [
    { freq: 784, ms: 90, type: 'sine', gain: 0.35 },
    { freq: 1047, ms: 140, type: 'sine', gain: 0.35 },
  ],
};

let context: AudioContext | null = null;

function audio(): AudioContext | null {
  if (typeof window === 'undefined' || typeof window.AudioContext === 'undefined') return null;
  context ??= new window.AudioContext();
  return context;
}

/** Schedules one tone: a quick fade in, steady volume, then a short fade out. */
export function scheduleTone(ctx: BaseAudioContext, tone: Tone, at: number): void {
  const end = at + tone.ms / 1000;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = tone.type;
  osc.frequency.value = tone.freq;
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(tone.gain, at + EDGE_S);
  gain.gain.setValueAtTime(tone.gain, end - EDGE_S * 4);
  gain.gain.linearRampToValueAtTime(0, end);
  osc.connect(gain).connect(ctx.destination);
  osc.start(at);
  osc.stop(end);
}

export function playSound(name: SoundName, muted: boolean): void {
  if (muted) return;
  const ctx = audio();
  if (!ctx) return;
  // Browsers may start audio paused until the page has had a key press or click.
  if (ctx.state === 'suspended') void ctx.resume();
  let at = ctx.currentTime + 0.01;
  for (const tone of TONES[name]) {
    scheduleTone(ctx, tone, at);
    at += tone.ms / 1000;
  }
}
