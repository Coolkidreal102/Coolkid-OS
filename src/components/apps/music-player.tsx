"use client";

import { useRef, useState } from "react";
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Repeat,
  Shuffle,
  Disc3,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useMusicStore } from "@/lib/stores";
import {
  TRACKS,
  trackSeconds,
  startTrack,
  togglePlay,
  seekTo,
  nextTrack,
  prevTrack,
  setMusicVolume,
} from "@/lib/music";
import { sounds } from "@/lib/sound";
import { cn } from "@/lib/utils";

const fmt = (s: number) =>
  `${Math.floor(s / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, "0")}`;

function Visualizer({ playing }: { playing: boolean }) {
  return (
    <div className="flex h-9 items-end gap-[3px]" aria-hidden>
      {Array.from({ length: 14 }).map((_, i) => (
        <span
          key={i}
          className="w-[3px] origin-bottom animate-ck-viz rounded-full bg-gradient-to-t from-[var(--accent)] to-fuchsia-300"
          style={{
            animationDelay: `${(i % 7) * 0.12}s`,
            animationDuration: `${0.5 + (i % 5) * 0.11}s`,
            animationPlayState: playing ? "running" : "paused",
            height: `${36 + (i % 4) * 18}%`,
          }}
        />
      ))}
    </div>
  );
}

