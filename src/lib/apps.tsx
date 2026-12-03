"use client";

import React from "react";
import {
  Chrome,
  FolderOpen,
  NotebookPen,
  Calculator as CalcIcon,
  SquareTerminal,
  Gamepad2,
  Disc3,
  Settings as SettingsIcon,
  Youtube,
  MapPin,
  CloudSun,
  BookOpen,
  Tv,
  Camera,
  Store,
  Package,
  type LucideIcon,
} from "lucide-react";
import type { AppId } from "@/lib/stores";

import { BrowserApp } from "@/components/apps/browser";
import { FilesApp } from "@/components/apps/files";
import { NotepadApp } from "@/components/apps/notepad";
import { CalculatorApp } from "@/components/apps/calculator";
import { TerminalApp } from "@/components/apps/terminal";
import { SnakeApp } from "@/components/apps/snake";
import { MusicPlayerApp } from "@/components/apps/music-player";
import { SettingsApp } from "@/components/apps/settings";
import { YouTubeApp } from "@/components/apps/youtube";
import { MapsApp } from "@/components/apps/maps";
import { WeatherApp } from "@/components/apps/weather";
import { WikipediaApp } from "@/components/apps/wiki";
import { HotstarApp } from "@/components/apps/hotstar";
import { CameraApp } from "@/components/apps/camera";
import { StoreApp } from "@/components/apps/store";
import { WebAppWindow } from "@/components/apps/webapp";

export interface AppDef {
  id: AppId;
  name: string;
  tagline: string;
  icon: LucideIcon;
  color: string; // gradient classes for the icon tile
  component: React.ComponentType<{ winId?: string }>;
  w: number;
  h: number;
  /** kiosk app: opens maximized with no title bar — feels like a native app */
  kiosk?: boolean;
}

/** window options matching the app's launch style */
export function appOpenOpts(app?: AppDef): {
  title?: string;
  chromeless?: boolean;
  maximized?: boolean;
} {
  if (!app) return {};
  return app.kiosk
    ? { title: app.name, chromeless: true, maximized: true }
    : { title: app.name };
}

export const APPS: AppDef[] = [
  {
    id: "browser",
    name: "Coolkid Browser",
    tagline: "Powered by the Google Engine",
    icon: Chrome,
    color: "from-emerald-400 to-teal-600",
    component: BrowserApp,
    w: 1080,
    h: 680,
  },
  {
    id: "files",
    name: "Files",
    tagline: "Your stuff, organized",
    icon: FolderOpen,
    color: "from-amber-300 to-orange-500",
    component: FilesApp,
    w: 860,
    h: 540,
  },
  {
    id: "notepad",
    name: "Notepad",
    tagline: "Write it down",
    icon: NotebookPen,
    color: "from-lime-300 to-emerald-500",
    component: NotepadApp,
    w: 640,
    h: 480,
  },
  {
    id: "calculator",
    name: "Calculator",
    tagline: "Crunch numbers fast",
    icon: CalcIcon,
    color: "from-zinc-400 to-zinc-600",
    component: CalculatorApp,
    w: 340,
    h: 520,
  },
  {
    id: "terminal",
    name: "Terminal",
    tagline: "For power cool kids",
    icon: SquareTerminal,
    color: "from-zinc-600 to-zinc-900",
    component: TerminalApp,
    w: 760,
    h: 460,
  },
  {
    id: "snake",
    name: "Cool Snake",
    tagline: "The classic, remastered",
    icon: Gamepad2,
    color: "from-rose-400 to-red-600",
    component: SnakeApp,
    w: 520,
    h: 600,
  },
  {
    id: "music",
    name: "Cool Music",
    tagline: "Chiptunes on loop",
    icon: Disc3,
    color: "from-violet-400 to-fuchsia-600",
    component: MusicPlayerApp,
    w: 720,
    h: 560,
  },
  {
    id: "youtube",
    name: "YouTube",
    tagline: "Real videos, real playback",
    icon: Youtube,
    color: "from-red-500 to-rose-600",
    component: YouTubeApp,
    w: 1000,
    h: 660,
    kiosk: true,
  },
  {
    id: "maps",
    name: "Maps",
    tagline: "The whole planet, live",
    icon: MapPin,
    color: "from-green-400 to-emerald-600",
    component: MapsApp,
    w: 980,
    h: 620,
  },
  {
    id: "weather",
    name: "Weather",
    tagline: "Live sky, any city",
    icon: CloudSun,
    color: "from-orange-300 to-amber-500",
    component: WeatherApp,
    w: 780,
    h: 620,
  },
  {
    id: "wiki",
    name: "Wikipedia",
    tagline: "All human knowledge",
    icon: BookOpen,
    color: "from-zinc-300 to-zinc-500",
    component: WikipediaApp,
    w: 880,
    h: 640,
  },
  {
    id: "hotstar",
    name: "JioHotstar",
    tagline: "The real app, on the Google Engine",
    icon: Tv,
    color: "from-rose-500 to-red-700",
    component: HotstarApp,
    w: 1120,
    h: 700,
    kiosk: true,
  },
  {
    id: "camera",
    name: "Camera",
    tagline: "Snap photos for real",
    icon: Camera,
    color: "from-slate-400 to-slate-600",
    component: CameraApp,
    w: 820,
    h: 600,
  },
  {
    id: "store",
    name: "Coolkid Store",
    tagline: "Install real apps",
    icon: Store,
    color: "from-fuchsia-400 to-violet-600",
    component: StoreApp,
    w: 1020,
    h: 680,
  },
  {
    id: "webapp",
    name: "App",
    tagline: "Installed app",
    icon: Package,
    color: "from-violet-400 to-fuchsia-600",
    component: WebAppWindow,
    w: 1120,
    h: 700,
  },
  {
    id: "settings",
    name: "Settings",
    tagline: "Make it yours",
    icon: SettingsIcon,
    color: "from-fuchsia-400 to-purple-600",
    component: SettingsApp,
    w: 900,
    h: 620,
  },
];

export const APP_MAP: Record<AppId, AppDef> = APPS.reduce(
  (acc, app) => ({ ...acc, [app.id]: app }),
  {} as Record<AppId, AppDef>
);

export function appIcon(appId: AppId) {
  return APP_MAP[appId] ?? APPS[0];
}
