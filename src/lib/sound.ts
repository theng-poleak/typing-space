/**
 * Tiny game sounds made with the Web Audio API (no files, no third parties). Sound is off
 * until the player turns it on; every call checks `muted` first.
 */
export type SoundName = 'key' | 'good' | 'miss' | 'done';

const TONES: Record<
  SoundName,
  { freq: number; ms: number; type: OscillatorType; gain?: number }[]
> = {
  // A soft, short key click: the same for every key, right or wrong (no telling off).
  key: [{ freq: 1400, ms: 25, type: 'triangle', gain: 0.05 }],
  good: [{ freq: 660, ms: 70, type: 'sine' }],
  miss: [{ freq: 180, ms: 90, type: 'triangle' }],
  done: [
    { freq: 523, ms: 110, type: 'sine' },
    { freq: 659, ms: 110, type: 'sine' },
    { freq: 784, ms: 180, type: 'sine' },
  ],
};

let context: AudioContext | null = null;

function audio(): AudioContext | null {
  if (typeof window === 'undefined' || typeof window.AudioContext === 'undefined') return null;
  context ??= new window.AudioContext();
  return context;
}

export function playSound(name: SoundName, muted: boolean): void {
  if (muted) return;
  const ctx = audio();
  if (!ctx) return;
  // Browsers may start audio paused until the page has had a key press or click.
  if (ctx.state === 'suspended') void ctx.resume();
  let at = ctx.currentTime;
  for (const tone of TONES[name]) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = tone.type;
    osc.frequency.value = tone.freq;
    // Quiet, with a short fade so there is no click.
    gain.gain.setValueAtTime(tone.gain ?? 0.08, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + tone.ms / 1000);
    osc.connect(gain).connect(ctx.destination);
    osc.start(at);
    osc.stop(at + tone.ms / 1000);
    at += tone.ms / 1000;
  }
}
