import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export interface MapPlace {
  name: string;
  lat: number;
  lon: number;
  bbox?: [number, number, number, number]; // south, north, west, east
}

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q")?.trim();
  if (!q) {
    return NextResponse.json({ ok: false, error: "missing q" }, { status: 400 });
  }

  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 10000);
    let places: MapPlace[] = [];
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(q)}&format=json&limit=6&addressdetails=0`,
        {
          signal: ctrl.signal,
          headers: {
            // Nominatim requires an identifying UA
            "User-Agent": "CoolkidOS/1.0 (educational browser-OS demo)",
            "Accept-Language": "en",
          },
        }
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as {
        display_name: string;
        lat: string;
        lon: string;
        boundingbox?: string[];
      }[];
      places = data.map((d) => {
        const short = d.display_name.split(",").slice(0, 3).join(", ");
        const bb = (d.boundingbox ?? []).map(Number);
        return {
          name: short,
          lat: Number(d.lat),
          lon: Number(d.lon),
          bbox: bb.length === 4 ? ([bb[0], bb[1], bb[2], bb[3]] as [number, number, number, number]) : undefined,
        };
      });
    } finally {
      clearTimeout(timer);
    }
    return NextResponse.json({ ok: true, places });
  } catch (err) {
    const message = err instanceof Error ? err.message : "search failed";
    return NextResponse.json({ ok: false, error: message.slice(0, 200) }, { status: 502 });
  }
}
