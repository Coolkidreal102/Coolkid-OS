"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  X,
  Minus,
  ExternalLink,
  Loader2,
  ShieldAlert,
  RotateCw,
  PackageOpen,
} from "lucide-react";
import { useWindowStore } from "@/lib/stores";
import { useWebAppStore, pkgIcon, type WebAppPackage } from "@/lib/webapps";
import { takePendingWebApp, setPendingWebApp } from "@/lib/handoff";
import { sounds } from "@/lib/sound";
import { YouTubeApp } from "./youtube";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* ProxySite — loads a real site through the OS server proxy so that   */
/* sites which refuse to be framed can still run inside the OS.        */
/* ------------------------------------------------------------------ */

interface ProxyMessageData {
  __coolkidNav?: string;
}

export function ProxySite({
  url,
  name,
  accent = "from-violet-500 to-fuchsia-600",
}: {
  url: string;
  name: string;
  accent?: string;
}) {
  const [current, setCurrent] = useState(url);
  const [state, setState] = useState<"loading" | "ok" | "error">("loading");
  const [html, setHtml] = useState("");
  const [error, setError] = useState("");
  const frameRef = useRef<HTMLDivElement>(null);

  const load = useCallback((target: string) => {
    setState("loading");
    setError("");
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 20000);
    fetch(`/api/browser/proxy?raw=1&url=${encodeURIComponent(target)}`, {
      signal: ctrl.signal,
    })
      .then((r) => r.json())
      .then((d: { ok: boolean; html?: string; error?: string }) => {
        if (!d.ok || !d.html) throw new Error(d.error || "The site refused the in-app connection");
        setHtml(d.html);
        setState("ok");
      })
      .catch((e) => {
        setError(e instanceof Error ? e.message : "Could not reach the site");
        setState("error");
      })
      .finally(() => clearTimeout(timer));
  }, []);

  useEffect(() => {
    setCurrent(url);
    load(url);
  }, [url, load]);

  /* link clicks inside the proxied page navigate within the kiosk */
  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      const data = e.data as ProxyMessageData | null;
      if (!data || typeof data.__coolkidNav !== "string") return;
      try {
        const abs = new URL(data.__coolkidNav, current).toString();
        if (abs !== current) {
          setCurrent(abs);
          load(abs);
        }
      } catch {
        /* ignore malformed */
      }
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, [current, load]);

  return (
    <div className="relative h-full min-h-0 w-full bg-white">
      {state === "ok" && (
        <iframe
          key={current}
          title={`${name} (in-app)`}
          srcDoc={html}
          sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
          allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
          className="h-full w-full border-0 bg-white"
          referrerPolicy="no-referrer"
        />
      )}

      {state === "loading" && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#0b0710] text-zinc-300">
          <Loader2 size={26} className="animate-spin text-fuchsia-400" />
          <p className="text-[13px]">Loading the real {name} through Coolkid OS…</p>
          <p className="text-[11px] text-zinc-500">The OS proxy bypasses the embed block</p>
        </div>
      )}

      {state === "error" && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-gradient-to-b from-[#1a0a10] to-[#0b0710] px-6 text-center text-white">
          <ShieldAlert size={34} className="text-amber-400" />
          <div>
            <p className="text-[15px] font-semibold">{name} would not load in-app</p>
            <p className="mx-auto mt-1.5 max-w-sm text-[12px] leading-relaxed text-zinc-400">
              {error}. Heavy apps with DRM video or logins sometimes refuse to run anywhere
              except their own site — launch the real app below for the full experience.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={() => load(current)}
              className="flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-[12px] font-medium transition hover:bg-white/10"
            >
              <RotateCw size={13} /> Retry in-app
            </button>
            <a
              href={current}
              target="_blank"
              rel="noreferrer"
              onClick={() => sounds.open()}
              className={cn(
                "flex items-center gap-1.5 rounded-full bg-gradient-to-r px-5 py-2 text-[13px] font-semibold shadow-lg transition hover:brightness-110",
                accent
              )}
            >
              <ExternalLink size={14} /> Launch the real {name}
            </a>
          </div>
        </div>
      )}

      {/* floating escape hatch — real site in a real tab */}
      {state === "ok" && (
        <a
          href={current}
          target="_blank"
          rel="noreferrer"
          onClick={() => sounds.open()}
          className="absolute bottom-3 right-3 z-30 flex items-center gap-1.5 rounded-full bg-black/70 px-3 py-1.5 text-[11px] font-medium text-white opacity-40 shadow-lg backdrop-blur transition hover:opacity-100"
          title="Open the real site in a browser tab"
        >
          <ExternalLink size={11} /> Real site
        </a>
      )}

      <div ref={frameRef} className="hidden" aria-hidden />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* WebAppWindow — the kiosk window installed packages open into.       */
/* Fullscreen, no tabs, no address bar: looks like a real app.         */
/* ------------------------------------------------------------------ */

export function WebAppWindow({ winId }: { winId?: string }) {
  const closeWindow = useWindowStore((s) => s.closeWindow);
  const minimizeWindow = useWindowStore((s) => s.minimizeWindow);
  const installed = useWebAppStore((s) => s.installed);
  const [pkg, setPkg] = useState<WebAppPackage | null>(null);

  /* consume the pending package handed off by the desktop icon */
  useEffect(() => {
    const id = takePendingWebApp();
    if (!id) return;
    const p = useWebAppStore.getState().installed.find((x) => x.id === id) ?? null;
    setPkg(p);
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
          {installed.map((p) => {
            const Icon = pkgIcon(p);
            return (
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
                  <Icon size={28} />
                </span>
                <span className="text-[13px] font-semibold">{p.name}</span>
              </button>
            );
          })}
          {installed.length === 0 && (
            <p className="col-span-full py-10 text-center text-[13px] text-zinc-500">
              No apps installed yet — open the Coolkid Store.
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
    /* login-heavy services: straight to the real site in a full tab */
    return (
      <div className="flex h-full min-h-0 flex-col items-center justify-center gap-5 bg-gradient-to-b from-[#151022] to-[#0b0710] p-6 text-center text-white">
        <span
          className={cn(
            "grid size-20 place-items-center rounded-[26px] bg-gradient-to-br shadow-2xl",
            pkg.color
          )}
        >
          {(() => {
            const Icon = pkgIcon(pkg);
            return <Icon size={34} className="text-white" />;
          })()}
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

  /* kiosk: the real site, fullscreen, in-app, via the OS proxy */
  return <ProxySite url={pkg.url} name={pkg.name} accent={pkg.color} />;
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
