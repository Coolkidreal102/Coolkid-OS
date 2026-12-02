"use client";

import { useEffect, useState } from "react";
import {
  Palette,
  Monitor,
  Volume2,
  Wifi,
  Info,
  Check,
  Sparkles,
  Bell,
  Bluetooth,
} from "lucide-react";
import {
  useSettingsStore,
  WALLPAPERS,
  ACCENTS,
  useToastStore,
  useFSStore,
  useBrowserStore,
  DEFAULT_FS,
} from "@/lib/stores";
import { sounds } from "@/lib/sound";
import { cn } from "@/lib/utils";
import { CoolkidLogo } from "@/components/os/boot-screen";

type Section = "appearance" | "system" | "network" | "about";

const NAV: { id: Section; label: string; icon: React.ReactNode }[] = [
  { id: "appearance", label: "Appearance", icon: <Palette size={16} /> },
  { id: "system", label: "System", icon: <Monitor size={16} /> },
  { id: "network", label: "Network", icon: <Wifi size={16} /> },
  { id: "about", label: "About", icon: <Info size={16} /> },
];

function Row({
  icon,
  title,
  desc,
  children,
}: {
  icon?: React.ReactNode;
  title: string;
  desc?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-4 rounded-xl border border-black/5 bg-white p-4 dark:border-white/5 dark:bg-white/5">
      {icon && <span className="text-zinc-400 dark:text-zinc-500">{icon}</span>}
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-zinc-800 dark:text-zinc-100">{title}</p>
        {desc && <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">{desc}</p>}
      </div>
      {children}
    </div>
  );
}

function Toggle({ on, onClick }: { on: boolean; onClick: () => void }) {
  return (
    <button
      role="switch"
      aria-checked={on}
      onClick={() => {
        sounds.click();
        onClick();
      }}
      className={cn(
        "relative h-6 w-11 rounded-full transition",
        on ? "bg-[var(--accent)]" : "bg-zinc-300 dark:bg-white/20"
      )}
    >
      <span
        className={cn(
          "absolute top-0.5 size-5 rounded-full bg-white shadow transition-all",
          on ? "left-[22px]" : "left-0.5"
        )}
      />
    </button>
  );
}

export function SettingsApp() {
  const s = useSettingsStore();
  const [section, setSection] = useState<Section>("appearance");
  const toast = useToastStore((st) => st.toast);

  useEffect(() => {
    sounds.click();
  }, [section]);

  return (
    <div className="flex h-full min-h-0 bg-zinc-50 dark:bg-[#141418]">
      {/* nav */}
      <nav className="w-44 shrink-0 border-r border-black/5 p-3 dark:border-white/5">
        <p className="mb-2 px-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
          Settings
        </p>
        {NAV.map((n) => (
          <button
            key={n.id}
            onClick={() => setSection(n.id)}
            className={cn(
              "mb-1 flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] font-medium transition",
              section === n.id
                ? "bg-[var(--accent)]/15 text-[var(--accent)]"
                : "text-zinc-600 hover:bg-black/5 dark:text-zinc-300 dark:hover:bg-white/5"
            )}
          >
            {n.icon}
            {n.label}
          </button>
        ))}
      </nav>

      {/* content */}
      <div className="min-h-0 flex-1 overflow-y-auto p-5">
        {section === "appearance" && (
          <div className="space-y-3">
            <h2 className="mb-1 text-base font-semibold text-zinc-800 dark:text-zinc-100">Appearance</h2>

            <Row title="Theme" desc="Light or dark mode">
              <div className="flex gap-1 rounded-full bg-black/5 p-1 dark:bg-white/10">
                {(["light", "dark"] as const).map((t) => (
                  <button
                    key={t}
                    onClick={() => {
                      sounds.click();
                      s.setSettings({ theme: t });
                    }}
                    className={cn(
                      "rounded-full px-4 py-1 text-xs font-medium capitalize transition",
                      s.theme === t ? "bg-white text-zinc-900 shadow dark:bg-white/20 dark:text-white" : "text-zinc-500"
                    )}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </Row>

            <div className="rounded-xl border border-black/5 bg-white p-4 dark:border-white/5 dark:bg-white/5">
              <p className="text-sm font-medium text-zinc-800 dark:text-zinc-100">Accent color</p>
              <p className="mb-3 text-xs text-zinc-500 dark:text-zinc-400">
                Used across buttons, highlights and menus
              </p>
              <div className="flex gap-2.5">
                {Object.entries(ACCENTS).map(([name, hex]) => (
                  <button
                    key={name}
                    aria-label={`Accent ${name}`}
                    onClick={() => {
                      sounds.click();
                      s.setSettings({ accent: name });
                    }}
                    className={cn(
                      "grid size-8 place-items-center rounded-full transition hover:scale-110",
                      s.accent === name && "ring-2 ring-offset-2 ring-offset-white dark:ring-offset-[#141418]"
                    )}
                    style={{ background: hex, boxShadow: s.accent === name ? `0 0 0 2px ${hex}` : undefined }}
                  >
                    {s.accent === name && <Check size={14} className="text-zinc-900" />}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-black/5 bg-white p-4 dark:border-white/5 dark:bg-white/5">
              <p className="text-sm font-medium text-zinc-800 dark:text-zinc-100">Wallpaper</p>
              <p className="mb-3 text-xs text-zinc-500 dark:text-zinc-400">Pick your vibe</p>
              <div className="grid grid-cols-3 gap-3">
                {WALLPAPERS.map((w) => (
                  <button
                    key={w.id}
                    onClick={() => {
                      sounds.click();
                      s.setSettings({ wallpaper: w.id, theme: w.dark ? "dark" : "light" });
                      toast("Wallpaper set", w.name);
                    }}
                    className={cn(
                      "group overflow-hidden rounded-xl border-2 transition",
                      s.wallpaper === w.id
                        ? "border-[var(--accent)]"
                        : "border-transparent hover:border-white/30"
                    )}
                    aria-label={`Wallpaper ${w.name}`}
                  >
                    <div className="h-20 w-full transition group-hover:scale-105" style={{ background: w.css }} />
                    <p className="pt-1.5 text-[11px] font-medium text-zinc-600 dark:text-zinc-300">
                      {w.name}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {section === "system" && (
          <div className="space-y-3">
            <h2 className="mb-1 text-base font-semibold text-zinc-800 dark:text-zinc-100">System</h2>
            <Row icon={<Volume2 size={18} />} title="UI Sounds" desc="Beeps for clicks, opens and toasts">
              <Toggle on={s.sounds} onClick={() => s.setSettings({ sounds: !s.sounds })} />
            </Row>
            <Row icon={<Bell size={18} />} title="Volume" desc={`${Math.round(s.volume * 100)}%`}>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={s.volume}
                onChange={(e) => s.setSettings({ volume: Number(e.target.value) })}
                className="ck-range w-40"
                aria-label="Volume"
              />
            </Row>
            <Row icon={<Sparkles size={18} />} title="Brightness" desc={`${Math.round(s.brightness * 100)}%`}>
              <input
                type="range"
                min={0.4}
                max={1}
                step={0.05}
                value={s.brightness}
                onChange={(e) => s.setSettings({ brightness: Number(e.target.value) })}
                className="ck-range w-40"
                aria-label="Brightness"
              />
            </Row>
            <div className="pt-2">
              <button
                onClick={() => {
                  if (confirm("Reset all files, bookmarks and settings to factory defaults?")) {
                    useFSStore.setState({ tree: DEFAULT_FS });
                    useBrowserStore.setState({ bookmarks: PRESET_BOOKMARKS(), history: [] });
                    toast("Factory reset complete");
                  }
                }}
                className="rounded-full border border-red-300 px-4 py-2 text-[13px] font-medium text-red-500 transition hover:bg-red-50 dark:border-red-500/30 dark:hover:bg-red-500/10"
              >
                Factory reset
              </button>
            </div>
          </div>
        )}

        {section === "network" && (
          <div className="space-y-3">
            <h2 className="mb-1 text-base font-semibold text-zinc-800 dark:text-zinc-100">Network</h2>
            <Row icon={<Wifi size={18} />} title="Wi-Fi" desc="Coolkid-Home 5G · Excellent signal">
              <Toggle on={s.wifi} onClick={() => s.setSettings({ wifi: !s.wifi })} />
            </Row>
            <Row icon={<Bluetooth size={18} />} title="Bluetooth" desc="No devices connected">
              <Toggle on={s.bluetooth} onClick={() => s.setSettings({ bluetooth: !s.bluetooth })} />
            </Row>
            <Row icon={<Bell size={18} />} title="Do Not Disturb" desc="Silence notifications">
              <Toggle on={s.dnd} onClick={() => s.setSettings({ dnd: !s.dnd })} />
            </Row>
          </div>
        )}

        {section === "about" && (
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <CoolkidLogo size={64} />
              <div>
                <h2 className="text-xl font-bold text-zinc-800 dark:text-zinc-100">Coolkid OS</h2>
                <p className="text-sm text-zinc-500 dark:text-zinc-400">Version 1.0 “Hybrid”</p>
              </div>
            </div>
            <div className="rounded-xl border border-black/5 bg-white p-4 text-sm dark:border-white/5 dark:bg-white/5">
              <p className="mb-2 leading-relaxed text-zinc-600 dark:text-zinc-300">
                Coolkid OS is the best of three worlds: the elegance of macOS, the productivity
                of Windows, and the openness of Android.
              </p>
              <ul className="space-y-1 text-[13px] text-zinc-500 dark:text-zinc-400">
                <li>• Menu bar + traffic-light windows (macOS)</li>
                <li>• Start menu, taskbar, window snapping (Windows)</li>
                <li>• Quick settings, material accents, playful apps (Android)</li>
                <li>• Coolkid Browser with real web search & browsing</li>
              </ul>
            </div>
            <p className="text-xs text-zinc-400">
              Made with 😎 for cool kids everywhere.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function PRESET_BOOKMARKS() {
  return [
    { id: "bm-wiki", title: "Wikipedia", url: "https://en.wikipedia.org" },
    { id: "bm-hn", title: "Hacker News", url: "https://news.ycombinator.com" },
    { id: "bm-cnn", title: "CNN Lite", url: "https://lite.cnn.com" },
    { id: "bm-mdn", title: "MDN", url: "https://developer.mozilla.org" },
    { id: "bm-python", title: "Python Docs", url: "https://docs.python.org" },
    { id: "bm-example", title: "Example.com", url: "https://example.com" },
  ];
}
