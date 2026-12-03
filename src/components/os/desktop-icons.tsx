"use client";

import { useWindowStore, type AppId } from "@/lib/stores";
import { APP_MAP } from "@/lib/apps";
import { sounds } from "@/lib/sound";
import { cn } from "@/lib/utils";

const DESKTOP_ICONS: AppId[] = [
  "browser",
  "youtube",
  "files",
  "music",
  "maps",
  "weather",
  "camera",
  "notepad",
  "terminal",
  "snake",
];

export function DesktopIcons() {
  const openApp = useWindowStore((s) => s.openApp);

  const open = (appId: AppId) => {
    sounds.open();
    openApp(appId, { title: APP_MAP[appId]?.name });
  };

  return (
    <div className="absolute left-3 top-[46px] flex max-h-[calc(100%-130px)] flex-col flex-wrap gap-1">
      {DESKTOP_ICONS.map((appId) => {
        const app = APP_MAP[appId];
        if (!app) return null;
        return (
          <button
            key={appId}
            onDoubleClick={() => open(appId)}
            onClick={(e) => {
              if (e.detail === 1) {
                // select flash for single click
                sounds.click();
              }
            }}
            onKeyDown={(e) => e.key === "Enter" && open(appId)}
            aria-label={`Open ${app.name} (double-click)`}
            className="group flex w-[88px] flex-col items-center gap-1.5 rounded-xl p-2 text-center transition hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
          >
            <span
              className={cn(
                "grid size-12 place-items-center rounded-[15px] bg-gradient-to-br text-white shadow-lg transition-transform group-hover:scale-105",
                app.color
              )}
            >
              <app.icon size={26} className="drop-shadow" />
            </span>
            <span className="w-full truncate text-[11px] font-medium text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.7)]">
              {app.name}
            </span>
          </button>
        );
      })}
    </div>
  );
}
