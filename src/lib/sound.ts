"use client";

let ctx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    try {
      ctx = new (window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    } catch {
      return null;
    }
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function blip(
  freq: number,
  duration: number,
  type: OscillatorType,
  gain: number,
  delay = 0,
  slideTo?: number
) {
  const c = getCtx();
  if (!c) return;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  const t0 = c.currentTime + delay;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + duration);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(Math.max(0.001, gain), t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  osc.connect(g);
  g.connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.02);
}

/** master volume 0..1 and enabled flag come from settings */
let masterVolume = 0.5;
let enabled = true;

export function configureSound(vol: number, on: boolean) {
  masterVolume = vol;
  enabled = on;
}

export const sounds = {
  open: () => {
    if (!enabled) return;
    blip(320, 0.12, "triangle", 0.12 * masterVolume, 0, 560);
  },
  close: () => {
    if (!enabled) return;
    blip(520, 0.14, "triangle", 0.1 * masterVolume, 0, 240);
  },
  click: () => {
    if (!enabled) return;
    blip(880, 0.045, "square", 0.03 * masterVolume);
  },
  toast: () => {
    if (!enabled) return;
    blip(660, 0.08, "sine", 0.08 * masterVolume);
    blip(990, 0.09, "sine", 0.07 * masterVolume, 0.07);
  },
  boot: () => {
    if (!enabled) return;
    blip(262, 0.18, "sine", 0.1 * masterVolume, 0);
    blip(392, 0.18, "sine", 0.09 * masterVolume, 0.16);
    blip(523, 0.3, "sine", 0.1 * masterVolume, 0.32);
  },
  unlock: () => {
    if (!enabled) return;
    blip(523, 0.09, "sine", 0.09 * masterVolume);
    blip(784, 0.12, "sine", 0.08 * masterVolume, 0.08);
  },
};
