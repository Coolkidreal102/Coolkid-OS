"use client";

import { useMusicStore } from "@/lib/stores";

/* ------------------------------------------------------------------ */
/* Track data — tiny chiptune loops, no audio files needed             */
/* ------------------------------------------------------------------ */

export interface TrackDef {
  id: string;
  title: string;
  artist: string;
  bpm: number;
  /** oscillator wave for the lead voice */
  lead: OscillatorType;
  /** CSS gradient used as album art */
  art: string;
  melody: [string | null, number][]; // [note, beats]
  bass: [string | null, number][];
}

const SEMITONE: Record<string, number> = {
  C: 0, "C#": 1, D: 2, "D#": 3, E: 4, F: 5,
  "F#": 6, G: 7, "G#": 8, A: 9, "A#": 10, B: 11,
};

function noteFreq(note: string): number {
  const m = /^([A-G]#?)(\d)$/.exec(note);
  if (!m) return 440;
  const midi = (Number(m[2]) + 1) * 12 + SEMITONE[m[1]];
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function trackSeconds(t: TrackDef): number {
  const beats =
    t.melody.reduce((a, [, b]) => a + b, 0) ||
    t.bass.reduce((a, [, b]) => a + b, 0);
  return (beats * 60) / t.bpm;
}

export const TRACKS: TrackDef[] = [
  {
    id: "theme",
    title: "Coolkid Theme",
    artist: "Coolkid Synth",
    bpm: 122,
    lead: "square",
    art: "linear-gradient(135deg, #e879f9, #a78bfa 50%, #34d399)",
    melody: [
      ["G4", 0.5], ["C5", 0.5], ["E5", 1], ["D5", 0.5], ["C5", 0.5], ["E5", 1],
      ["G4", 0.5], ["A4", 0.5], ["C5", 1], ["B4", 0.5], ["A4", 0.5], ["G4", 1],
      ["A4", 0.5], ["F4", 0.5], ["A4", 1], ["C5", 0.5], ["B4", 0.5], ["A4", 1],
      ["G4", 0.5], ["E4", 0.5], ["G4", 1], ["C5", 2],
    ],
    bass: [
      ["C3", 2], ["G2", 2], ["A2", 2], ["F2", 2],
      ["F2", 2], ["C3", 2], ["G2", 2], ["C3", 2],
    ],
  },
  {
    id: "nebula",
    title: "Nebula Dreams",
    artist: "Coolkid Synth",
    bpm: 88,
    lead: "triangle",
    art: "linear-gradient(135deg, #a78bfa, #e879f9)",
    melody: [
      ["A4", 1], ["C5", 1], ["E5", 1.5], ["D5", 0.5], ["C5", 1], ["B4", 1], ["A4", 1],
      [null, 1],
      ["E4", 0.5], ["G4", 0.5], ["A4", 1.5], ["G4", 0.5], ["E4", 1], ["D4", 1], ["E4", 2],
    ],
    bass: [["A2", 4], ["F2", 4], ["C3", 4], ["G2", 4]],
  },
  {
    id: "sunset",
    title: "Pixel Sunset",
    artist: "Coolkid Synth",
    bpm: 128,
    lead: "square",
    art: "linear-gradient(135deg, #fbbf24, #fb7185)",
    melody: [
      ["C5", 0.5], ["D5", 0.5], ["E5", 1], ["G5", 1], ["E5", 1], ["D5", 1], ["C5", 1], [null, 2],
      ["A4", 0.5], ["C5", 0.5], ["E5", 1], ["A5", 1], ["G5", 1.5], ["E5", 0.5], ["D5", 1], ["C5", 1],
    ],
    bass: [
      ["C3", 2], ["C3", 2], ["F2", 2], ["G2", 2],
      ["C3", 2], ["A2", 2], ["F2", 2], ["G2", 2],
    ],
  },
  {
    id: "forest",
    title: "Forest Walk",
    artist: "Coolkid Synth",
    bpm: 82,
    lead: "sine",
    art: "linear-gradient(135deg, #34d399, #059669)",
    melody: [
      ["E4", 1], ["G4", 1], ["A4", 1], ["G4", 1], ["E4", 2], ["D4", 2], ["E4", 2], [null, 2],
      ["E4", 1], ["G4", 1], ["A4", 1], ["B4", 1], ["A4", 2], ["G4", 2], ["E4", 2], [null, 2],
    ],
    bass: [["E2", 4], ["D2", 4], ["C3", 4], ["D2", 4]],
  },
  {
    id: "robo",
    title: "Robo Boogie",
    artist: "Coolkid Synth",
    bpm: 108,
    lead: "sawtooth",
    art: "linear-gradient(135deg, #fb7185, #f59e0b)",
    melody: [
      ["E4", 0.5], ["E4", 0.5], ["G4", 0.5], ["E4", 0.5],
      ["A4", 0.5], ["G4", 0.5], ["E4", 0.5], ["D4", 0.5],
      ["E4", 0.5], ["G4", 0.5], ["A4", 0.5], ["B4", 0.5],
      ["D5", 1], ["B4", 0.5], ["A4", 0.5], ["G4", 0.5],
      ["E4", 0.5], ["E4", 0.5], ["G4", 0.5], ["E4", 0.5],
      ["A4", 0.5], ["G4", 0.5], ["E4", 0.5], ["D4", 0.5],
      ["E4", 0.5], ["G4", 0.5], ["A4", 0.5], ["B4", 0.5],
      ["E5", 1], ["B4", 0.5], ["A4", 0.5], ["G4", 0.5],
    ],
    bass: [
      ["E2", 1], ["E2", 1], ["E2", 1], ["G2", 1],
      ["A2", 1], ["A2", 1], ["G2", 1], ["E2", 1],
      ["E2", 1], ["E2", 1], ["E2", 1], ["G2", 1],
      ["A2", 1], ["A2", 1], ["B2", 1], ["E2", 1],
    ],
  },
];

export function trackById(id: string): TrackDef {
  return TRACKS.find((t) => t.id === id) ?? TRACKS[0];
}

/* ------------------------------------------------------------------ */
/* Engine — lookahead scheduler on WebAudio oscillators                */
/* ------------------------------------------------------------------ */

interface Layer {
  notes: [string | null, number][];
  i: number;
  /** ctx time at which the next note starts */
  t: number;
  type: OscillatorType;
  vol: number;
}

class MusicEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private ticker: ReturnType<typeof setInterval> | null = null;
  private track: TrackDef | null = null;
  private layers: Layer[] = [];
  /** ctx.currentTime when playback last (re)started */
  private startedAt = 0;
  /** seconds into the track when paused */
  private pausedAt = 0;

  playing = false;
  duration = 0;
  volume = 0.7;

  hasTrack(): boolean {
    return this.track !== null;
  }

  onTick: (pos: number, dur: number) => void = () => {};
  onEnd: () => void = () => {};

  private ensureCtx(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      try {
        this.ctx = new (window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.volume;
        this.master.connect(this.ctx.destination);
      } catch {
        return null;
      }
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
    return this.ctx;
  }

  setVolume(v: number) {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.ctx && this.master) {
      this.master.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.05);
    }
  }

  position(): number {
    if (!this.playing || !this.ctx) return this.pausedAt;
    return this.pausedAt + (this.ctx.currentTime - this.startedAt);
  }

  private note(freq: number, when: number, dur: number, type: OscillatorType, vol: number) {
    const c = this.ctx!;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, when);
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(vol, when + 0.015);
    g.gain.setValueAtTime(vol, when + Math.max(0.03, dur * 0.55));
    g.gain.exponentialRampToValueAtTime(0.0001, when + Math.max(0.06, dur * 0.98));
    osc.connect(g);
    g.connect(this.master!);
    osc.start(when);
    osc.stop(when + dur + 0.02);
  }

  private clearTimers() {
    if (this.timer) clearInterval(this.timer);
    if (this.ticker) clearInterval(this.ticker);
    this.timer = null;
    this.ticker = null;
  }

  private startScheduler() {
    const c = this.ensureCtx();
    if (!c || !this.track) return;
    const spb = 60 / this.track.bpm;
    const posBeats = this.pausedAt / spb;

    this.layers = [
      {
        notes: this.track.melody,
        i: 0,
        t: 0,
        type: this.track.lead,
        vol: 0.085,
      },
      { notes: this.track.bass, i: 0, t: 0, type: "triangle", vol: 0.11 },
    ];

    for (const L of this.layers) {
      let acc = 0;
      let idx = 0;
      while (idx < L.notes.length && acc + L.notes[idx][1] <= posBeats) {
        acc += L.notes[idx][1];
        idx++;
      }
      if (idx >= L.notes.length) {
        idx = 0;
        acc = 0;
      }
      L.i = idx;
      L.t = c.currentTime + Math.max(0, (acc - posBeats) * spb);
    }

    this.startedAt = c.currentTime - this.pausedAt;

    this.clearTimers();
    this.timer = setInterval(() => {
      const ctx = this.ctx;
      if (!ctx || !this.track) return;
      const horizon = ctx.currentTime + 0.3;
      const spb2 = 60 / this.track.bpm;
      for (const L of this.layers) {
        if (L.notes.length === 0) continue;
        let guard = 0;
        while (L.t < horizon && guard++ < 64) {
          const [note, beats] = L.notes[L.i];
          const dur = beats * spb2;
          if (note) this.note(noteFreq(note), L.t, dur, L.type, L.vol);
          L.i = (L.i + 1) % L.notes.length;
          L.t += dur;
        }
      }
    }, 60);

    this.ticker = setInterval(() => {
      const pos = this.position();
      if (pos >= this.duration) {
        // clamp visible position, then fire end-of-track
        this.pausedAt = 0;
        this.playing = false;
        this.clearTimers();
        this.onTick(this.duration, this.duration);
        this.onEnd();
        return;
      }
      this.onTick(pos, this.duration);
    }, 250);
  }

  play(track: TrackDef, from = 0) {
    this.track = track;
    this.duration = trackSeconds(track);
    this.pausedAt = Math.max(0, Math.min(from, this.duration));
    this.playing = true;
    this.startScheduler();
    this.onTick(this.pausedAt, this.duration);
  }

  pause() {
    if (!this.playing) return;
    this.pausedAt = this.position();
    this.playing = false;
    this.clearTimers();
    this.onTick(this.pausedAt, this.duration);
  }

  resume() {
    if (this.playing || !this.track) return;
    if (this.pausedAt >= this.duration) this.pausedAt = 0;
    this.playing = true;
    this.startScheduler();
  }

  seek(sec: number) {
    if (!this.track) return;
    this.pausedAt = Math.max(0, Math.min(sec, this.duration));
    if (this.playing) {
      this.startScheduler();
    } else {
      this.onTick(this.pausedAt, this.duration);
    }
  }
}

