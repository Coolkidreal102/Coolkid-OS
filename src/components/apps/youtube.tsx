"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Search as SearchIcon,
  Play,
  ChevronLeft,
  Loader2,
  AlertTriangle,
  Radio,
  Eye,
  ExternalLink,
  Flame,
  Maximize2,
} from "lucide-react";
import { sounds } from "@/lib/sound";

interface YTVideo {
  videoId: string;
  title: string;
  channel: string;
  views?: string;
  length?: string;
  live: boolean;
  thumb: string;
}

const SUGGESTIONS = [
  "lofi hip hop",
  "trailers 2026",
  "cricket highlights",
  "cartoon for kids",
  "space documentary",
  "coding music",
];

export function YouTubeApp() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<YTVideo[]>([]);
  const [trending, setTrending] = useState<YTVideo[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [watch, setWatch] = useState<YTVideo | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  /* load the real trending feed so the app opens with live content */
  useEffect(() => {
    let alive = true;
    fetch("/api/yt/trending")
      .then((r) => r.json())
      .then((d: { ok: boolean; results?: YTVideo[] }) => {
        if (alive && d.ok && d.results?.length) setTrending(d.results.slice(0, 12));
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const search = useCallback(async (q: string) => {
    const term = q.trim();
    if (!term) return;
    setLoading(true);
    setError(null);
    setWatch(null);
    sounds.click();
    try {
      const res = await fetch(`/api/yt/search?q=${encodeURIComponent(term)}`);
      const data = (await res.json()) as { ok: boolean; results?: YTVideo[]; error?: string };
      if (!data.ok || !data.results?.length) {
        throw new Error(data.error || "No results came back — try another search");
      }
      setResults(data.results);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Search failed");
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // focus the search box on open
    inputRef.current?.focus();
  }, []);

  const play = (v: YTVideo) => {
    sounds.open();
    setWatch(v);
  };

  return (
    <div className="flex h-full min-h-0 flex-col bg-[#0f0f0f] text-white">
      {/* header */}
      <div className="flex shrink-0 items-center gap-3 border-b border-white/10 px-4 py-3">
        {watch ? (
          <button
            onClick={() => {
              sounds.click();
              setWatch(null);
            }}
            className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-[12px] font-medium transition hover:bg-white/20"
          >
            <ChevronLeft size={14} /> Back
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <span className="grid size-7 place-items-center rounded-lg bg-[#ff0033]">
              <Play size={14} className="fill-white text-white" />
            </span>
            <span className="text-[15px] font-bold tracking-tight">
              You<span className="text-[#ff3366]">Tube</span>
            </span>
          </div>
        )}
        <form
          className="flex min-w-0 flex-1 items-center"
          onSubmit={(e) => {
            e.preventDefault();
            void search(query);
          }}
        >
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search real YouTube videos"
            aria-label="Search YouTube"
            className="min-w-0 flex-1 rounded-l-full border border-white/15 bg-black/40 px-4 py-2 text-[13px] outline-none transition focus:border-white/40 placeholder:text-zinc-500"
          />
          <button
            type="submit"
            aria-label="Search"
            className="grid size-9 place-items-center rounded-r-full border border-l-0 border-white/15 bg-white/10 transition hover:bg-white/20"
          >
            <SearchIcon size={15} />
          </button>
        </form>
      </div>

      {/* body */}
      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        {watch ? (
          <PlayerView video={watch} />
        ) : loading ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 text-zinc-400">
            <Loader2 size={28} className="animate-spin text-[#ff3366]" />
            <p className="text-[13px]">Searching YouTube for &ldquo;{query}&rdquo;…</p>
          </div>
        ) : error ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
            <AlertTriangle size={28} className="text-amber-400" />
            <p className="text-[13px] text-zinc-300">{error}</p>
            <button
              onClick={() => void search(query)}
              className="rounded-full bg-white/10 px-4 py-1.5 text-[12px] font-medium transition hover:bg-white/20"
            >
              Try again
            </button>
          </div>
        ) : results.length > 0 ? (
          <VideoGrid videos={results} onPlay={play} />
        ) : trending.length > 0 ? (
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Flame size={16} className="text-[#ff3366]" />
              <h2 className="text-[14px] font-semibold">Trending on YouTube</h2>
              <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                Live
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => {
                    setQuery(s);
                    void search(s);
                  }}
                  className="rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-[12px] text-zinc-300 transition hover:border-white/30 hover:bg-white/10"
                >
                  {s}
                </button>
              ))}
            </div>
            <VideoGrid videos={trending} onPlay={play} />
          </div>
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-4">
            <span className="grid size-16 place-items-center rounded-2xl bg-[#ff0033]/15">
              <Play size={26} className="fill-[#ff3366] text-[#ff3366]" />
            </span>
            <p className="text-[13px] text-zinc-400">
              Search anything — real videos, real playback.
            </p>
            <div className="flex max-w-md flex-wrap justify-center gap-2">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => {
                    setQuery(s);
                    void search(s);
                  }}
                  className="rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-[12px] text-zinc-300 transition hover:border-white/30 hover:bg-white/10"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function VideoGrid({ videos, onPlay }: { videos: YTVideo[]; onPlay: (v: YTVideo) => void }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {videos.map((v) => (
        <button
          key={v.videoId}
          onClick={() => onPlay(v)}
          className="group overflow-hidden rounded-xl border border-white/5 bg-white/[0.02] text-left transition hover:border-white/20 hover:bg-white/5"
        >
          <div className="relative aspect-video overflow-hidden bg-black">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={v.thumb}
              alt=""
              referrerPolicy="no-referrer"
              loading="lazy"
              className="size-full object-cover transition group-hover:scale-105"
            />
            {v.live ? (
              <span className="absolute bottom-1.5 right-1.5 flex items-center gap-1 rounded bg-[#ff0033] px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">
                <Radio size={10} /> Live
              </span>
            ) : (
              v.length && (
                <span className="absolute bottom-1.5 right-1.5 rounded bg-black/80 px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-white">
                  {v.length}
                </span>
              )
            )}
          </div>
          <div className="p-3">
            <p className="line-clamp-2 min-h-9 text-[13px] font-medium leading-snug">
              {v.title}
            </p>
            <p className="mt-1.5 truncate text-[11px] text-zinc-400">{v.channel}</p>
            <p className="mt-0.5 flex items-center gap-1 text-[11px] text-zinc-500">
              {v.views && (
                <>
                  <Eye size={11} /> {v.views}
                </>
              )}
            </p>
          </div>
        </button>
      ))}
    </div>
  );
}

function PlayerView({ video }: { video: YTVideo }) {
  const playerRef = useRef<HTMLDivElement>(null);
  const [fs, setFs] = useState(false);

  useEffect(() => {
    const onFs = () => setFs(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  const toggleFullscreen = useCallback(() => {
    const el = playerRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      void document.exitFullscreen();
    } else {
      void el.requestFullscreen().catch(() => {});
    }
  }, []);

  return (
    <div className="space-y-3">
      <div
        ref={playerRef}
        onDoubleClick={toggleFullscreen}
        className="group relative overflow-hidden rounded-xl border border-white/10 bg-black"
      >
        <iframe
          key={video.videoId}
          src={`https://www.youtube.com/embed/${video.videoId}?autoplay=1&rel=0`}
          title={video.title}
          className="aspect-video w-full"
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
        />
        <button
          aria-label={fs ? "Exit fullscreen" : "Fullscreen app mode"}
          title={fs ? "Exit fullscreen" : "Fullscreen app mode"}
          onClick={toggleFullscreen}
          className="absolute left-3 top-3 z-10 flex items-center gap-1.5 rounded-full bg-black/70 px-3 py-1.5 text-[11px] font-semibold text-white opacity-0 backdrop-blur transition group-hover:opacity-100 hover:bg-black/90"
        >
          <Maximize2 size={12} /> {fs ? "Exit fullscreen" : "Fullscreen"}
        </button>
      </div>
      <h2 className="text-[15px] font-semibold leading-snug">{video.title}</h2>
      <div className="flex items-center gap-2 text-[12px] text-zinc-400">
        <span className="truncate">{video.channel}</span>
        {video.views && (
          <>
            <span aria-hidden>·</span>
            <span className="whitespace-nowrap">{video.views}</span>
          </>
        )}
      </div>
      <p className="text-[11px] text-zinc-600">
        Playing in the real YouTube player — quality, ads and controls are YouTube&apos;s own.
        If YouTube asks you to sign in, tap the link below to watch it there.
      </p>
      <a
        href={`https://www.youtube.com/watch?v=${video.videoId}`}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-[12px] font-medium text-zinc-300 transition hover:border-white/30 hover:bg-white/10"
      >
        Open on youtube.com <ExternalLink size={12} />
      </a>
    </div>
  );
}
