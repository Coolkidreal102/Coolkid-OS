"use client";

import { useEffect, useRef } from "react";
import {
  Wifi,
  Bluetooth,
  Moon,
  Sun,
  Sunset,
  Plane,
  Volume2,
  VolumeX,
  BellOff,
  Bell,
  Settings as SettingsIcon,
  Power,
} from "lucide-react";
import { useSettingsStore, useWindowStore } from "@/lib/stores";
import { sounds } from "@/lib/sound";
import { cn } from "@/lib/utils";

interface QuickSettingsProps {
  open: boolean;
  onClose: () => void;
  onOpenSettings: () => void;
  onShutdown: () => void;
}

export function QuickSettings({ open, onClose, onOpenSettings, onShutdown }: QuickSettingsProps) {
  const s = useSettingsStore();
  const openApp = useWindowStore((st) => st.openApp);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) onClose();
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    setTimeout(() => document.addEventListener("mousedown", onDoc), 0);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  const tiles: {
    icon: React.ReactNode;
    label: string;
    on: boolean;
    toggle: () => void;
  }[] = [
    {
      icon: <Wifi size={18} />,
      label: "Wi-Fi",
      on: s.wifi && !s.airplaneMode,
      toggle: () => s.setSettings({ wifi: !s.wifi }),
    },
    {
      icon: <Bluetooth size={18} />,
      label: "Bluetooth",
      on: s.bluetooth && !s.airplaneMode,
      toggle: () => s.setSettings({ bluetooth: !s.bluetooth }),
    },
    {
      icon: <Plane size={18} />,
      label: "Airplane",
      on: s.airplaneMode,
      toggle: () =>
        s.setSettings(
          s.airplaneMode
            ? { airplaneMode: false, wifi: true }
            : { airplaneMode: true, wifi: false, bluetooth: false }
        ),
    },
    {
      icon: <Sunset size={18} />,
      label: "Night Shift",
      on: s.nightShift,
      toggle: () => s.setSettings({ nightShift: !s.nightShift }),
    },
    {
      icon: s.dnd ? <BellOff size={18} /> : <Bell size={18} />,
      label: "Do Not Disturb",
      on: s.dnd,
      toggle: () => s.setSettings({ dnd: !s.dnd }),
    },
    {
      icon: s.sounds ? <Volume2 size={18} /> : <VolumeX size={18} />,
      label: "UI Sounds",
      on: s.sounds,
      toggle: () => s.setSettings({ sounds: !s.sounds }),
    },
    {
      icon: s.theme === "dark" ? <Moon size={18} /> : <Sun size={18} />,
      label: s.theme === "dark" ? "Dark Mode" : "Light Mode",
      on: s.theme === "dark",
      toggle: () => s.setSettings({ theme: s.theme === "dark" ? "light" : "dark" }),
    },
  ];

  return (
    <div
      ref={ref}
      className="fixed right-2 top-[40px] z-[58] w-[min(92vw,360px)] rounded-2xl border border-black/10 bg-white/95 p-4 shadow-2xl backdrop-blur-2xl ck-pop dark:border-white/10 dark:bg-[#1c1c22]/95"
    >
      <div className="mb-3 flex items-center justify-between text-[13px] font-medium text-zinc-700 dark:text-zinc-200">
        <span>Quick settings</span>
        <span className="text-[11px] text-zinc-400">
          {new Date().toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" })}
        </span>
      </div>

      {/* tiles */}
      <div className="grid grid-cols-2 gap-2">
        {tiles.map((t) => (
          <button
            key={t.label}
            onClick={() => {
              sounds.click();
              t.toggle();
            }}
            className={cn(
              "flex items-center gap-2.5 rounded-xl p-3 text-left text-[12px] font-medium transition active:scale-95",
              t.on
                ? "bg-[var(--accent)] text-zinc-950"
                : "bg-black/5 text-zinc-600 dark:bg-white/10 dark:text-zinc-300"
            )}
          >
            <span className={cn(t.on ? "text-zinc-900" : "text-zinc-500 dark:text-zinc-400")}>{t.icon}</span>
            <span className="truncate">{t.label}</span>
          </button>
        ))}
      </div>

      {/* brightness */}
      <div className="mt-3">
        <p className="mb-1 text-[11px] font-medium text-zinc-500 dark:text-zinc-400">Brightness</p>
        <input
          type="range"
          min={0.4}
          max={1}
          step={0.05}
          value={s.brightness}
          onChange={(e) => s.setSettings({ brightness: Number(e.target.value) })}
          className="ck-range w-full"
          aria-label="Brightness"
        />
      </div>

      {/* volume */}
      <div className="mt-2">
        <p className="mb-1 text-[11px] font-medium text-zinc-500 dark:text-zinc-400">Volume</p>
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={s.volume}
          onChange={(e) => s.setSettings({ volume: Number(e.target.value) })}
          className="ck-range w-full"
          aria-label="Volume"
        />
      </div>

      {/* footer */}
      <div className="mt-4 flex items-center justify-between border-t border-black/10 pt-3 dark:border-white/10">
        <button
          className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-[12px] font-medium text-zinc-600 hover:bg-black/5 dark:text-zinc-300 dark:hover:bg-white/10"
          onClick={() => {
            onClose();
            openApp("settings", { title: "Settings" });
            sounds.open();
          }}
        >
          <SettingsIcon size={15} /> All settings
        </button>
        <button
          className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-[12px] font-medium text-red-500 hover:bg-red-500/10"
          onClick={() => {
            onClose();
            onShutdown();
          }}
        >
          <Power size={15} /> Power
        </button>
      </div>
    </div>
  );
}
