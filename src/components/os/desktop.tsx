"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useWindowStore, useSettingsStore, useFSStore, useBrowserStore, WALLPAPERS, ACCENTS, type AppId } from "@/lib/stores";
import { APP_MAP } from "@/lib/apps";
import { useWebAppStore } from "@/lib/webapps";
import { sounds, configureSound } from "@/lib/sound";
import { BootScreen } from "./boot-screen";
import { LockScreen } from "./lock-screen";
import { MenuBar } from "./menu-bar";
import { Taskbar } from "./taskbar";
import { QuickSettings } from "./quick-settings";
import { DesktopIcons } from "./desktop-icons";
import { DesktopContextMenu } from "./context-menu";
import { OSWindow, MENUBAR_H, TASKBAR_H } from "./window";
import { OsToasts } from "./toasts";
import { useToastStore } from "@/lib/stores";
import { cn } from "@/lib/utils";

type Phase = "boot" | "lock" | "desktop" | "shutdown" | "restarting";

export function Desktop() {
  const [phase, setPhase] = useState<Phase>("boot");
  const [quickOpen, setQuickOpen] = useState(false);
  const [ctxMenu, setCtxMenu] = useState<{ x: number; y: number } | null>(null);
  const windows = useWindowStore((s) => s.windows);
  const openApp = useWindowStore((s) => s.openApp);
  const closeAll = useWindowStore((s) => s.closeAll);
  const toast = useToastStore((s) => s.toast);

  const settings = useSettingsStore();
  const rehydrated = useRef(false);

  /* rehydrate persisted stores once */
  useEffect(() => {
    if (rehydrated.current) return;
    rehydrated.current = true;
    void useSettingsStore.persist.rehydrate();
    void useFSStore.persist.rehydrate();
    void useBrowserStore.persist.rehydrate();
    void useWebAppStore.persist.rehydrate();
  }, []);

  /* apply theme class to <html> */
  useEffect(() => {
    document.documentElement.classList.toggle("dark", settings.theme === "dark");
  }, [settings.theme]);

  useEffect(() => {
    document.documentElement.style.setProperty("--accent", ACCENTS[settings.accent] ?? ACCENTS.violet);
  }, [settings.accent]);

  /* brightness dimmer */
  useEffect(() => {
    document.documentElement.style.setProperty("--ck-brightness", String(settings.brightness));
  }, [settings.brightness]);

  /* sound config */
  useEffect(() => {
    configureSound(settings.volume, settings.sounds && !settings.dnd);
  }, [settings.volume, settings.sounds, settings.dnd]);

  const restart = useCallback(() => {
    setPhase("restarting");
    setTimeout(() => setPhase("boot"), 1400);
  }, []);

  const shutdown = useCallback(() => {
    closeAll();
    sounds.close();
    setPhase("shutdown");
  }, [closeAll]);

  const openSettings = useCallback(() => {
    sounds.open();
    openApp("settings", { title: "Settings" });
  }, [openApp]);

  const about = useCallback(() => {
    toast("Coolkid OS 1.0", "The best of macOS, Windows and Android — for cool kids.");
  }, [toast]);

  const renderApp = useCallback((appId: AppId, winId: string) => {
    const app = APP_MAP[appId];
    if (!app) return null;
    const C = app.component as React.ComponentType<{ winId?: string }>;
    return <C winId={winId} />;
  }, []);

  const wallpaper = WALLPAPERS.find((w) => w.id === settings.wallpaper) ?? WALLPAPERS[0];

  return (
    <div className="fixed inset-0 select-none overflow-hidden">
      {/* wallpaper */}
      <div
        className="absolute inset-0 transition-all duration-700"
        style={{ background: wallpaper.css }}
        aria-hidden
      />
      {/* brightness overlay */}
      <div
        className="pointer-events-none absolute inset-0 z-[110] bg-black transition-opacity"
        style={{ opacity: 1 - settings.brightness }}
        aria-hidden
      />
      {/* night shift warm tint */}
      <div
        className="pointer-events-none absolute inset-0 z-[110] transition-opacity duration-500"
        style={{
          background: "linear-gradient(rgba(255,177,79,0.12), rgba(255,140,60,0.16))",
          opacity: settings.nightShift ? 1 : 0,
        }}
        aria-hidden
      />

      {phase === "boot" && <BootScreen onDone={() => setPhase("lock")} />}
      {phase === "lock" && <LockScreen onUnlock={() => setPhase("desktop")} />}
      {phase === "restarting" && (
        <div className="absolute inset-0 z-[100] flex flex-col items-center justify-center gap-6 bg-black text-zinc-400">
          <p className="text-sm tracking-wide">Restarting Coolkid OS...</p>
          <p className="text-xs text-zinc-600">please wait</p>
        </div>
      )}
      {phase === "shutdown" && (
        <div className="absolute inset-0 z-[100] flex flex-col items-center justify-center gap-8 bg-black">
          <p className="text-lg font-medium text-zinc-500">Good night, cool kid 😴</p>
          <p className="text-xs text-zinc-600">Coolkid OS has shut down.</p>
          <button
            onClick={() => setPhase("boot")}
            className="rounded-full border border-zinc-700 px-6 py-2 text-sm text-zinc-400 transition hover:border-zinc-500 hover:text-zinc-200"
          >
            Power on
          </button>
        </div>
      )}

      {phase === "desktop" && (
        <div className={cn("absolute inset-0", settings.dnd && "[&_button:active]:!transform-none")}>
          {/* desktop surface (right-click area) */}
          <div
            className="absolute inset-0"
            style={{ paddingTop: MENUBAR_H, paddingBottom: TASKBAR_H }}
            onContextMenu={(e) => {
              e.preventDefault();
              setCtxMenu({ x: e.clientX, y: e.clientY });
            }}
            onPointerDown={() => setCtxMenu(null)}
          />

          <MenuBar
            onRestart={restart}
            onShutdown={shutdown}
            onOpenSettings={openSettings}
            onOpenQuickSettings={() => setQuickOpen((v) => !v)}
          />

          <DesktopIcons />

          {/* windows */}
          {windows.map((win) => (
            <OSWindow key={win.id} win={win} renderApp={renderApp} />
          ))}

          <Taskbar onRestart={restart} onShutdown={shutdown} />

          <QuickSettings
            open={quickOpen}
            onClose={() => setQuickOpen(false)}
            onOpenSettings={openSettings}
            onShutdown={shutdown}
          />

          <DesktopContextMenu
            state={ctxMenu}
            onClose={() => setCtxMenu(null)}
            onOpenSettings={openSettings}
            onAbout={about}
          />

          <OsToasts />
        </div>
      )}
    </div>
  );
}

