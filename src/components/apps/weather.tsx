"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Search as SearchIcon,
  Loader2,
  CloudSun,
  Cloud,
  CloudRain,
  CloudSnow,
  CloudLightning,
  CloudFog,
  CloudDrizzle,
  Sun,
  MoonStar,
  Droplets,
  Wind,
  Thermometer,
  LocateFixed,
  AlertTriangle,
} from "lucide-react";
import { sounds } from "@/lib/sound";
import { cn } from "@/lib/utils";

interface WeatherData {
  place: { name: string; region?: string; country: string };
  current: {
    temp: number;
    feels: number;
    humidity: number;
    wind: number;
    code: number;
    desc: string;
    isDay: boolean;
  };
  hours: { time: string; temp: number; code: number }[];
  daily: { date: string; code: number; max: number; min: number }[];
  source: string;
}

const PRESETS = ["Mumbai", "Delhi", "London", "New York", "Tokyo", "Dubai"];

function codeIcon(code: number, isDay = true, size = 20) {
  if (code === 0) return isDay ? <Sun size={size} /> : <MoonStar size={size} />;
  if (code === 1 || code === 2) return <CloudSun size={size} />;
  if (code === 3) return <Cloud size={size} />;
  if (code === 45 || code === 48) return <CloudFog size={size} />;
  if (code >= 51 && code <= 57) return <CloudDrizzle size={size} />;
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return <CloudRain size={size} />;
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return <CloudSnow size={size} />;
  if (code >= 95) return <CloudLightning size={size} />;
  return <Cloud size={size} />;
}

const hourFmt = (t: string) => {
  const hm = t.split("T")[1] ?? t.split(" ")[1] ?? t;
  return hm.slice(0, 5);
};

const dayFmt = (d: string) => {
  try {
    return new Date(d + (d.length === 10 ? "T00:00:00" : "")).toLocaleDateString([], {
      weekday: "short",
    });
  } catch {
    return d.slice(5);
  }
};

