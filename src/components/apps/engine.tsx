"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ExternalLink, Loader2, RotateCw, ShieldAlert, X } from "lucide-react";
import { useWindowStore } from "@/lib/stores";
import { sounds } from "@/lib/sound";
import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";

/**
 * EngineFrame — the Google Engine kiosk.
 *
 * The real site is rendered by the Coolkid Engine (/api/engine): the
 * frame is served from our own origin with the embed-blocking headers
 * stripped, so nothing can "refuse to connect". The kiosk itself shows
 * only the app identity and two controls — close and open — exactly
 * like a native app window. No tabs, no bookmarks, no address bar,
 * no website link anywhere.
 */

interface EngineMessage {
  __coolkidEngine?: "alive" | "nav" | "blocked";
  url?: string;
}

function engineUrl(u: string, reload = 0) {
  const q = reload ? `&r=${reload}` : "";
  return `/api/engine?url=${encodeURIComponent(u)}${q}`;
}

export function EngineFrame({
  url,
  name,
  accent = "from-rose-500 to-red-600",
  icon: Icon,
  winId,
}: {
  url: string;
  name: string;
  accent?: string;
  icon?: LucideIcon;
  winId?: string;
}) {
  const closeWindow = useWindowStore((s) => s.closeWindow);
  const [current, setCurrent] = useState(url);
  const [src, setSrc] = useState(() => engineUrl(url));
  const [booting, setBooting] = useState(true);
  const [failed, setFailed] = useState(false);
  const frameRef = useRef<HTMLIFrameElement>(null);

  const navigate = useCallback((next: string) => {
    setCurrent(next);
    setBooting(true);
    setSrc(engineUrl(next));
  }, []);

  const reload = useCallback(() => {
    sounds.click();
    setBooting(true);
    setSrc(engineUrl(current, Date.now()));
  }, [current]);

  /* engine messages: alive splash-off + in-engine navigation */
  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.source !== frameRef.current?.contentWindow) return;
      const d = e.data as EngineMessage | null;
      if (!d || typeof d !== "object" || !d.__coolkidEngine) return;
      if (d.__coolkidEngine === "alive") {
        setBooting(false);
        setFailed(false);
      } else if (d.__coolkidEngine === "nav" && typeof d.url === "string") {
        navigate(d.url);
      } else if (d.__coolkidEngine === "blocked") {
        setBooting(false);
        setFailed(true);
      }
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, [navigate]);

  /* never leave a splash hanging — and offer the real app if stuck */
  useEffect(() => {
    if (!booting) return;
    const t = setTimeout(() => setBooting(false), 12000);
    return () => clearTimeout(t);
  }, [booting]);

  /* Escape closes the kiosk, like a real fullscreen app */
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

  const openReal = () => {
    sounds.open();
    window.open(current, "_blank", "noopener,noreferrer");
  };

  const closeKiosk = () => {
    if (!winId) return;
    sounds.close();
    closeWindow(winId);
  };

  return (
    <div className="relative flex h-full min-h-0 w-full flex-col bg-[#0b0710] text-white">
      {/* kiosk header — identity + close/open only */}
      <div className="flex h-11 shrink-0 items-center gap-2.5 border-b border-white/10 bg-black/60 px-3 backdrop-blur">
        <span
          className={cn(
            "grid size-7 shrink-0 place-items-center rounded-lg bg-gradient-to-br shadow",
            accent
          )}
        >
          {Icon ? <Icon size={15} className="text-white" /> : null}
        </span>
        <span className="truncate text-[14px] font-bold tracking-tight">{name}</span>
        <span className="hidden shrink-0 rounded-full bg-white/10 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-zinc-400 sm:block">
          Google Engine
        </span>
        <span className="flex-1" />

        <button
          aria-label={`Reload ${name}`}
          title="Reload"
          onClick={reload}
          className="grid size-8 shrink-0 place-items-center rounded-full text-zinc-400 transition hover:bg-white/10 hover:text-white"
        >
          <RotateCw size={14} />
        </button>
        <button
          onClick={openReal}
          title={`Open the real ${name} app`}
          className="flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 text-[12px] font-semibold transition hover:bg-white/15"
        >
          <ExternalLink size={12} /> Open
        </button>
        {winId && (
          <button
            aria-label={`Close ${name}`}
            title="Close"
            onClick={closeKiosk}
            className="grid size-8 shrink-0 place-items-center rounded-full bg-[#ff5f57] text-black/70 transition hover:brightness-110"
          >
            <X size={14} />
          </button>
        )}
      </div>

      {/* the engine frame — served from our origin, embed-proof */}
      <div className="relative min-h-0 flex-1">
        <iframe
          key={src}
          ref={frameRef}
          src={src}
          title={`${name} on the Google Engine`}
          className="h-full w-full border-0 bg-white"
          sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-presentation allow-downloads"
          allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
          referrerPolicy="no-referrer"
          onLoad={() => {
            setBooting(false);
            /* the engine answers failures as JSON — same-origin, so we can peek */
            try {
              const txt = frameRef.current?.contentDocument?.documentElement?.textContent ?? "";
              if (txt.trim().startsWith('{"ok":false')) setFailed(true);
            } catch {
              /* not accessible — ignore */
            }
          }}
        />

        {booting && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-4 bg-[#0b0710]">
            <span
              className={cn(
                "grid size-20 place-items-center rounded-[26px] bg-gradient-to-br shadow-2xl",
                accent
              )}
            >
              {Icon ? <Icon size={36} className="text-white" /> : null}
            </span>
            <div className="flex items-center gap-2 text-[13px] text-zinc-300">
              <Loader2 size={14} className="animate-spin" />
              Starting {name} on the Google Engine…
            </div>
          </div>
        )}

        {failed && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-4 bg-gradient-to-b from-[#1a0a10] to-[#0b0710] px-6 text-center">
            <ShieldAlert size={34} className="text-amber-400" />
            <p className="text-[15px] font-semibold">{name} could not start right now</p>
            <p className="max-w-sm text-[12px] leading-relaxed text-zinc-400">
              The service is refusing engine connections from this network. Open the real app
              instead — it launches {name} exactly like a native install, fullscreen and
              signed in to your account.
            </p>
            <div className="flex items-center gap-3">
              <button
                onClick={reload}
                className="rounded-full border border-white/15 bg-white/5 px-4 py-2 text-[12px] font-medium transition hover:bg-white/10"
              >
                Try again
              </button>
              <button
                onClick={openReal}
                className={cn(
                  "flex items-center gap-1.5 rounded-full bg-gradient-to-r px-5 py-2 text-[13px] font-semibold shadow-lg transition hover:brightness-110",
                  accent
                )}
              >
                <ExternalLink size={14} /> Open {name}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
