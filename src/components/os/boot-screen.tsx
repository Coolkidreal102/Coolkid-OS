"use client";

import { useEffect, useState } from "react";

export function CoolkidLogo({ size = 56 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-label="Coolkid OS logo">
      <defs>
        <linearGradient id="ck-grad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#e879f9" />
          <stop offset="55%" stopColor="#a78bfa" />
          <stop offset="100%" stopColor="#34d399" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="60" height="60" rx="16" fill="url(#ck-grad)" />
      {/* sunglasses */}
      <rect x="12" y="22" width="17" height="12" rx="3" fill="#101018" />
      <rect x="35" y="22" width="17" height="12" rx="3" fill="#101018" />
      <rect x="29" y="26" width="6" height="3" fill="#101018" />
      {/* smile */}
      <path
        d="M20 45c3.5 5 8 7 12 7s8.5-2 12-7"
        fill="none"
        stroke="#101018"
        strokeWidth="5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function BootScreen({ onDone }: { onDone: () => void }) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const started = Date.now();
    const iv = setInterval(() => {
      const t = (Date.now() - started) / 2600;
      setProgress(Math.min(1, t));
      if (t >= 1) {
        clearInterval(iv);
        setTimeout(onDone, 250);
      }
    }, 50);
    return () => clearInterval(iv);
  }, [onDone]);

  return (
    <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center gap-8 bg-[#0a0a12]">
      <div className="animate-ck-pulse">
        <CoolkidLogo size={104} />
      </div>
      <div className="text-center">
        <h1 className="bg-gradient-to-r from-fuchsia-300 via-violet-300 to-emerald-300 bg-clip-text text-3xl font-bold tracking-wide text-transparent">
          Coolkid OS
        </h1>
        <p className="mt-1 text-xs font-medium tracking-[0.3em] text-zinc-500">
          MAC . WINDOWS . ANDROID
        </p>
      </div>
      <div className="h-1 w-48 overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full rounded-full bg-gradient-to-r from-fuchsia-400 via-violet-400 to-emerald-400 transition-[width] duration-100"
          style={{ width: `${Math.round(progress * 100)}%` }}
        />
      </div>
      <p className="absolute bottom-10 text-[11px] text-zinc-600">
        Starting up... building the cool
      </p>
    </div>
  );
}
