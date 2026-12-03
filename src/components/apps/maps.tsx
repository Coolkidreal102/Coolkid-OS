"use client";

import { useCallback, useState } from "react";
import {
  Search as SearchIcon,
  MapPin,
  Loader2,
  Plus,
  Minus,
  LocateFixed,
  House,
  AlertTriangle,
} from "lucide-react";
import { sounds } from "@/lib/sound";
import { cn } from "@/lib/utils";

interface MapPlace {
  name: string;
  lat: number;
  lon: number;
  bbox?: [number, number, number, number];
}

/* start view: a recognisable slice of the world (Mumbai area) */
const START = { lat: 19.076, lon: 72.8777, span: 0.35 };

export function MapsApp() {
  const [query, setQuery] = useState("");
  const [places, setPlaces] = useState<MapPlace[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchErr, setSearchErr] = useState<string | null>(null);
  const [view, setView] = useState(START);
  const [marker, setMarker] = useState<{ lat: number; lon: number; name: string } | null>(null);
  const [layer, setLayer] = useState<"mapnik" | "cyclemap" | "transportmap">("mapnik");

  const search = useCallback(async (q: string) => {
    const term = q.trim();
    if (!term) return;
    setSearching(true);
    setSearchErr(null);
    sounds.click();
    try {
      const res = await fetch(`/api/maps/search?q=${encodeURIComponent(term)}`);
      const data = (await res.json()) as { ok: boolean; places?: MapPlace[]; error?: string };
      if (!data.ok || !data.places?.length) {
        throw new Error(data.error || "Nothing found for that search");
      }
      setPlaces(data.places);
    } catch (e) {
      setSearchErr(e instanceof Error ? e.message : "Search failed");
      setPlaces([]);
    } finally {
      setSearching(false);
    }
  }, []);

  const goTo = useCallback((p: MapPlace) => {
    sounds.open();
    let span = 0.12;
    if (p.bbox) {
      const [s, n, w, e] = p.bbox;
      if (n > s && e > w && n - s < 2 && e - w < 2) span = Math.max(0.02, (n - s + e - w) / 4);
    }
    setView({ lat: p.lat, lon: p.lon, span });
    setMarker({ lat: p.lat, lon: p.lon, name: p.name });
    setPlaces([]);
    setQuery("");
  }, []);

  const zoom = useCallback((factor: number) => {
    sounds.click();
    setView((v) => ({ ...v, span: Math.min(40, Math.max(0.01, v.span * factor)) }));
  }, []);

  const locate = useCallback(() => {
    sounds.click();
    navigator.geolocation?.getCurrentPosition(
      (pos) => {
        setView({ lat: pos.coords.latitude, lon: pos.coords.longitude, span: 0.08 });
        setMarker({
          lat: pos.coords.latitude,
          lon: pos.coords.longitude,
          name: "You are here",
        });
      },
      () => setSearchErr("Location permission denied — search a place instead")
    );
  }, []);

  /* OSM embed iframe URL */
  const half = view.span / 2;
  const src =
    `https://www.openstreetmap.org/export/embed.html?bbox=` +
    `${view.lon - half},${view.lat - half},${view.lon + half},${view.lat + half}` +
    `&layer=${layer}` +
    (marker ? `&marker=${marker.lat},${marker.lon}` : "");

  return (
    <div className="flex h-full min-h-0 flex-col bg-[#0e1012] text-white">
      {/* toolbar */}
      <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-white/10 px-3 py-2.5">
        <span className="grid size-7 place-items-center rounded-lg bg-gradient-to-br from-emerald-400 to-teal-600">
          <MapPin size={14} className="text-white" />
        </span>
        <form
          className="flex min-w-0 flex-1 items-center"
          onSubmit={(e) => {
            e.preventDefault();
            void search(query);
          }}
        >
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search any place on Earth"
            aria-label="Search places"
            className="min-w-0 flex-1 rounded-l-full border border-white/15 bg-black/40 px-4 py-2 text-[13px] outline-none transition focus:border-white/40 placeholder:text-zinc-500"
          />
          <button
            type="submit"
            aria-label="Search places"
            className="grid size-9 place-items-center rounded-r-full border border-l-0 border-white/15 bg-white/10 transition hover:bg-white/20"
          >
            {searching ? <Loader2 size={14} className="animate-spin" /> : <SearchIcon size={14} />}
          </button>
        </form>
        <button
          onClick={locate}
          title="Use my location"
          aria-label="Use my location"
          className="grid size-9 place-items-center rounded-full border border-white/15 bg-white/5 transition hover:bg-white/15"
        >
          <LocateFixed size={15} />
        </button>
        <button
          onClick={() => {
            sounds.click();
            setView(START);
            setMarker(null);
          }}
          title="Reset view"
          aria-label="Reset map view"
          className="grid size-9 place-items-center rounded-full border border-white/15 bg-white/5 transition hover:bg-white/15"
        >
          <House size={15} />
        </button>
      </div>

      <div className="relative min-h-0 flex-1">
        {/* the real map */}
        <iframe
          key={src}
          src={src}
          title="OpenStreetMap"
          className="absolute inset-0 size-full border-0"
          referrerPolicy="strict-origin-when-cross-origin"
        />

        {/* zoom + layers */}
        <div className="absolute right-3 top-3 flex flex-col gap-1.5">
          <button
            onClick={() => zoom(0.6)}
            aria-label="Zoom in"
            className="grid size-9 place-items-center rounded-lg border border-white/20 bg-black/60 backdrop-blur transition hover:bg-black/80"
          >
            <Plus size={15} />
          </button>
          <button
            onClick={() => zoom(1.6)}
            aria-label="Zoom out"
            className="grid size-9 place-items-center rounded-lg border border-white/20 bg-black/60 backdrop-blur transition hover:bg-black/80"
          >
            <Minus size={15} />
          </button>
        </div>

        <div className="absolute bottom-3 left-3 flex gap-1.5 overflow-x-auto rounded-full border border-white/20 bg-black/60 p-1 backdrop-blur">
          {(
            [
              ["mapnik", "Standard"],
              ["cyclemap", "Cycle"],
              ["transportmap", "Transport"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => {
                sounds.click();
                setLayer(id);
              }}
              className={cn(
                "rounded-full px-3 py-1 text-[11px] font-medium transition",
                layer === id ? "bg-white text-black" : "text-zinc-300 hover:bg-white/10"
              )}
            >
              {label}
            </button>
          ))}
        </div>

        {marker && (
          <div className="absolute left-3 top-3 max-w-[60%] rounded-lg border border-white/20 bg-black/70 px-3 py-2 backdrop-blur">
            <p className="flex items-center gap-1.5 text-[12px] font-medium">
              <MapPin size={12} className="text-emerald-400" />
              {marker.name}
            </p>
            <p className="mt-0.5 text-[10px] tabular-nums text-zinc-400">
              {marker.lat.toFixed(4)}, {marker.lon.toFixed(4)}
            </p>
          </div>
        )}

        {/* search results dropdown */}
        {places.length > 0 && (
          <div className="absolute left-3 top-3 z-10 w-64 overflow-hidden rounded-xl border border-white/15 bg-[#16181c]/95 shadow-2xl backdrop-blur">
            <div className="max-h-56 overflow-y-auto">
              {places.map((p, i) => (
                <button
                  key={`${p.name}-${i}`}
                  onClick={() => goTo(p)}
                  className="flex w-full items-start gap-2 px-3 py-2.5 text-left transition hover:bg-white/10"
                >
                  <MapPin size={13} className="mt-0.5 shrink-0 text-emerald-400" />
                  <span className="text-[12px] leading-snug">{p.name}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {(searchErr || searching) && (
          <div className="absolute left-3 top-3 z-[5] flex w-64 items-center gap-2 rounded-xl border border-white/15 bg-[#16181c]/95 px-3 py-2.5 text-[12px] shadow-2xl backdrop-blur">
            {searching ? (
              <>
                <Loader2 size={13} className="animate-spin text-emerald-400" />
                <span className="text-zinc-300">Searching OpenStreetMap…</span>
              </>
            ) : (
              <>
                <AlertTriangle size={13} className="text-amber-400" />
                <span className="text-zinc-300">{searchErr}</span>
                <button
                  onClick={() => setSearchErr(null)}
                  className="ml-auto text-[11px] text-zinc-500 hover:text-white"
                >
                  OK
                </button>
              </>
            )}
          </div>
        )}
      </div>

      <p className="shrink-0 border-t border-white/10 px-3 py-1.5 text-[10px] text-zinc-500">
        Live OpenStreetMap data · map tiles and search by OpenStreetMap contributors
      </p>
    </div>
  );
}