export const engine = new MusicEngine();

/* ------------------------------------------------------------------ */
/* Player actions shared by app + menu bar                             */
/* ------------------------------------------------------------------ */

engine.onTick = (pos, dur) => {
  useMusicStore.getState().patch({ position: pos, duration: dur });
};

engine.onEnd = () => {
  const st = useMusicStore.getState();
  if (st.repeat) {
    startTrack(st.trackId, 0);
    return;
  }
  const idx = TRACKS.findIndex((t) => t.id === st.trackId);
  let next: number;
  if (st.shuffle && TRACKS.length > 1) {
    do {
      next = Math.floor(Math.random() * TRACKS.length);
    } while (next === idx);
  } else {
    next = (idx + 1) % TRACKS.length;
  }
  startTrack(TRACKS[next].id, 0);
};

export function startTrack(id: string, from = 0) {
  const t = trackById(id);
  engine.play(t, from);
  useMusicStore.getState().patch({
    trackId: t.id,
    playing: true,
    position: from,
    duration: engine.duration,
  });
}

export function togglePlay() {
  const st = useMusicStore.getState();
  if (st.playing) {
    engine.pause();
    st.patch({ playing: false });
    return;
  }
  if (!engine.hasTrack()) {
    // first play ever — boot up the current track from 0
    startTrack(st.trackId, 0);
    return;
  }
  engine.resume();
  st.patch({ playing: true, position: engine.position(), duration: engine.duration });
}

export function seekTo(sec: number) {
  engine.seek(sec);
  useMusicStore.getState().patch({ position: Math.max(0, Math.min(sec, engine.duration)) });
}

export function setMusicVolume(v: number) {
  engine.setVolume(v);
}

export function nextTrack() {
  const st = useMusicStore.getState();
  const idx = TRACKS.findIndex((t) => t.id === st.trackId);
  let next: number;
  if (st.shuffle && TRACKS.length > 1) {
    do {
      next = Math.floor(Math.random() * TRACKS.length);
    } while (next === idx);
  } else {
    next = (idx + 1) % TRACKS.length;
  }
  startTrack(TRACKS[next].id, 0);
}

export function prevTrack() {
  const st = useMusicStore.getState();
  if (st.position > 3) {
    seekTo(0);
    return;
  }
  const idx = TRACKS.findIndex((t) => t.id === st.trackId);
  const prev = (idx - 1 + TRACKS.length) % TRACKS.length;
  startTrack(TRACKS[prev].id, 0);
}
