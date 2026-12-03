"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Palette,
  Image as ImageIcon,
  Monitor,
  Volume2,
  Wifi,
  Bluetooth,
  Bell,
  HardDrive,
  Info,
  Check,
  Sun,
  Moon,
  Sunset,
  Plane,
  Lock,
  Sparkles,
  Search,
  Cpu,
} from "lucide-react";
import {
  useSettingsStore,
  useFSStore,
  useBrowserStore,
  useToastStore,
  WALLPAPERS,
  ACCENTS,
  PRESET_BOOKMARKS,
  DEFAULT_FS,
} from "@/lib/stores";
import { sounds } from "@/lib/sound";
import { cn } from "@/lib/utils";
import { CoolkidLogo } from "@/components/os/boot-screen";

type Section =
  | "appearance"
  | "wallpaper"
  | "display"
  | "sound"
  | "network"
  | "notifications"
  | "storage"
  | "about";

const NAV: { id: Section; label: string; icon: React.ReactNode }[] = [
  { id: "appearance", label: "Appearance", icon: <Palette size={16} /> },
  { id: "wallpaper", label: "Wallpaper", icon: <ImageIcon size={16} /> },
  { id: "display", label: "Display", icon: <Monitor size={16} /> },
  { id: "sound", label: "Sound", icon: <Volume2 size={16} /> },
  { id: "network", label: "Network", icon: <Wifi size={16} /> },
  { id: "notifications", label: "Notifications", icon: <Bell size={16} /> },
  { id: "storage", label: "Storage", icon: <HardDrive size={16} /> },
  { id: "about", label: "About", icon: <Info size={16} /> },
];

/* ---------- small building blocks (macOS style) ---------- */

function Pane({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-3">
      <h2 className="px-1 text-base font-semibold text-zinc-800 dark:text-zinc-100">{title}</h2>
      {children}
    </div>
  );
}

function Group({ children }: { children: React.ReactNode }) {
  return (
    <div className="divide-y divide-black/5 overflow-hidden rounded-xl border border-black/5 bg-white dark:divide-white/5 dark:border-white/5 dark:bg-white/5">
      {children}
    </div>
  );
}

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
    <div className="flex items-center gap-4 px-4 py-3">
      {icon && <span className="text-zinc-400 dark:text-zinc-500">{icon}</span>}
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-medium text-zinc-800 dark:text-zinc-100">{title}</p>
        {desc && <p className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">{desc}</p>}
      </div>
      {children}
    </div>
  );
}

