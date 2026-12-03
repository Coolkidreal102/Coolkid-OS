"use client";

import { useState } from "react";
import { Tv, ExternalLink, Chrome, Sparkles, ShieldCheck } from "lucide-react";
import { useWindowStore } from "@/lib/stores";
import { sounds } from "@/lib/sound";
import { setPendingBrowse } from "@/lib/handoff";

/**
 * JioHotstar blocks embedding in other sites (their security headers refuse
 * iframes), so this app is an honest launcher: it opens the real streaming
 * service in a full browser tab, or a read-only view inside Coolkid Browser.
 */
export function HotstarApp() {
  const openApp = useWindowStore((s) => s.openApp);
  const [opened, setOpened] = useState(false);

  const launch = () => {
    sounds.open();
    setOpened(true);
    window.open("https://www.hotstar.com", "_blank", "noopener,noreferrer");
  };

  const openInBrowser = () => {
    sounds.click();
    setPendingBrowse("https://www.hotstar.com");
    openApp("browser", { title: "Coolkid Browser" });
  };

  return (
    <div className="flex h-full min-h-0 flex-col bg-gradient-to-b from-[#1a0a10] via-[#120911] to-[#0b0710] text-white">
      <div className="flex shrink-0 items-center gap-3 border-b border-white/10 px-4 py-3">
        <span className="grid size-7 place-items-center rounded-lg bg-gradient-to-br from-rose-500 to-red-700">
          <Tv size={14} className="text-white" />
        </span>
        <span className="text-[15px] font-bold tracking-tight">JioHotstar</span>
        <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
          Launcher
        </span>
      </div>

      <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-5 p-6 text-center">
        <div className="relative">
          <div className="absolute inset-0 rounded-[26px] bg-rose-500/30 blur-2xl" aria-hidden />
          <span className="relative grid size-20 place-items-center rounded-[26px] bg-gradient-to-br from-rose-500 to-red-700 shadow-2xl">
            <Tv size={34} className="text-white" />
          </span>
        </div>

        <div>
          <h2 className="text-xl font-bold">The real JioHotstar</h2>
          <p className="mx-auto mt-2 max-w-sm text-[13px] leading-relaxed text-zinc-400">
            Hotstar&apos;s security headers stop any website from embedding their player —
            so this app launches the actual streaming service in a full tab, exactly like a
            system app on a real OS.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            onClick={launch}
            className="flex items-center gap-2 rounded-full bg-gradient-to-r from-rose-500 to-red-600 px-6 py-3 text-[14px] font-semibold shadow-lg shadow-rose-900/40 transition hover:brightness-110 active:scale-95"
          >
            <ExternalLink size={16} /> Launch JioHotstar
          </button>
          <button
            onClick={openInBrowser}
            className="flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-5 py-3 text-[13px] font-medium text-zinc-200 transition hover:border-white/30 hover:bg-white/10"
          >
            <Chrome size={15} /> Open in Coolkid Browser
          </button>
        </div>

        <div className="mt-2 space-y-1.5 text-left">
          {[
            { icon: <Sparkles size={13} className="text-amber-400" />, text: "Cricket live, Disney+ shows, movies — the full catalogue" },
            { icon: <ShieldCheck size={13} className="text-emerald-400" />, text: "Your own Hotstar account and quality settings" },
          ].map((row, i) => (
            <p key={i} className="flex items-center gap-2 text-[12px] text-zinc-400">
              {row.icon} {row.text}
            </p>
          ))}
        </div>

        {opened && (
          <p className="animate-ck-fade-in text-[11px] text-emerald-400">
            Opened in a new tab — check your browser
          </p>
        )}
      </div>
    </div>
  );
}
