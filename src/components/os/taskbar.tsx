"use client";

import { useEffect, useRef, useState } from "react";
import { LayoutGrid, Search, RotateCw, LogOut } from "lucide-react";
import { useWindowStore, type AppId } from "@/lib/stores";
import { APPS, APP_MAP, appOpenOpts } from "@/lib/apps";
import { sounds } from "@/lib/sound";
import { cn } from "@/lib/utils";
import { TASKBAR_H } from "./window";

interface TaskbarProps {
  onRestart: () => void;
  onShutdown: () => void;
}

const PINNED: AppId[] = ["browser", "store", "youtube", "hotstar", "files", "music", "maps", "weather", "terminal"];

export function Taskbar({ onRestart, onShutdown }: TaskbarProps) {
  const windows = useWindowStore((s) => s.windows);
  const openApp = useWindowStore((s) => s.openApp);
  const minimizeWindow = useWindowStore((s) => s.minimizeWindow);
  const [now, setNow] = useState(() => new Date());
  const [startOpen, setStartOpen] = useState(false);
  const [query, setQuery] = useState("");
  const startRef = useRef<HTMLDivElement>(null);
  const startBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const iv = setInterval(() => setNow(new Date()), 10000);
    return () => clearInterval(iv);
  }, []);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (
        startOpen &&
        !startRef.current?.contains(e.target as Node) &&
        !startBtnRef.current?.contains(e.target as Node)
      ) {
        setStartOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setStartOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      window.removeEventListener("keydown", onKey);
    };
  }, [startOpen]);

  const time = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  const date = now.toLocaleDateString([], { month: "short", day: "numeric" });

  const running = new Set(windows.map((w) => w.appId));
  const shown: AppId[] = [...PINNED, ...[...running].filter((a) => !PINNED.includes(a))];

  const handleAppClick = (appId: AppId) => {
    sounds.open();
    openApp(appId, appOpenOpts(APP_MAP[appId]));
  };

  const handleTaskbarClick = (appId: AppId) => {
    const appWins = windows.filter((w) => w.appId === appId);
    if (appWins.length === 0) {
      handleAppClick(appId);
      return;
    }
    const top = appWins.reduce((a, b) => (a.z > b.z ? a : b));
    const maxZ = Math.max(...windows.map((w) => w.z));
    if (top.z === maxZ && !top.minimized) {
      // focused -> minimize (Windows behavior)
      sounds.click();
      minimizeWindow(top.id);
    } else {
      sounds.click();
      useWindowStore.getState().focusWindow(top.id);
    }
  };

  const filtered = APPS.filter(
    (a) =>
      a.name.toLowerCase().includes(query.toLowerCase()) ||
      a.tagline.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <>
      {/* Start menu */}
      {startOpen && (
        <div
          ref={startRef}
          className="fixed bottom-[70px] left-1/2 z-[55] w-[min(92vw,560px)] -translate-x-1/2 rounded-2xl border border-black/10 bg-white/95 p-4 shadow-2xl backdrop-blur-2xl ck-pop dark:border-white/10 dark:bg-[#1c1c22]/95"
        >
          <div className="mb-3 flex items-center gap-2 rounded-full border border-black/10 bg-black/5 px-4 py-2 dark:border-white/10 dark:bg-white/5">
            <Search size={14} className="text-zinc-500" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search apps..."
              className="w-full bg-transparent text-sm text-zinc-800 outline-none placeholder:text-zinc-400 dark:text-zinc-100"
            />
          </div>
          <p className="mb-2 px-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            {query ? "Results" : "All apps"}
          </p>
          <div className="grid max-h-[240px] grid-cols-4 gap-1 overflow-y-auto sm:grid-cols-5">
            {filtered.map((app) => (
              <button
                key={app.id}
                onClick={() => {
                  setStartOpen(false);
                  handleAppClick(app.id);
                }}
                className="flex flex-col items-center gap-1.5 rounded-xl p-2.5 transition hover:bg-black/5 dark:hover:bg-white/10"
              >
                <span
                  className={cn(
                    "grid size-11 place-items-center rounded-[14px] bg-gradient-to-br text-white shadow-lg",
                    app.color
                  )}
                >
                  <app.icon size={22} className="drop-shadow" />
                </span>
                <span className="w-full truncate text-center text-[11px] font-medium text-zinc-700 dark:text-zinc-200">
                  {app.name}
                </span>
              </button>
            ))}
            {filtered.length === 0 && (
              <p className="col-span-4 py-6 text-center text-sm text-zinc-400 sm:col-span-5">
                No apps found
              </p>
            )}
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-black/10 pt-3 dark:border-white/10">
            <div className="flex items-center gap-2 px-1">
              <span className="grid size-8 place-items-center rounded-full bg-gradient-to-br from-fuchsia-400 via-violet-400 to-emerald-400 text-xs font-bold text-zinc-900">
                C
              </span>
              <span className="text-sm font-medium text-zinc-700 dark:text-zinc-200">coolkid</span>
            </div>
            <div className="flex items-center gap-1">
              <button
                aria-label="Restart"
                className="rounded-lg p-2 text-zinc-600 hover:bg-black/5 dark:text-zinc-300 dark:hover:bg-white/10"
                onClick={() => {
                  setStartOpen(false);
                  onRestart();
                }}
              >
                <RotateCw size={16} />
              </button>
              <button
                aria-label="Shut down"
                className="rounded-lg p-2 text-zinc-600 hover:bg-black/5 dark:text-zinc-300 dark:hover:bg-white/10"
                onClick={() => {
                  setStartOpen(false);
                  onShutdown();
                }}
              >
                <LogOut size={16} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Taskbar */}
      <div
        className="fixed inset-x-0 bottom-0 z-[50] flex items-center justify-between border-t border-black/5 bg-white/55 px-3 backdrop-blur-2xl dark:border-white/5 dark:bg-black/45"
        style={{ height: TASKBAR_H }}
      >
        {/* left: tray-ish weather slot */}
        <div className="hidden w-32 items-center gap-2 pl-1 text-[11px] text-zinc-600 dark:text-zinc-300 md:flex">
          <span className="text-base font-semibold text-zinc-800 dark:text-white">24°</span>
          <span className="leading-tight">
            Sunny
            <br />
            Cool City
          </span>
        </div>

        {/* center: start + apps */}
        <div className="mx-auto flex items-center gap-1.5">
          <button
            ref={startBtnRef}
            aria-label="Start menu"
            className={cn(
              "grid size-11 place-items-center rounded-xl transition hover:bg-black/10 active:scale-95 dark:hover:bg-white/10",
              startOpen && "bg-black/10 dark:bg-white/10"
            )}
            onClick={() => {
              sounds.click();
              setStartOpen((v) => !v);
            }}
          >
            <LayoutGrid size={22} className="text-zinc-700 dark:text-zinc-100" />
          </button>
          <div className="mx-1 h-8 w-px bg-black/10 dark:bg-white/10" />
          {shown.map((appId) => {
            const app = APP_MAP[appId];
            if (!app) return null;
            const isRunning = running.has(appId);
            const appWindows = windows.filter((w) => w.appId === appId);
            const maxZOfApp = appWindows.length ? Math.max(...appWindows.map((w) => w.z)) : -1;
            const visibleMaxZ = windows.filter((w) => !w.minimized).length
              ? Math.max(...windows.filter((w) => !w.minimized).map((w) => w.z))
              : -1;
            const appFocused = isRunning && maxZOfApp === visibleMaxZ && appWindows.some((w) => !w.minimized);
            return (
              <button
                key={appId}
                aria-label={app.name}
                title={app.name}
                className={cn(
                  "group relative grid size-11 place-items-center rounded-xl transition hover:bg-black/10 active:scale-90 dark:hover:bg-white/10",
                  appFocused && "bg-black/10 dark:bg-white/10"
                )}
                onClick={() => handleTaskbarClick(appId)}
              >
                <span
                  className={cn(
                    "grid size-8 place-items-center rounded-[10px] bg-gradient-to-br text-white shadow transition-transform group-hover:scale-105",
                    app.color
                  )}
                >
                  <app.icon size={17} />
                </span>
                {isRunning && (
                  <span
                    className={cn(
                      "absolute bottom-0.5 h-1 rounded-full bg-[var(--accent)] transition-all",
                      appFocused ? "w-5" : "w-1.5 opacity-60"
                    )}
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* right: clock */}
        <div className="flex w-32 items-center justify-end gap-2 pr-1 text-right">
          <div className="text-[11px] leading-tight tabular-nums text-zinc-700 dark:text-zinc-200">
            <div>{date}</div>
            <div className="text-[13px] font-semibold">{time}</div>
          </div>
        </div>
      </div>
    </>
  );
}
