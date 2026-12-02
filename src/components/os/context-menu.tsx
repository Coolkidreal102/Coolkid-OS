"use client";

import { useEffect, useRef, useState } from "react";
import {
  RefreshCw,
  Wallpaper as WallpaperIcon,
  Info,
  FilePlus2,
} from "lucide-react";
import { useWindowStore } from "@/lib/stores";
import { sounds } from "@/lib/sound";

interface ContextMenuState {
  x: number;
  y: number;
}

export function DesktopContextMenu({
  state,
  onClose,
  onOpenSettings,
  onAbout,
}: {
  state: ContextMenuState | null;
  onClose: () => void;
  onOpenSettings: () => void;
  onAbout: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const openApp = useWindowStore((s) => s.openApp);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (!state) return;
    const onDoc = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) onClose();
    };
    setTimeout(() => document.addEventListener("mousedown", onDoc), 0);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [state, onClose]);

  if (!state) return null;

  const item = (icon: React.ReactNode, label: string, action: () => void) => (
    <button
      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] text-zinc-700 hover:bg-black/5 dark:text-zinc-200 dark:hover:bg-white/10"
      onClick={() => {
        sounds.click();
        onClose();
        action();
      }}
    >
      <span className="text-zinc-500 dark:text-zinc-400">{icon}</span>
      {label}
    </button>
  );

  return (
    <div
      ref={ref}
      className="fixed z-[70] w-52 rounded-xl border border-black/10 bg-white/95 p-1.5 shadow-2xl backdrop-blur-xl ck-pop dark:border-white/10 dark:bg-[#1c1c22]/95"
      style={{ left: Math.min(state.x, window.innerWidth - 220), top: Math.min(state.y, window.innerHeight - 240) }}
    >
      {item(
        <RefreshCw size={14} className={refreshing ? "animate-spin" : ""} />,
        refreshing ? "Refreshing..." : "Refresh",
        () => {
          setRefreshing(true);
          setTimeout(() => setRefreshing(false), 700);
        }
      )}
      <div className="my-1 h-px bg-black/10 dark:bg-white/10" />
      {item(
        <FilePlus2 size={14} />,
        "New text file",
        () => openApp("notepad", { title: "Notepad" })
      )}
      {item(
        <WallpaperIcon size={14} />,
        "Change wallpaper",
        onOpenSettings
      )}
      <div className="my-1 h-px bg-black/10 dark:bg-white/10" />
      {item(<Info size={14} />, "About Coolkid OS", onAbout)}
    </div>
  );
}