export function WeatherApp() {
  const [city, setCity] = useState("Mumbai");
  const [data, setData] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [celsius, setCelsius] = useState(true);

  const load = useCallback(async (q?: string, lat?: string, lon?: string) => {
    setLoading(true);
    setError(null);
    try {
      const params = q
        ? `q=${encodeURIComponent(q)}`
        : `lat=${encodeURIComponent(lat ?? "")}&lon=${encodeURIComponent(lon ?? "")}`;
      const res = await fetch(`/api/weather?${params}`);
      const d = (await res.json()) as WeatherData & { ok: boolean; error?: string };
      if (!d.ok) throw new Error(d.error || "Could not load weather");
      setData(d);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load weather");
      setData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load("Mumbai");
  }, [load]);

  const t = (c: number) => (celsius ? Math.round(c) : Math.round((c * 9) / 5 + 32));
  const unit = celsius ? "C" : "F";

  return (
    <div className="flex h-full min-h-0 flex-col bg-gradient-to-b from-[#101418] to-[#0b0d10] text-white">
      {/* toolbar */}
      <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-white/10 px-3 py-2.5">
        <span className="grid size-7 place-items-center rounded-lg bg-gradient-to-br from-amber-300 to-orange-500">
          <CloudSun size={14} className="text-white" />
        </span>
        <form
          className="flex min-w-0 flex-1 items-center"
          onSubmit={(e) => {
            e.preventDefault();
            if (city.trim()) void load(city.trim());
          }}
        >
          <input
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="Search any city"
            aria-label="City search"
            className="min-w-0 flex-1 rounded-l-full border border-white/15 bg-black/40 px-4 py-2 text-[13px] outline-none transition focus:border-white/40 placeholder:text-zinc-500"
          />
          <button
            type="submit"
            aria-label="Search city"
            className="grid size-9 place-items-center rounded-r-full border border-l-0 border-white/15 bg-white/10 transition hover:bg-white/20"
          >
            <SearchIcon size={14} />
          </button>
        </form>
        <button
          onClick={() => {
            sounds.click();
            navigator.geolocation?.getCurrentPosition(
              (pos) => void load(undefined, String(pos.coords.latitude), String(pos.coords.longitude)),
              () => setError("Location permission denied — search a city instead")
            );
          }}
          title="Use my location"
          aria-label="Use my location"
          className="grid size-9 place-items-center rounded-full border border-white/15 bg-white/5 transition hover:bg-white/15"
        >
          <LocateFixed size={14} />
        </button>
        <button
          onClick={() => {
            sounds.click();
            setCelsius((c) => !c);
          }}
          className="rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-[11px] font-bold transition hover:bg-white/15"
        >
          °{unit}
        </button>
      </div>

      {/* body */}
      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        {loading && (
          <div className="flex h-full flex-col items-center justify-center gap-3 text-zinc-400">
            <Loader2 size={28} className="animate-spin text-amber-400" />
            <p className="text-[13px]">Fetching live weather…</p>
          </div>
        )}

        {error && !loading && (
          <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
            <AlertTriangle size={26} className="text-amber-400" />
            <p className="text-[13px] text-zinc-300">{error}</p>
            <button
              onClick={() => void load(city.trim())}
              className="rounded-full bg-white/10 px-4 py-1.5 text-[12px] font-medium transition hover:bg-white/20"
            >
              Try again
            </button>
          </div>
        )}

        {data && !loading && (
          <div className="space-y-4">
            {/* current */}
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[15px] font-semibold">{data.place.name}</p>
                  <p className="text-[11px] text-zinc-400">
                    {[data.place.region, data.place.country].filter(Boolean).join(", ") || "Live conditions"}
                  </p>
                </div>
                <span className="text-amber-300">{codeIcon(data.current.code, data.current.isDay, 38)}</span>
              </div>
              <div className="mt-4 flex items-end gap-3">
                <p className="text-5xl font-bold tabular-nums leading-none">
                  {t(data.current.temp)}°
                </p>
                <p className="pb-1 text-[13px] text-zinc-300">{data.current.desc}</p>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                {[
                  { icon: <Thermometer size={14} />, label: "Feels like", value: `${t(data.current.feels)}°` },
                  { icon: <Droplets size={14} />, label: "Humidity", value: `${data.current.humidity}%` },
                  { icon: <Wind size={14} />, label: "Wind", value: `${data.current.wind} km/h` },
                ].map((m) => (
                  <div key={m.label} className="rounded-xl bg-black/30 p-2.5">
                    <p className="flex items-center justify-center gap-1 text-[10px] uppercase tracking-wide text-zinc-500">
                      {m.icon} {m.label}
                    </p>
                    <p className="mt-1 text-[14px] font-semibold tabular-nums">{m.value}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* hourly */}
            <div>
              <p className="mb-2 px-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                Next hours
              </p>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {data.hours.slice(0, 24).map((h, i) => (
                  <div
                    key={h.time + i}
                    className="flex w-[52px] shrink-0 flex-col items-center gap-1 rounded-xl border border-white/5 bg-white/[0.03] px-1 py-2.5"
                  >
                    <p className="text-[10px] tabular-nums text-zinc-400">
                      {i === 0 ? "Now" : hourFmt(h.time) || "—"}
                    </p>
                    <span className="text-zinc-300">{codeIcon(h.code, true, 16)}</span>
                    <p className="text-[12px] font-semibold tabular-nums">{t(h.temp)}°</p>
                  </div>
                ))}
              </div>
            </div>

            {/* daily */}
            <div>
              <p className="mb-2 px-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                {data.daily.length}-day outlook
              </p>
              <div className="overflow-hidden rounded-2xl border border-white/10">
                {data.daily.map((d, i) => (
                  <div
                    key={d.date + i}
                    className={cn(
                      "flex items-center gap-3 px-4 py-2.5",
                      i % 2 === 0 ? "bg-white/[0.04]" : "bg-transparent"
                    )}
                  >
                    <p className="w-10 text-[12px] font-medium">{dayFmt(d.date)}</p>
                    <span className="text-zinc-400">{codeIcon(d.code, true, 18)}</span>
                    <div className="ml-auto flex items-center gap-2 text-[12px] tabular-nums">
                      <span className="text-zinc-400">{t(d.min)}°</span>
                      <span className="font-semibold">{t(d.max)}°</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <p className="px-1 text-[10px] text-zinc-600">
              Live data from {data.source} · updated in real time
            </p>
          </div>
        )}
      </div>

      {/* presets */}
      <div className="flex shrink-0 gap-1.5 overflow-x-auto border-t border-white/10 px-3 py-2">
        {PRESETS.map((c) => (
          <button
            key={c}
            onClick={() => {
              sounds.click();
              setCity(c);
              void load(c);
            }}
            className="shrink-0 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] text-zinc-300 transition hover:border-white/30 hover:bg-white/10"
          >
            {c}
          </button>
        ))}
      </div>
    </div>
  );
}
