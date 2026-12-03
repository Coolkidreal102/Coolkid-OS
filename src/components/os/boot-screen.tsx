"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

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

const BOOT_STAGES: [number, string][] = [
  [0, "powering up the cool"],
  [0.22, "mounting /home"],
  [0.46, "starting window manager"],
  [0.66, "warming up the browser"],
  [0.84, "tuning the music"],
  [0.95, "almost ready"],
];

const BOOT_MS = 3000;

function easeOut(t: number) {
  return 1 - Math.pow(1 - t, 3);
}

export function BootScreen({ onDone }: { onDone: () => void }) {
  const [progress, setProgress] = useState(0);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const started = Date.now();
    const iv = setInterval(() => {
      const t = Math.min(1, (Date.now() - started) / BOOT_MS);
      setProgress(easeOut(t));
      if (t >= 1) {
        clearInterval(iv);
        setFading(true);
        setTimeout(onDone, 420);
      }
    }, 40);
    return () => clearInterval(iv);
  }, [onDone]);

  const stage = BOOT_STAGES.reduce<string>(
    (acc, [p, text]) => (progress >= p ? text : acc),
    BOOT_STAGES[0][1]
  );

  return (
    <div
      className={cn(
        "fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-[#07070e] transition-opacity duration-400",
        fading ? "opacity-0" : "opacity-100"
      )}
      role="status"
      aria-label="Coolkid OS is starting"
    >
      {/* ambient glow blobs */}
      <div
        className="absolute -left-32 top-1/4 size-[420px] rounded-full bg-fuchsia-500/20 blur-[120px] animate-ck-glow-a"
        aria-hidden
      />
      <div
        className="absolute -right-32 bottom-1/4 size-[460px] rounded-full bg-emerald-400/15 blur-[130px] animate-ck-glow-b"
        aria-hidden
      />
      <div
        className="absolute left-1/2 top-1/3 size-[360px] -translate-x-1/2 rounded-full bg-violet-500/15 blur-[110px] animate-ck-glow-b"
        aria-hidden
      />

      {/* twinkling dots */}
      {STARS.map((s, i) => (
        <span
          key={i}
          className="absolute size-[3px] rounded-full bg-white animate-ck-twinkle"
          style={{
            left: `${s[0]}%`,
            top: `${s[1]}%`,
            animationDelay: `${s[2]}s`,
            animationDuration: `${2 + s[3]}s`,
          }}
          aria-hidden
        />
      ))}

      {/* logo with glow ring */}
      <div className="relative animate-ck-pulse-slow">
        <div
          className="absolute inset-0 rounded-[26px] bg-fuchsia-400/30 blur-2xl"
          aria-hidden
        />
        <CoolkidLogo size={116} />
      </div>

      {/* wordmark */}
      <h1 className="mt-8 bg-gradient-to-r from-fuchsia-300 via-violet-200 to-emerald-300 bg-clip-text text-4xl font-bold tracking-tight text-transparent">
        coolkid os
      </h1>
      <p className="mt-1.5 text-[11px] font-medium tracking-[0.42em] text-zinc-500">
        MAC . WINDOWS . ANDROID
      </p>

      {/* progress */}
      <div className="mt-10 w-64">
        <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
          <div
            className="relative h-full rounded-full bg-gradient-to-r from-fuchsia-400 via-violet-400 to-emerald-400 transition-[width] duration-100"
            style={{ width: `${Math.round(progress * 100)}%` }}
          >
            <div className="ck-shimmer absolute inset-0" aria-hidden />
          </div>
        </div>
        <div className="mt-2.5 flex items-center justify-between text-[10px] text-zinc-500">
          <span key={stage} className="animate-ck-fade-in">
            {stage}
          </span>
          <span className="tabular-nums">{Math.round(progress * 100)}%</span>
        </div>
      </div>

      {/* footer meta */}
      <p className="absolute bottom-8 left-8 text-[10px] text-zinc-700">C1 chip inside</p>
      <p className="absolute bottom-8 right-8 text-[10px] text-zinc-700">v1.0 · Fusion</p>
    </div>
  );
}

/* deterministic star field so SSR/CSR markup matches */
const STARS: [number, number, number, number][] = (() => {
  const out: [number, number, number, number][] = [];
  let seed = 42;
  const rand = () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };
  for (let i = 0; i < 14; i++) {
    out.push([
      Math.round(rand() * 90 + 5),
      Math.round(rand() * 85 + 5),
      Math.round(rand() * 20) / 10,
      Math.round(rand() * 18) / 10,
    ]);
  }
  return out;
})();
