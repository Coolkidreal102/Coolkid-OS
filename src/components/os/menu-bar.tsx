"use client";

import { useEffect, useRef, useState } from "react";
import {
  Wifi,
  Volume2,
  VolumeX,
  BatteryFull,
  Bell,
  ChevronDown,
  Plane,
  Sunset,
  Music2,
} from "lucide-react";
import { useSettingsStore, useMusicStore } from "@/lib/stores";
import { useWindowStore } from "@/lib/stores";
import { APP_MAP } from "@/lib/apps";
import { trackById } from "@/lib/music";
import { sounds } from "@/lib/sound";
import { CoolkidLogo } from "./boot-screen";

interface MenuBarProps {
  onRestart: () => void;
  onShutdown: () => void;
  onOpenSettings: () => void;
  onOpenQuickSettings: () => void;
}

export function MenuBar({
  onRestart,
  onShutdown,
  onOpenSettings,
  onOpenQuickSettings,
}: MenuBarProps) {
  const [now, setNow] = useState(() => new Date());
  const [menuOpen, setMenuOpen] = useState(false);
  const { wifi, volume, dnd, sounds: snd, nightShift, airplaneMode } = useSettingsStore();
  const musicTrackId = useMusicStore((st) => st.trackId);
  const musicPlaying = useMusicStore((st) => st.playing);
  const windows = useWindowStore((s) => s.windows);
  const openApp = useWindowStore((s) => s.openApp);
  const focusRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const iv = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(iv);
  }, []);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (
        menuOpen &&
        !menuRef.current?.contains(e.target as Node) &&
        !focusRef.current?.contains(e.target as Node)
      ) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [menuOpen]);

  const time = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  const date = now.toLocaleDateString([], { month: "short", day: "numeric" });

  const focused = [...windows]
    .filter((w) => !w.minimized)
    .sort((a, b) => b.z - a.z)[0];
  const appName = focused
    ? focused.title || APP_MAP[focused.appId]?.name
    : "Finder";

  const item = (label: string, onClick: () => void) => (
    <button
      key={label}
      className="flex w-full items-center justify-between rounded-md px-3 py-1.5 text-left text-[13px] text-zinc-700 hover:bg-black/5 dark:text-zinc-100 dark:hover:bg-white/10"
      onClick={() => {
        sounds.click();
        setMenuOpen(false);
        onClick();
      }}
    >
      {label}
    </button>
  );

  return (
    <div className="fixed inset-x-0 top-0 z-[60] flex h-[34px] items-center justify-between border-b border-black/5 bg-white/50 px-3 backdrop-blur-xl dark:border-white/5 dark:bg-black/45">
      <div className="flex items-center gap-1" ref={focusRef}>
        <button
          aria-label="Coolkid menu"
          className="rounded-md p-1.5 hover:bg-black/10 dark:hover:bg-white/10"
          onClick={() => {
            sounds.click();
            setMenuOpen((v) => !v);
          }}
        >
          <CoolkidLogo size={18} />
        </button>
        <span className="ml-1 text-[13px] font-semibold text-zinc-800 dark:text-white">{appName}</span>
        <span className="ml-2 hidden text-[12px] text-zinc-500 dark:text-white/60 sm:inline">File Edit View</span>
      </div>

      <div className="flex items-center gap-1">
        {musicPlaying && (
          <button
            className="hidden items-center gap-1.5 rounded-md px-1.5 py-1 text-[11px] font-medium text-zinc-700 hover:bg-black/10 sm:flex dark:text-zinc-200 dark:hover:bg-white/10"
            aria-label="Now playing — open Cool Music"
            title={`Now playing: ${trackById(musicTrackId).title}`}
            onClick={() => {
              sounds.open();
              openApp("music", { title: "Cool Music" });
            }}
          >
            <Music2 size={12} className="animate-pulse text-[var(--accent)]" />
            <span className="max-w-28 truncate">{trackById(musicTrackId).title}</span>
          </button>
        )}
        {nightShift && (
          <span className="rounded-md p-1.5 text-amber-500" aria-label="Night Shift on" title="Night Shift on">
            <Sunset size={14} />
          </span>
        )}
        <button
          className="rounded-md p-1.5 text-zinc-700 hover:bg-black/10 dark:text-white/80 dark:hover:bg-white/10 dark:hover:text-white"
          aria-label="Wi-Fi status"
          onClick={onOpenQuickSettings}
        >
          {airplaneMode ? (
            <Plane size={14} className="text-zinc-500" />
          ) : (
            <Wifi size={14} className={wifi ? "" : "opacity-30"} />
          )}
        </button>
        <button
          className="rounded-md p-1.5 text-zinc-700 hover:bg-black/10 dark:text-white/80 dark:hover:bg-white/10 dark:hover:text-white"
          aria-label="Sound status"
          onClick={onOpenQuickSettings}
        >
          {snd && volume > 0 ? <Volume2 size={14} /> : <VolumeX size={14} />}
        </button>
        <button className="rounded-md p-1.5 text-zinc-700 hover:bg-black/10 dark:text-white/80" aria-label="Battery">
          <BatteryFull size={16} />
        </button>
        <button
          className="rounded-md p-1.5 text-zinc-700 hover:bg-black/10 dark:text-white/80 dark:hover:bg-white/10 dark:hover:text-white"
          aria-label="Notifications"
          onClick={onOpenQuickSettings}
        >
          <Bell size={14} />
        </button>
        <span className="ml-1 cursor-default text-[12px] font-medium tabular-nums text-zinc-800 dark:text-white/90">
          {date} {time}
        </span>
        <button
          className="rounded-md p-1.5 text-zinc-700 hover:bg-black/10 dark:text-white/80 dark:hover:bg-white/10"
          aria-label="Quick settings"
          onClick={onOpenQuickSettings}
        >
          <ChevronDown size={14} />
        </button>
      </div>

      {/* logo dropdown */}
      {menuOpen && (
        <div
          ref={menuRef}
          className="absolute left-2 top-[38px] w-56 rounded-xl border border-black/10 bg-white/95 p-1.5 shadow-2xl backdrop-blur-xl ck-pop dark:border-white/10 dark:bg-[#1c1c22]/95"
        >
          {item("About This Computer", onOpenSettings)}
          <div className="my-1 h-px bg-black/10 dark:bg-white/10" />
          {item("System Settings", onOpenSettings)}
          {item("Restart", onRestart)}
          {item("Shut Down", onShutdown)}
        </div>
      )}
    </div>
  );
}
