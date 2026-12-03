"use client";

import { useMemo, useState } from "react";
import {
  Store as StoreIcon,
  Search,
  X,
  Plus,
  Star,
  Trash2,
  Sparkles,
  ExternalLink,
  Zap,
} from "lucide-react";
import { useWindowStore, useToastStore } from "@/lib/stores";
import {
  CATALOG,
  useWebAppStore,
  makePackageFromUrl,
  type CatalogSeed,
  type WebAppPackage,
} from "@/lib/webapps";
import { setPendingWebApp } from "@/lib/handoff";
import { sounds } from "@/lib/sound";
import { PkgGlyph } from "./pkg-glyph";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* Catalog metadata: categories, blurbs, deterministic ratings         */
/* ------------------------------------------------------------------ */

const CATEGORY: Record<string, string> = {
  "pkg-youtube": "Video",
  "pkg-hotstar": "Video",
  "pkg-netflix": "Video",
  "pkg-prime": "Video",
  "pkg-twitch": "Video",
  "pkg-spotify": "Music",
  "pkg-whatsapp": "Social",
  "pkg-instagram": "Social",
  "pkg-x": "Social",
  "pkg-snapchat": "Social",
  "pkg-reddit": "Social",
  "pkg-facebook": "Social",
  "pkg-telegram": "Social",
  "pkg-discord": "Social",
  "pkg-linkedin": "Social",
  "pkg-pinterest": "Social",
  "pkg-amazon": "Shopping",
  "pkg-canva": "Creative",
  "pkg-gmail": "Google",
  "pkg-google": "Google",
};

const CATS = ["All", "Video", "Social", "Music", "Shopping", "Creative", "Google", "Your apps"];

const BLURB: Record<string, string> = {
  "pkg-youtube": "Real videos, real playback. Search, trending and watch pages run on the built-in OS player.",
  "pkg-hotstar": "Live sport, blockbuster movies and shows — the real JioHotstar, running on the Google Engine.",
  "pkg-netflix": "Series and films from the real Netflix service, fullscreen and ready.",
  "pkg-prime": "Amazon's streaming library, opened straight to the real service.",
  "pkg-spotify": "Music and podcasts from the real Spotify player.",
  "pkg-whatsapp": "Message your contacts on the real WhatsApp.",
  "pkg-instagram": "Photos and reels — Instagram opens the genuine service in a secure tab.",
  "pkg-x": "The real timeline, posts and trends.",
  "pkg-snapchat": "Snaps and chats from the real Snapchat app.",
  "pkg-reddit": "Communities, posts and votes from real Reddit.",
  "pkg-twitch": "Live streams from real Twitch channels.",
  "pkg-pinterest": "Boards, pins and ideas from the real Pinterest.",
  "pkg-linkedin": "Your professional network, opened securely.",
  "pkg-amazon": "Shop the real Amazon store.",
  "pkg-gmail": "Real Gmail — log in once and everything syncs.",
  "pkg-facebook": "The real Facebook, opened securely.",
  "pkg-canva": "Design anything with the real Canva editor.",
  "pkg-discord": "Servers, chats and calls from real Discord.",
  "pkg-telegram": "Fast messaging with the real Telegram.",
  "pkg-google": "Search the real Google.",
};

function blurbOf(p: { id: string; name: string; url: string }) {
  return BLURB[p.id] ?? `Your app — ${p.url} running fullscreen on the OS engine.`;
}

function ratingOf(id: string) {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) % 997;
  return 4.3 + (h % 7) / 10;
}

/* ------------------------------------------------------------------ */
/* The store                                                           */
/* ------------------------------------------------------------------ */

