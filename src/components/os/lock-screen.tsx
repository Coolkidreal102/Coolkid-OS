"use client";

import { useEffect, useState } from "react";
import { sounds } from "@/lib/sound";

export function LockScreen({ onUnlock }: { onUnlock: () => void }) {
  const [now, setNow] = useState(() => new Date());
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const iv = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(iv);
  }, []);

  const unlock = () => {
    if (leaving) return;
    sounds.unlock();
    setLeaving(true);
    setTimeout(onUnlock, 420);
  };

  useEffect(() => {
    const onKey = () => unlock();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [leaving]);

  const time = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  const date = now.toLocaleDateString([], {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  return (
    <div
      className="fixed inset-0 z-[90] flex cursor-pointer select-none flex-col items-center justify-center backdrop-blur-2xl transition-opacity duration-500"
      style={{ opacity: leaving ? 0 : 1 }}
      onClick={unlock}
      role="button"
      aria-label="Unlock screen"
      tabIndex={0}
      onKeyDown={(e) => e.key === "Enter" && unlock()}
    >
      <div className="absolute inset-0 ck-wallpaper -z-10 opacity-70" />
      <div className="text-center text-white drop-shadow-lg">
        <p className="text-lg font-medium text-white/80">{date}</p>
        <p className="mt-1 text-[92px] font-semibold leading-none tabular-nums tracking-tight">
          {time}
        </p>
      </div>
      <div className="mt-16 flex flex-col items-center gap-3">
        <div className="grid size-16 place-items-center rounded-full bg-gradient-to-br from-fuchsia-400 via-violet-400 to-emerald-400 text-2xl font-bold text-zinc-900 shadow-xl">
          C
        </div>
        <p className="text-sm font-medium text-white/90">coolkid</p>
        <p className="text-xs text-white/60">Click anywhere or press any key to log in</p>
      </div>
    </div>
  );
}