function Toggle({ on, onClick, label }: { on: boolean; onClick: () => void; label: string }) {
  return (
    <button
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => {
        sounds.click();
        onClick();
      }}
      className={cn(
        "relative h-6 w-11 shrink-0 rounded-full transition",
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

function Slider({
  value,
  min,
  max,
  onChange,
  label,
}: {
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
  label: string;
}) {
  return (
    <input
      type="range"
      min={min}
      max={max}
      step={0.05}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="ck-range w-44"
      aria-label={label}
    />
  );
}

/* ---------- fake network / device lists (Android flavor) ---------- */

const WIFI_NETWORKS = [
  { ssid: "Coolkid-Home 5G", strength: 3, secure: true, connected: true },
  { ssid: "CoffeeShop Guest", strength: 2, secure: false },
  { ssid: "Neighbors WiFi", strength: 1, secure: true },
];

const BT_DEVICES = [
  { name: "Cool Buds", connected: true },
  { name: "Pixel Watch", connected: false },
];

function SignalBars({ n }: { n: number }) {
  return (
    <span className="flex items-end gap-[2px]" aria-hidden>
      {[1, 2, 3].map((i) => (
        <span
          key={i}
          className={cn(
            "w-[3px] rounded-sm",
            i <= n ? "bg-[var(--accent)]" : "bg-zinc-300 dark:bg-white/20"
          )}
          style={{ height: `${4 + i * 3}px` }}
        />
      ))}
    </span>
  );
}

/* ---------- main app ---------- */

export function SettingsApp() {
  const s = useSettingsStore();
  const toast = useToastStore((st) => st.toast);
  const fs = useFSStore();
  const [section, setSection] = useState<Section>("appearance");
  const [query, setQuery] = useState("");

  useEffect(() => {
    sounds.click();
  }, [section]);

  const nav = useMemo(
    () =>
      NAV.filter(
        (n) =>
          !query ||
          n.label.toLowerCase().includes(query.toLowerCase())
      ),
    [query]
  );

  /* storage math */
  const files = useMemo(() => {
    const all = Object.values(fs.tree).flat();
    const bytes = all.reduce(
      (a, f) => a + (f.content ? f.content.length : 0) + 64,
      0
    );
    return { count: all.length, kb: Math.max(1, Math.round(bytes / 1024)) };
  }, [fs.tree]);

  const totalGB = 512;
  const usedGB = 41 + files.kb / 1024 / 1024; // system + user
  const usedPct = Math.min(100, (usedGB / totalGB) * 100);
  const sysPct = (41 / totalGB) * 100;
  const userPct = Math.max(2, usedPct - sysPct);

  const toggleAirplane = () => {
    if (s.airplaneMode) {
      s.setSettings({ airplaneMode: false, wifi: true });
    } else {
      s.setSettings({ airplaneMode: true, wifi: false, bluetooth: false });
    }
  };

  return (
    <div className="flex h-full min-h-0 bg-zinc-100 text-zinc-900 dark:bg-[#141418] dark:text-zinc-100">
      {/* sidebar */}
      <nav className="flex w-48 shrink-0 flex-col border-r border-black/5 p-3 dark:border-white/5">
        <div className="mb-3 flex items-center gap-2 rounded-lg border border-black/10 bg-black/5 px-2.5 py-1.5 dark:border-white/10 dark:bg-white/5">
          <Search size={13} className="text-zinc-500" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search"
            className="w-full bg-transparent text-[12px] outline-none placeholder:text-zinc-400"
            aria-label="Search settings"
          />
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">
          {nav.map((n) => (
            <button
              key={n.id}
              onClick={() => setSection(n.id)}
              className={cn(
                "mb-0.5 flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] font-medium transition",
                section === n.id
                  ? "bg-[var(--accent)]/15 text-[var(--accent)]"
                  : "text-zinc-600 hover:bg-black/5 dark:text-zinc-300 dark:hover:bg-white/5"
              )}
            >
              {n.icon}
              {n.label}
            </button>
          ))}
          {nav.length === 0 && (
            <p className="px-2 py-4 text-center text-[12px] text-zinc-400">No matches</p>
          )}
        </div>
        <div className="mt-2 border-t border-black/5 pt-2 dark:border-white/5">
          <div className="flex items-center gap-2 px-2">
            <span className="grid size-7 place-items-center rounded-full bg-gradient-to-br from-fuchsia-400 via-violet-400 to-emerald-400 text-[11px] font-bold text-zinc-900">
              C
            </span>
            <span className="text-[12px] font-medium text-zinc-600 dark:text-zinc-300">
              coolkid
            </span>
          </div>
        </div>
      </nav>

      {/* content */}
      <div className="min-h-0 flex-1 overflow-y-auto p-5">
        {section === "appearance" && (
          <Pane title="Appearance">
            <Group>
              <Row title="Theme" desc="Light or dark, your call">
                <div className="flex gap-2">
                  {(["light", "dark"] as const).map((t) => (
                    <button
                      key={t}
                      onClick={() => {
                        sounds.click();
                        s.setSettings({ theme: t });
                      }}
                      className={cn(
                        "flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[12px] font-medium capitalize transition",
                        s.theme === t
                          ? "border-[var(--accent)] bg-[var(--accent)]/10 text-[var(--accent)]"
                          : "border-black/10 text-zinc-500 hover:bg-black/5 dark:border-white/10 dark:hover:bg-white/5"
                      )}
                    >
                      {t === "light" ? <Sun size={13} /> : <Moon size={13} />}
                      {t}
                    </button>
                  ))}
                </div>
              </Row>
              <Row title="Accent color" desc="Buttons, highlights, focus rings">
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
                        "grid size-7 place-items-center rounded-full transition hover:scale-110",
                        s.accent === name &&
                          "ring-2 ring-zinc-400 ring-offset-2 ring-offset-white dark:ring-offset-[#141418]"
                      )}
                      style={{ background: hex }}
                    >
                      {s.accent === name && <Check size={12} className="text-zinc-900" />}
                    </button>
                  ))}
                </div>
              </Row>
            </Group>
          </Pane>
        )}

        {section === "wallpaper" && (
          <Pane title="Wallpaper">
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
                    "group overflow-hidden rounded-xl border-2 text-left transition",
                    s.wallpaper === w.id
                      ? "border-[var(--accent)]"
                      : "border-transparent hover:border-white/30"
                  )}
                  aria-label={`Wallpaper ${w.name}`}
                >
                  <div
                    className="h-24 w-full transition group-hover:scale-105"
                    style={{ background: w.css }}
                  />
                  <p className="px-2 py-1.5 text-[11px] font-medium text-zinc-600 dark:text-zinc-300">
                    {w.name}
                  </p>
                </button>
              ))}
            </div>
          </Pane>
        )}

        {section === "display" && (
          <Pane title="Display">
            <Group>
              <Row icon={<Sun size={18} />} title="Brightness" desc={`${Math.round(s.brightness * 100)}%`}>
                <Slider
                  value={s.brightness}
                  min={0.4}
                  max={1}
                  onChange={(v) => s.setSettings({ brightness: v })}
                  label="Brightness"
                />
              </Row>
              <Row
                icon={<Sunset size={18} />}
                title="Night Shift"
                desc="Warmer screen tones for evening vibes"
              >
                <Toggle
                  on={s.nightShift}
                  label="Night Shift"
                  onClick={() => s.setSettings({ nightShift: !s.nightShift })}
                />
              </Row>
              <Row title="Resolution" desc="Liquid Cool display · 2560 x 1600">
                <span className="text-[11px] text-zinc-400">Default</span>
              </Row>
            </Group>
          </Pane>
        )}

        {section === "sound" && (
          <Pane title="Sound">
            <Group>
              <Row icon={<Volume2 size={18} />} title="Volume" desc={`${Math.round(s.volume * 100)}%`}>
                <Slider
                  value={s.volume}
                  min={0}
                  max={1}
                  onChange={(v) => s.setSettings({ volume: v })}
                  label="Volume"
                />
              </Row>
              <Row title="UI Sounds" desc="Beeps for clicks, opens and toasts">
                <Toggle on={s.sounds} label="UI Sounds" onClick={() => s.setSettings({ sounds: !s.sounds })} />
              </Row>
              <Row title="Test chime" desc="Hear what UI sounds are like">
                <button
                  onClick={() => {
                    sounds.toast();
                    toast("Chime played");
                  }}
                  className="rounded-full border border-black/10 px-3 py-1 text-[12px] font-medium text-zinc-600 transition hover:bg-black/5 dark:border-white/10 dark:text-zinc-300 dark:hover:bg-white/5"
                >
                  Play
                </button>
              </Row>
            </Group>
          </Pane>
        )}

        {section === "network" && (
          <Pane title="Network">
            <Group>
              <Row icon={<Plane size={18} />} title="Airplane Mode" desc="Turns off Wi-Fi and Bluetooth">
                <Toggle on={s.airplaneMode} label="Airplane Mode" onClick={toggleAirplane} />
              </Row>
              <Row icon={<Wifi size={18} />} title="Wi-Fi" desc={s.wifi ? "Coolkid-Home 5G · Connected" : "Off"}>
                <Toggle on={s.wifi} label="Wi-Fi" onClick={() => s.setSettings({ wifi: !s.wifi })} />
              </Row>
            </Group>
            {s.wifi && (
              <Group>
                {WIFI_NETWORKS.map((n) => (
                  <Row
                    key={n.ssid}
                    title={n.ssid}
                    desc={n.connected ? "Connected" : undefined}
                    icon={n.secure ? <Lock size={13} /> : undefined}
                  >
                    <div className="flex items-center gap-2">
                      <SignalBars n={n.strength} />
                      {n.connected && <Check size={14} className="text-[var(--accent)]" />}
                    </div>
                  </Row>
                ))}
              </Group>
            )}
            <Group>
              <Row icon={<Bluetooth size={18} />} title="Bluetooth" desc={s.bluetooth ? "On" : "Off"}>
                <Toggle on={s.bluetooth} label="Bluetooth" onClick={() => s.setSettings({ bluetooth: !s.bluetooth })} />
              </Row>
            </Group>
            {s.bluetooth && (
              <Group>
                {BT_DEVICES.map((d) => (
                  <Row
                    key={d.name}
                    title={d.name}
                    desc={d.connected ? "Connected" : "Not connected"}
                  />
                ))}
              </Group>
            )}
          </Pane>
        )}

        {section === "notifications" && (
          <Pane title="Notifications">
            <Group>
              <Row icon={<Bell size={18} />} title="Do Not Disturb" desc="Silence toasts and sound effects">
                <Toggle on={s.dnd} label="Do Not Disturb" onClick={() => s.setSettings({ dnd: !s.dnd })} />
              </Row>
            </Group>
            <p className="px-1 text-[11px] text-zinc-400">
              While Do Not Disturb is on, UI sounds are muted system-wide.
            </p>
          </Pane>
        )}

        {section === "storage" && (
          <Pane title="Storage">
            <div className="rounded-xl border border-black/5 bg-white p-4 dark:border-white/5 dark:bg-white/5">
              <div className="mb-2 flex items-baseline justify-between">
                <p className="text-[13px] font-medium text-zinc-800 dark:text-zinc-100">
                  {Math.round(usedGB)} GB of {totalGB} GB used
                </p>
                <p className="text-[11px] text-zinc-500">{files.count} files</p>
              </div>
              <div className="flex h-2.5 overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
                <div className="bg-[var(--accent)]" style={{ width: `${sysPct}%` }} />
                <div className="bg-fuchsia-400" style={{ width: `${userPct}%` }} />
              </div>
              <div className="mt-3 flex flex-wrap gap-4 text-[11px] text-zinc-500">
                <span className="flex items-center gap-1.5">
                  <span className="size-2 rounded-full bg-[var(--accent)]" /> System
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="size-2 rounded-full bg-fuchsia-400" /> Your files
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="size-2 rounded-full bg-black/10 dark:bg-white/10" /> Free
                </span>
              </div>
            </div>
            <Group>
              <Row icon={<HardDrive size={18} />} title="Factory Reset" desc="Wipe files, bookmarks and settings">
                <button
                  onClick={() => {
                    if (confirm("Reset all files, bookmarks and settings to factory defaults?")) {
                      useFSStore.setState({ tree: DEFAULT_FS });
                      useBrowserStore.setState({ bookmarks: PRESET_BOOKMARKS, history: [] });
                      toast("Factory reset complete", "Everything is fresh again");
                    }
                  }}
                  className="rounded-full border border-red-300 px-3.5 py-1.5 text-[12px] font-medium text-red-500 transition hover:bg-red-50 dark:border-red-500/30 dark:hover:bg-red-500/10"
                >
                  Reset
                </button>
              </Row>
            </Group>
          </Pane>
        )}

        {section === "about" && (
          <Pane title="About">
            <div className="flex items-center gap-4 rounded-xl border border-black/5 bg-white p-4 dark:border-white/5 dark:bg-white/5">
              <CoolkidLogo size={64} />
              <div>
                <p className="text-lg font-bold">Coolkid OS</p>
                <p className="text-[12px] text-zinc-500 dark:text-zinc-400">Version 1.0 “Fusion”</p>
              </div>
            </div>
            <Group>
              <Row icon={<Cpu size={18} />} title="Chip" desc="Coolkid C1 · 3 nm · 8 cores" />
              <Row title="Memory" desc="16 GB unified" />
              <Row title="Storage" desc={`${totalGB} GB SSD`} />
              <Row title="Display" desc="Liquid Cool 14 in · 2560 x 1600" />
              <Row title="Kernel" desc="cool-core 1.0" />
            </Group>
            <p className="px-1 text-[11px] leading-relaxed text-zinc-400">
              The best of three worlds: macOS elegance, Windows productivity, Android openness —
              with a browser that actually browses the real web.
            </p>
          </Pane>
        )}
      </div>
    </div>
  );
}