export function StoreApp() {
  const openApp = useWindowStore((s) => s.openApp);
  const toast = useToastStore((s) => s.toast);
  const installed = useWebAppStore((s) => s.installed);
  const addCustom = useWebAppStore((s) => s.addCustom);
  const uninstall = useWebAppStore((s) => s.uninstall);

  const [query, setQuery] = useState("");
  const [cat, setCat] = useState("All");
  const [selected, setSelected] = useState<WebAppPackage | null>(null);
  const [appName, setAppName] = useState("");
  const [appUrl, setAppUrl] = useState("");

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return installed.filter((p) => {
      const c = p.custom ? "Your apps" : (CATEGORY[p.id] ?? "Your apps");
      if (cat !== "All" && c !== cat) return false;
      if (!q) return true;
      return p.name.toLowerCase().includes(q) || p.vendor.toLowerCase().includes(q);
    });
  }, [installed, query, cat]);

  const featured = installed.find((p) => p.id === "pkg-hotstar");

  const open = (pkg: { id: string; name: string }) => {
    sounds.open();
    setPendingWebApp(pkg.id);
    openApp("webapp", { title: pkg.name, chromeless: true, maximized: true });
  };

  const createApp = () => {
    const pkg = makePackageFromUrl(appName, appUrl);
    if (!pkg) {
      toast("Invalid link", "Type a valid site link (e.g. hotstar.com)");
      return;
    }
    sounds.open();
    addCustom(pkg);
    setAppName("");
    setAppUrl("");
    toast("App added", `${pkg.name} is on your desktop and in the store`);
  };

  return (
    <div className="relative flex h-full min-h-0 flex-col bg-[#0d0a14] text-white">
      {/* header */}
      <div className="flex shrink-0 items-center gap-3 border-b border-white/10 px-4 py-3">
        <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-fuchsia-500 to-violet-600">
          <StoreIcon size={14} className="text-white" />
        </span>
        <span className="text-[15px] font-bold tracking-tight">Coolkid Store</span>
        <span className="hidden items-center gap-1 rounded-full bg-emerald-400/10 px-2.5 py-1 text-[10px] font-semibold text-emerald-400 sm:flex">
          <Zap size={10} /> Everything included — nothing to download
        </span>
        <div className="relative ml-auto w-44 sm:w-64">
          <Search
            size={13}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"
          />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search apps"
            aria-label="Search apps"
            className="w-full rounded-full border border-white/10 bg-white/[0.06] py-1.5 pl-8 pr-3 text-[12px] outline-none transition focus:border-white/30 placeholder:text-zinc-600"
          />
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        {/* featured hero */}
        {featured && (
          <div className="group relative mb-5 overflow-hidden rounded-3xl border border-white/10 p-6 sm:p-8">
            <div className="absolute inset-0 bg-gradient-to-br from-rose-600/90 via-red-700/70 to-[#1a0a10]" aria-hidden />
            <div
              className="pointer-events-none absolute -right-10 -top-14 size-56 rounded-full bg-rose-400/30 blur-3xl"
              aria-hidden
            />
            <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
              <span className="grid size-20 shrink-0 place-items-center rounded-[24px] bg-white/15 shadow-2xl backdrop-blur transition-transform group-hover:scale-105">
                <PkgGlyph pkg={featured} size={40} className="text-white" />
              </span>
              <div className="min-w-0 flex-1">
                <span className="rounded-full bg-white/20 px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest">
                  Featured
                </span>
                <h2 className="mt-2 text-2xl font-black tracking-tight sm:text-3xl">
                  {featured.name}
                </h2>
                <p className="mt-1.5 max-w-lg text-[13px] leading-relaxed text-white/80">
                  Live sport, movies and shows — the real service, running fullscreen on the
                  Google Engine. One tap and it opens.
                </p>
              </div>
              <button
                onClick={() => open(featured)}
                className="flex shrink-0 items-center gap-2 self-start rounded-full bg-white px-6 py-3 text-[14px] font-bold text-[#3b0a12] shadow-xl transition hover:brightness-95 active:scale-95 sm:self-center"
              >
                <ExternalLink size={15} /> Open app
              </button>
            </div>
          </div>
        )}

        {/* categories */}
        <div className="mb-4 flex flex-wrap gap-2">
          {CATS.map((c) => (
            <button
              key={c}
              onClick={() => {
                sounds.click();
                setCat(c);
              }}
              className={cn(
                "rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition",
                cat === c
                  ? "bg-gradient-to-r from-fuchsia-500 to-violet-600 text-white shadow-lg shadow-fuchsia-900/30"
                  : "border border-white/10 bg-white/[0.04] text-zinc-400 hover:bg-white/10 hover:text-white"
              )}
            >
              {c}
            </button>
          ))}
        </div>

        {/* app grid */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {list.map((p) => {
            const rating = ratingOf(p.id);
            return (
              <div
                key={p.id}
                className="group relative cursor-pointer overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] p-4 transition hover:border-white/25 hover:bg-white/[0.06]"
                onClick={() => {
                  sounds.click();
                  setSelected(p);
                }}
                onKeyDown={(e) => e.key === "Enter" && setSelected(p)}
                role="button"
                tabIndex={0}
                aria-label={`View ${p.name}`}
              >
                <div
                  className={cn(
                    "pointer-events-none absolute -right-8 -top-8 size-24 rounded-full bg-gradient-to-br opacity-20 blur-2xl transition group-hover:opacity-40",
                    p.color
                  )}
                  aria-hidden
                />
                <div className="flex items-center gap-3">
                  <span
                    className={cn(
                      "grid size-12 shrink-0 place-items-center rounded-[14px] bg-gradient-to-br shadow-lg",
                      p.color
                    )}
                  >
                    <PkgGlyph pkg={p} size={24} className="text-white" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[14px] font-bold">{p.name}</p>
                    <p className="truncate text-[11px] text-zinc-500">{p.vendor}</p>
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between">
                  <span className="flex items-center gap-1 text-[11px] font-medium text-zinc-400">
                    <Star size={11} className="fill-amber-400 text-amber-400" />
                    {rating.toFixed(1)}
                  </span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      open(p);
                    }}
                    className="rounded-full bg-white/10 px-3.5 py-1.5 text-[11px] font-bold transition hover:bg-white/25"
                  >
                    Open
                  </button>
                </div>
              </div>
            );
          })}
          {list.length === 0 && (
            <p className="col-span-full py-10 text-center text-[13px] text-zinc-500">
              No apps match “{query || cat}”.
            </p>
          )}
        </div>

        {/* add any site as an app */}
        <h2 className="mb-1 mt-7 text-[13px] font-semibold uppercase tracking-wider text-zinc-400">
          Make an app from any link
        </h2>
        <p className="mb-3 text-[11px] text-zinc-500">
          Paste a link and it becomes a real desktop app — fullscreen, with close and open
          buttons, running on the same engine as JioHotstar.
        </p>
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              value={appName}
              onChange={(e) => setAppName(e.target.value)}
              placeholder="App name (optional)"
              aria-label="App name"
              className="w-full shrink-0 rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-[13px] outline-none transition focus:border-white/40 placeholder:text-zinc-600 sm:w-44"
            />
            <input
              value={appUrl}
              onChange={(e) => setAppUrl(e.target.value)}
              placeholder="Link — e.g. hotstar.com or github.com"
              aria-label="App link"
              className="min-w-0 flex-1 rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-[13px] outline-none transition focus:border-white/40 placeholder:text-zinc-600"
            />
            <button
              onClick={createApp}
              disabled={!appUrl.trim()}
              className="flex shrink-0 items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-fuchsia-500 to-violet-600 px-4 py-2 text-[13px] font-semibold shadow-lg shadow-fuchsia-900/30 transition hover:brightness-110 active:scale-95 disabled:opacity-40"
            >
              <Plus size={14} /> Add app
            </button>
          </div>
        </div>
      </div>

      {/* detail overlay */}
      {selected && (
        <div
          className="absolute inset-0 z-30 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={() => setSelected(null)}
          role="presentation"
        >
          <div
            className="relative w-full max-w-md overflow-hidden rounded-3xl border border-white/10 bg-[#16101f] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label={`${selected.name} details`}
          >
            <div
              className={cn(
                "flex items-center gap-4 bg-gradient-to-br p-6",
                selected.color
              )}
            >
              <span className="grid size-16 shrink-0 place-items-center rounded-[20px] bg-white/20 shadow-xl backdrop-blur">
                <PkgGlyph pkg={selected} size={30} className="text-white" />
              </span>
              <div className="min-w-0">
                <h3 className="truncate text-xl font-black">{selected.name}</h3>
                <p className="truncate text-[12px] text-white/75">{selected.vendor}</p>
                <span className="mt-1 flex items-center gap-1 text-[12px] font-semibold text-white/90">
                  <Star size={12} className="fill-white text-white" />
                  {ratingOf(selected.id).toFixed(1)}
                </span>
              </div>
              <button
                aria-label="Close details"
                onClick={() => setSelected(null)}
                className="absolute right-3 top-3 grid size-8 place-items-center rounded-full bg-black/30 text-white transition hover:bg-black/50"
              >
                <X size={14} />
              </button>
            </div>
            <div className="p-6">
              <p className="text-[13px] leading-relaxed text-zinc-300">{blurbOf(selected)}</p>
              <p className="mt-3 flex items-center gap-1.5 text-[11px] font-medium text-emerald-400">
                <Sparkles size={11} /> Included with Coolkid OS — no download, it just opens
              </p>
              <div className="mt-5 flex items-center gap-3">
                <button
                  onClick={() => open(selected)}
                  className="flex flex-1 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-fuchsia-500 to-violet-600 px-5 py-2.5 text-[13px] font-bold shadow-lg shadow-fuchsia-900/30 transition hover:brightness-110 active:scale-95"
                >
                  <ExternalLink size={14} /> Open app
                </button>
                {selected.custom && (
                  <button
                    aria-label={`Remove ${selected.name}`}
                    onClick={() => {
                      sounds.close();
                      uninstall(selected.id);
                      setSelected(null);
                      toast("App removed", `${selected.name} was taken off the desktop`);
                    }}
                    className="grid size-10 place-items-center rounded-full border border-white/10 text-zinc-400 transition hover:bg-red-500/20 hover:text-red-400"
                  >
                    <Trash2 size={15} />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* kept for potential reuse of the seed type */
export type { CatalogSeed };
