"use client";

import React, { useState } from "react";
import { Search, Globe, History, Lock, ShieldAlert, Star } from "lucide-react";
import type { Bookmark, HistoryItem } from "@/lib/stores";
import { cn } from "@/lib/utils";

export interface FaviconProps {
  url: string;
  size?: number;
}

export function Favicon({ url, size = 16 }: FaviconProps) {
  const [failed, setFailed] = useState(false);
  let host = "";
  try {
    host = new URL(url).hostname;
  } catch {
    host = "";
  }
  if (!host || failed) {
    return (
      <span
        className="grid shrink-0 place-items-center rounded bg-zinc-200 text-[9px] font-bold uppercase text-zinc-600 dark:bg-white/10 dark:text-zinc-300"
        style={{ width: size, height: size }}
      >
        {host ? host[0] : "?"}
      </span>
    );
  }
  return (
    <img
      src={`https://www.google.com/s2/favicons?domain=${host}&sz=${size * 2}`}
      width={size}
      height={size}
      alt=""
      referrerPolicy="no-referrer"
      loading="lazy"
      className="shrink-0 rounded-sm"
      onError={() => setFailed(true)}
    />
  );
}

/* Google-style wordmark (the OS search engine) */
function GoogleWordmark({ className = "" }: { className?: string }) {
  const letters: { c: string; k: string }[] = [
    { c: "G", k: "text-[#4285F4]" },
    { c: "o", k: "text-[#EA4335]" },
    { c: "o", k: "text-[#FBBC05]" },
    { c: "g", k: "text-[#4285F4]" },
    { c: "l", k: "text-[#34A853]" },
    { c: "e", k: "text-[#EA4335]" },
  ];
  return (
    <span className={cn("font-bold tracking-tight", className)} aria-label="Google">
      {letters.map((l, i) => (
        <span key={i} className={l.k}>
          {l.c}
        </span>
      ))}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* New tab page                                                        */
/* ------------------------------------------------------------------ */

export function NewTabPage({
  onSearch,
  bookmarks,
  history,
}: {
  onSearch: (q: string) => void;
  bookmarks: Bookmark[];
  history: HistoryItem[];
}) {
  const [q, setQ] = useState("");
  const top = bookmarks.slice(0, 8);
  return (
    <div className="flex h-full flex-col items-center overflow-y-auto bg-gradient-to-b from-zinc-50 to-zinc-100 px-6 py-10 dark:from-[#141418] dark:to-[#1a1a20]">
      <div className="mb-1 text-4xl">😎</div>
      <GoogleWordmark className="text-4xl" />
      <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
        The Google engine, inside Coolkid OS
      </p>

      <form
        className="mt-6 flex w-full max-w-xl items-center gap-2 rounded-full border border-black/10 bg-white px-5 py-3 shadow-lg dark:border-white/10 dark:bg-white/5"
        onSubmit={(e) => {
          e.preventDefault();
          if (q.trim()) onSearch(q.trim());
        }}
      >
        <Search size={18} className="text-zinc-400" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search Google or type a URL"
          className="w-full bg-transparent text-sm text-zinc-800 outline-none placeholder:text-zinc-400 dark:text-zinc-100"
          aria-label="Search the web"
        />
      </form>

      <div className="mt-8 grid w-full max-w-xl grid-cols-4 gap-3 sm:grid-cols-4">
        {top.map((b) => (
          <button
            key={b.id}
            onClick={() => onSearch(b.url)}
            className="flex flex-col items-center gap-2 rounded-xl border border-black/5 bg-white/70 p-3 transition hover:-translate-y-0.5 hover:shadow-md dark:border-white/5 dark:bg-white/5"
          >
            <Favicon url={b.url} size={28} />
            <span className="w-full truncate text-center text-[11px] font-medium text-zinc-700 dark:text-zinc-300">
              {b.title}
            </span>
          </button>
        ))}
      </div>

      {history.length > 0 && (
        <div className="mt-10 w-full max-w-xl">
          <p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            <History size={12} /> Recently visited
          </p>
          <div className="rounded-xl border border-black/5 bg-white/70 dark:border-white/5 dark:bg-white/5">
            {history.slice(0, 5).map((h) => (
              <button
                key={h.id}
                onClick={() => onSearch(h.url)}
                className="flex w-full items-center gap-3 border-b border-black/5 px-4 py-2.5 text-left last:border-0 hover:bg-black/5 dark:border-white/5 dark:hover:bg-white/10"
              >
                <Favicon url={h.url} />
                <span className="min-w-0 flex-1 truncate text-[13px] text-zinc-700 dark:text-zinc-200">
                  {h.title || h.url}
                </span>
                <span className="hidden shrink-0 text-[11px] text-zinc-400 sm:block">
                  {new Date(h.at).toLocaleDateString([], { month: "short", day: "numeric" })}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Search results page                                                 */
/* ------------------------------------------------------------------ */

export interface WebResult {
  title: string;
  url: string;
  snippet: string;
  host: string;
}

export function SearchResultsPage({
  query,
  results,
  onNavigate,
  onSearch,
  engine,
}: {
  query: string;
  results: WebResult[];
  onNavigate: (url: string) => void;
  onSearch: (q: string) => void;
  engine: string;
}) {
  return (
    <div className="h-full overflow-y-auto bg-zinc-50 dark:bg-[#141418]">
      <div className="border-b border-black/5 bg-white/80 px-5 py-3 backdrop-blur dark:border-white/5 dark:bg-[#1a1a20]/80">
        <div className="mx-auto flex max-w-3xl items-center gap-3">
          <GoogleWordmark className="text-lg" />
          <form
            className="flex w-full max-w-md items-center gap-2 rounded-full border border-black/10 bg-white px-4 py-2 dark:border-white/10 dark:bg-white/5"
            onSubmit={(e) => {
              e.preventDefault();
              const v = (e.currentTarget.elements.namedItem("q") as HTMLInputElement).value;
              if (v.trim()) onSearch(v.trim());
            }}
          >
            <Search size={14} className="text-zinc-400" />
            <input
              name="q"
              defaultValue={query}
              key={query}
              className="w-full bg-transparent text-sm text-zinc-800 outline-none dark:text-zinc-100"
              aria-label="Search again"
            />
          </form>
        </div>
      </div>
      <div className="mx-auto max-w-3xl px-5 py-5">
        <p className="mb-4 text-xs text-zinc-400">
          {results.length} results for “{query}” · via {engine === "google" ? "Google" : "Google Lite"}
        </p>
        {results.map((r, i) => (
          <div key={r.url + i} className="mb-6">
            <button
              onClick={() => onNavigate(r.url)}
              className="group text-left"
              aria-label={`Open ${r.title}`}
            >
              <div className="flex items-center gap-2 text-[12px] text-zinc-500 dark:text-zinc-400">
                <Favicon url={r.url} size={14} />
                <span className="truncate">{r.host || r.url}</span>
              </div>
              <h3 className="mt-0.5 text-lg font-medium leading-snug text-blue-700 group-hover:underline dark:text-blue-400 dark:group-hover:text-blue-300">
                {r.title}
              </h3>
            </button>
            {r.snippet && (
              <p className="mt-1 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                {r.snippet}
              </p>
            )}
          </div>
        ))}
        {results.length === 0 && (
          <div className="py-16 text-center">
            <p className="text-3xl">🕵️</p>
            <p className="mt-3 text-sm text-zinc-500">
              No results found for “{query}”. Try different words.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Error page                                                          */
/* ------------------------------------------------------------------ */

export function ErrorPage({
  url,
  error,
  onRetry,
  onHome,
}: {
  url: string;
  error: string;
  onRetry: () => void;
  onHome: () => void;
}) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 bg-zinc-50 px-6 text-center dark:bg-[#141418]">
      <ShieldAlert size={44} className="text-zinc-300 dark:text-zinc-600" />
      <div>
        <h2 className="text-lg font-semibold text-zinc-800 dark:text-zinc-100">
          This page could not be loaded
        </h2>
        <p className="mt-1 max-w-md break-all text-sm text-zinc-500">{url}</p>
        <p className="mt-1 text-xs text-zinc-400">{error}</p>
      </div>
      <div className="flex gap-3">
        <button
          onClick={onRetry}
          className="rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-medium text-zinc-950 transition hover:brightness-110"
        >
          Try again
        </button>
        <button
          onClick={onHome}
          className="rounded-lg border border-black/10 px-4 py-2 text-sm font-medium text-zinc-700 transition hover:bg-black/5 dark:border-white/10 dark:text-zinc-300 dark:hover:bg-white/10"
        >
          Back to start
        </button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Loading page                                                        */
/* ------------------------------------------------------------------ */

export function LoadingPage() {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 bg-zinc-50 dark:bg-[#141418]">
      <Globe size={32} className="animate-pulse text-zinc-300 dark:text-zinc-600" />
      <div className="flex items-center gap-2 text-xs text-zinc-400">
        <Lock size={11} /> Connecting securely...
      </div>
    </div>
  );
}

export function StarToggle({ filled }: { filled: boolean }) {
  return (
    <Star
      size={16}
      className={cn(
        "transition",
        filled ? "fill-amber-400 text-amber-400" : "text-zinc-400 hover:text-zinc-500"
      )}
    />
  );
}
