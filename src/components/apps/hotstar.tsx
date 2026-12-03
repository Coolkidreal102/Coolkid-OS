"use client";

import { useState } from "react";
import { Tv, ExternalLink, RotateCw } from "lucide-react";
import { sounds } from "@/lib/sound";
import { ProxySite } from "./webapp";

/**
 * JioHotstar refuses to be embedded in a plain iframe (their security
 * headers — not a proxy on our side). Coolkid OS gets around that by
 * loading the real site through the OS server proxy inside the app
 * window: fullscreen, no tabs, no address bar. If the service still
 * refuses (DRM/logins), one tap launches the genuine site in a tab.
 */
export function HotstarApp() {
  const [reloadKey, setReloadKey] = useState(0);

  return (
    <div className="flex h-full min-h-0 flex-col bg-black text-white">
      {/* slim in-app bar */}
      <div className="flex shrink-0 items-center gap-2 border-b border-white/10 px-3 py-1.5">
        <span className="grid size-6 place-items-center rounded-md bg-gradient-to-br from-rose-500 to-red-700">
          <Tv size={12} className="text-white" />
        </span>
        <span className="text-[13px] font-bold">JioHotstar</span>
        <span className="rounded-full bg-white/10 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-zinc-400">
          In-app
        </span>
        <span className="flex-1" />
        <button
          aria-label="Reload JioHotstar"
          title="Reload"
          onClick={() => {
            sounds.click();
            setReloadKey((k) => k + 1);
          }}
          className="grid size-7 place-items-center rounded-full text-zinc-400 transition hover:bg-white/10 hover:text-white"
        >
          <RotateCw size={13} />
        </button>
        <a
          href="https://www.hotstar.com/"
          target="_blank"
          rel="noreferrer"
          onClick={() => sounds.open()}
          className="flex items-center gap-1.5 rounded-full bg-gradient-to-r from-rose-500 to-red-600 px-3 py-1.5 text-[11px] font-semibold transition hover:brightness-110"
        >
          <ExternalLink size={11} /> Real app
        </a>
      </div>

      <div className="min-h-0 flex-1">
        <ProxySite key={reloadKey} url="https://www.hotstar.com/" name="JioHotstar" accent="from-rose-500 to-red-600" />
      </div>
    </div>
  );
}