export function MusicPlayerApp() {
  const music = useMusicStore();
  const [vol, setVol] = useState(0.7);
  const barRef = useRef<HTMLDivElement>(null);
  const track = TRACKS.find((t) => t.id === music.trackId) ?? TRACKS[0];
  const pct = music.duration > 0 ? Math.min(1, music.position / music.duration) : 0;

  const onSeekBar = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = barRef.current;
    if (!el || music.duration <= 0) return;
    const rect = el.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    seekTo(ratio * music.duration);
  };

  const iconBtn =
    "grid place-items-center rounded-full text-zinc-400 transition hover:text-white hover:bg-white/10 active:scale-90";

  return (
    <div className="flex h-full min-h-0 flex-col bg-[#0c0c12] text-white">
      {/* header */}
      <div className="flex items-center justify-between px-5 pt-4">
        <div>
          <h2 className="text-base font-bold tracking-tight">
            Cool<span className="text-[var(--accent)]">Music</span>
          </h2>
          <p className="text-[11px] text-zinc-500">
            {TRACKS.length} synth tracks · generated live, zero files
          </p>
        </div>
        <Visualizer playing={music.playing} />
      </div>

      {/* now playing */}
      <div className="mx-5 mt-4 flex items-center gap-4 rounded-2xl border border-white/5 bg-white/5 p-4">
        <div
          className="grid size-20 shrink-0 place-items-center rounded-xl shadow-lg"
          style={{ background: track.art }}
        >
          <Disc3
            size={34}
            className={cn("text-white/90 drop-shadow", music.playing && "animate-spin")}
            style={{ animationDuration: "3.5s" }}
          />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-lg font-semibold">{track.title}</p>
          <p className="text-xs text-zinc-400">
            {track.artist} · {track.bpm} BPM
          </p>
          {/* progress */}
          <div className="mt-2.5">
            <div
              ref={barRef}
              role="slider"
              aria-label="Seek"
              aria-valuenow={Math.round(pct * 100)}
              tabIndex={0}
              onPointerDown={onSeekBar}
              onKeyDown={(e) => {
                if (e.key === "ArrowRight") seekTo(music.position + 5);
                if (e.key === "ArrowLeft") seekTo(music.position - 5);
              }}
              className="group h-1.5 cursor-pointer rounded-full bg-white/15"
            >
              <div
                className="h-full rounded-full bg-[var(--accent)]"
                style={{ width: `${pct * 100}%` }}
              />
            </div>
            <div className="mt-1 flex justify-between text-[10px] tabular-nums text-zinc-500">
              <span>{fmt(music.position)}</span>
              <span>{fmt(music.duration)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* controls */}
      <div className="mt-3 flex items-center justify-center gap-2">
        <button
          aria-label="Shuffle"
          title="Shuffle"
          onClick={() => {
            sounds.click();
            music.patch({ shuffle: !music.shuffle });
          }}
          className={cn(iconBtn, "size-9", music.shuffle && "text-[var(--accent)]")}
        >
          <Shuffle size={15} />
        </button>
        <button
          aria-label="Previous track"
          onClick={() => {
            sounds.click();
            prevTrack();
          }}
          className={cn(iconBtn, "size-10")}
        >
          <SkipBack size={18} />
        </button>
        <button
          aria-label={music.playing ? "Pause" : "Play"}
          onClick={() => {
            sounds.click();
            togglePlay();
          }}
          className="grid size-12 place-items-center rounded-full bg-[var(--accent)] text-zinc-950 shadow-lg transition hover:brightness-110 active:scale-90"
        >
          {music.playing ? <Pause size={20} /> : <Play size={20} className="ml-0.5" />}
        </button>
        <button
          aria-label="Next track"
          onClick={() => {
            sounds.click();
            nextTrack();
          }}
          className={cn(iconBtn, "size-10")}
        >
          <SkipForward size={18} />
        </button>
        <button
          aria-label="Repeat"
          title="Repeat"
          onClick={() => {
            sounds.click();
            music.patch({ repeat: !music.repeat });
          }}
          className={cn(iconBtn, "size-9", music.repeat && "text-[var(--accent)]")}
        >
          <Repeat size={15} />
        </button>
      </div>

      {/* volume */}
      <div className="mx-auto mt-3 flex w-56 items-center gap-2">
        {vol > 0 ? <Volume2 size={14} className="text-zinc-500" /> : <VolumeX size={14} className="text-zinc-500" />}
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={vol}
          onChange={(e) => {
            const v = Number(e.target.value);
            setVol(v);
            setMusicVolume(v);
          }}
          className="ck-range w-full"
          aria-label="Music volume"
        />
      </div>

      {/* playlist */}
      <div className="mt-3 min-h-0 flex-1 overflow-y-auto px-5 pb-4">
        <p className="sticky top-0 bg-[#0c0c12] py-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
          Up next
        </p>
        {TRACKS.map((t) => {
          const active = t.id === music.trackId;
          return (
            <button
              key={t.id}
              onClick={() => {
                sounds.click();
                startTrack(t.id, 0);
              }}
              className={cn(
                "flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition",
                active ? "bg-white/10" : "hover:bg-white/5"
              )}
            >
              <span
                className="grid size-9 shrink-0 place-items-center rounded-lg"
                style={{ background: t.art }}
              >
                {active ? (
                  <span className="flex h-3 items-end gap-[2px]" aria-hidden>
                    <span
                      className="w-[3px] rounded-full bg-white animate-ck-viz"
                      style={{ height: "100%", animationDuration: "0.45s" }}
                    />
                    <span
                      className="w-[3px] rounded-full bg-white animate-ck-viz"
                      style={{ height: "100%", animationDelay: "0.15s", animationDuration: "0.55s" }}
                    />
                    <span
                      className="w-[3px] rounded-full bg-white animate-ck-viz"
                      style={{ height: "100%", animationDelay: "0.3s", animationDuration: "0.4s" }}
                    />
                  </span>
                ) : (
                  <Play size={13} className="text-white/80" />
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span
                  className={cn(
                    "block truncate text-[13px] font-medium",
                    active ? "text-[var(--accent)]" : "text-zinc-200"
                  )}
                >
                  {t.title}
                </span>
                <span className="block text-[11px] text-zinc-500">{t.artist}</span>
              </span>
              <span className="text-[11px] tabular-nums text-zinc-500">
                {fmt(trackSeconds(t))}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
