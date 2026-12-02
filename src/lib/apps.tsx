"use client";

import React from "react";
import {
  Chrome,
  FolderOpen,
  NotebookPen,
  Calculator as CalcIcon,
  SquareTerminal,
  Gamepad2,
  Settings as SettingsIcon,
  type LucideIcon,
} from "lucide-react";
import type { AppId } from "@/lib/stores";

import { BrowserApp } from "@/components/apps/browser";
import { FilesApp } from "@/components/apps/files";
import { NotepadApp } from "@/components/apps/notepad";
import { CalculatorApp } from "@/components/apps/calculator";
import { TerminalApp } from "@/components/apps/terminal";
import { SnakeApp } from "@/components/apps/snake";
import { SettingsApp } from "@/components/apps/settings";

export interface AppDef {
  id: AppId;
  name: string;
  tagline: string;
  icon: LucideIcon;
  color: string; // gradient classes for the icon tile
  component: React.ComponentType;
  w: number;
  h: number;
}

export const APPS: AppDef[] = [
  {
    id: "browser",
    name: "Coolkid Browser",
    tagline: "Browse the real web",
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
