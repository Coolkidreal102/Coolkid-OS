"use client";

import { useEffect, useState } from "react";
import { Tv, ExternalLink, Sparkles, ShieldCheck, CheckCircle2 } from "lucide-react";
import { sounds } from "@/lib/sound";

const HOTSTAR = "https://www.hotstar.com/";

/**
 * JioHotstar's own security headers forbid any website from embedding their
 * player in an iframe (that block page is their protection, not a proxy on
 * our side). So this app behaves like an app on a real OS: the moment it
 * opens it launches hotstar.com — the real site, full streams, your own
 * account — in its own browser tab.
 */
export function HotstarApp() {
  const [launched, setLaunched] = useState(false);
  const [blocked, setBlocked] = useState(false);

  /* opening the app comes from a user click (dock/desktop), so the new tab
     can open immediately, exactly like launching a native app */
  useEffect(() => {
    const w = window.open(HOTSTAR, "_blank");
    if (w) {
      w.opener = null; // cut the opener link, same as noopener
      setLaunched(true);
      sounds.open();
    } else {
      // popup blocked — keep the manual launch button front and center
      setBlocked(true);
    }
  }, []);

  const launch = () => {
    sounds.click();
    window.open(HOTSTAR, "_blank", "noopener,noreferrer");
    setLaunched(true);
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
            Hotstar refuses to be embedded inside any other page — their security headers,
            not a proxy. So the app does what a real OS does: it launches hotstar.com as
            a full, real site in its own tab.
          </p>
        </div>

        {launched ? (
          <p className="flex items-center gap-1.5 animate-ck-fade-in text-[12px] font-medium text-emerald-400">
            <CheckCircle2 size={14} /> JioHotstar is open in a new tab
          </p>
        ) : blocked ? (
          <p className="text-[12px] text-amber-400">
            Your browser blocked the auto-launch — tap below to open it
          </p>
        ) : null}

        <button
          onClick={launch}
          className="flex items-center gap-2 rounded-full bg-gradient-to-r from-rose-500 to-red-600 px-6 py-3 text-[14px] font-semibold shadow-lg shadow-rose-900/40 transition hover:brightness-110 active:scale-95"
        >
          <ExternalLink size={16} /> {launched ? "Open another JioHotstar tab" : "Open JioHotstar"}
        </button>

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
      </div>
    </div>
  );
}
