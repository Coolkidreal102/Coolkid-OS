"use client";

import { useEffect, useRef, useState } from "react";
import { X, Minus, ExternalLink, PackageOpen } from "lucide-react";
import { useWindowStore } from "@/lib/stores";
import { useWebAppStore, pkgIcon, type WebAppPackage } from "@/lib/webapps";
import { takePendingWebApp, setPendingWebApp } from "@/lib/handoff";
import { sounds } from "@/lib/sound";
import { YouTubeApp } from "./youtube";
import { EngineFrame } from "./engine";
import { PkgGlyph } from "./pkg-glyph";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* WebAppWindow — the kiosk window installed packages open into.       */
/* Fullscreen, no tabs, no address bar: looks like a real app.         */
/* ------------------------------------------------------------------ */

export function WebAppWindow({ winId }: { winId?: string }) {
  const closeWindow = useWindowStore((s) => s.closeWindow);
  const installed = useWebAppStore((s) => s.installed);
  const [pkg, setPkg] = useState<WebAppPackage | null>(null);
  const pendingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  /* consume the pending package handed off by the desktop icon or store */
  useEffect(() => {
    const consume = () => {
      const id = takePendingWebApp();
      if (!id) return;
      const p = useWebAppStore.getState().installed.find((x) => x.id === id) ?? null;
      const t = setTimeout(() => setPkg(p), 0);
      pendingTimer.current = t;
    };
    consume();
    window.addEventListener("coolkid-webapp-pending", consume);
    return () => {
      window.removeEventListener("coolkid-webapp-pending", consume);
      if (pendingTimer.current) clearTimeout(pendingTimer.current);
    };
  }, []);

  /* Escape exits the kiosk, like a real fullscreen app */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && winId) {
        sounds.close();
        closeWindow(winId);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [winId, closeWindow]);

  if (!pkg) {
    /* opened without a pending package: show an app launcher */
    return (
      <div className="flex h-full min-h-0 flex-col bg-gradient-to-b from-[#151022] to-[#0b0710] text-white">
        <div className="flex shrink-0 items-center gap-2 border-b border-white/10 px-4 py-3">
          <PackageOpen size={15} className="text-fuchsia-400" />
          <span className="text-[14px] font-bold">Your apps</span>
        </div>
        <div className="grid min-h-0 flex-1 grid-cols-2 content-start gap-3 overflow-y-auto p-4 sm:grid-cols-3 lg:grid-cols-4">
          {installed.map((p) => (
            <button
              key={p.id}
              onClick={() => {
                sounds.open();
                setPendingWebApp(p.id);
                setPkg(p);
              }}
              className="group flex flex-col items-center gap-2.5 rounded-2xl border border-white/5 bg-white/[0.03] p-5 transition hover:border-white/20 hover:bg-white/10"
            >
              <span
                className={cn(
                  "grid size-14 place-items-center rounded-[18px] bg-gradient-to-br text-white shadow-lg transition-transform group-hover:scale-105",
                  p.color
                )}
              >
                <PkgGlyph pkg={p} size={28} />
              </span>
              <span className="text-[13px] font-semibold">{p.name}</span>
            </button>
          ))}
          {installed.length === 0 && (
            <p className="col-span-full py-10 text-center text-[13px] text-zinc-500">
              Open the Coolkid Store to add your first app.
            </p>
          )}
        </div>
      </div>
    );
  }

  if (pkg.mode === "player") {
    return <YouTubeApp />;
  }

  if (pkg.mode === "launch") {
    /* login-heavy services: straight to the real app in a full tab */
    return (
      <div className="flex h-full min-h-0 flex-col items-center justify-center gap-5 bg-gradient-to-b from-[#151022] to-[#0b0710] p-6 text-center text-white">
        <span
          className={cn(
            "grid size-20 place-items-center rounded-[26px] bg-gradient-to-br shadow-2xl",
            pkg.color
          )}
        >
          <PkgGlyph pkg={pkg} size={34} className="text-white" />
        </span>
        <div>
          <h2 className="text-xl font-bold">{pkg.name}</h2>
          <p className="mx-auto mt-2 max-w-sm text-[13px] leading-relaxed text-zinc-400">
            {pkg.name} needs your real login and full security, so the app opens the genuine
            service in its own tab — exactly like a native app would.
          </p>
        </div>
        <a
          href={pkg.url}
          target="_blank"
          rel="noreferrer"
          onClick={() => sounds.open()}
          className={cn(
            "flex items-center gap-2 rounded-full bg-gradient-to-r px-6 py-3 text-[14px] font-semibold shadow-lg transition hover:brightness-110 active:scale-95",
            pkg.color
          )}
        >
          <ExternalLink size={16} /> Open {pkg.name}
        </a>
        <button
          onClick={() => {
            sounds.click();
            setPendingWebApp(pkg.id);
            setPkg(null);
          }}
          className="text-[12px] text-zinc-500 underline-offset-2 hover:underline"
        >
          Back to your apps
        </button>
      </div>
    );
  }

  /* kiosk: the real service on the OS engine — app only, zero browser chrome */
  return (
    <EngineFrame
      url={pkg.url}
      name={pkg.name}
      accent={pkg.color}
      icon={pkgIcon(pkg)}
      winId={winId}
    />
  );
}

/* small helper reused by the chromeless window strip */
export function KioskControls({
  title,
  winId,
}: {
  title: string;
  winId: string;
}) {
  const closeWindow = useWindowStore((s) => s.closeWindow);
  const minimizeWindow = useWindowStore((s) => s.minimizeWindow);
  return (
    <>
      <button
        aria-label="Close app"
        className="grid size-3 place-items-center rounded-full bg-[#ff5f57] transition hover:brightness-110"
        onClick={() => {
          sounds.close();
          closeWindow(winId);
        }}
      >
        <X size={7} className="text-black/70" />
      </button>
      <button
        aria-label="Minimize app"
        className="grid size-3 place-items-center rounded-full bg-[#febc2e] transition hover:brightness-110"
        onClick={() => {
          sounds.click();
          minimizeWindow(winId);
        }}
      >
        <Minus size={7} className="text-black/70" />
      </button>
      <span className="ml-1 text-[11px] font-medium text-white/80">{title}</span>
    </>
  );
}
