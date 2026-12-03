"use client";

import { Tv } from "lucide-react";
import { EngineFrame } from "./engine";

/**
 * JioHotstar on the Google Engine.
 *
 * The old approach pointed an iframe (or re-baked HTML) at hotstar.com
 * and got blocked by their embed headers. Now the app simply runs on
 * the OS engine: the real site is served engine-side and the kiosk
 * shows only the app name with Close and Open — nothing that says
 * "web", no tabs, no bookmarks, no address bar.
 */
export function HotstarApp({ winId }: { winId?: string }) {
  return (
    <EngineFrame
      url="https://www.hotstar.com/in/home"
      name="JioHotstar"
      accent="from-rose-500 to-red-700"
      icon={Tv}
      winId={winId}
    />
  );
}
