import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/* ------------------------------------------------------------------ */
/* WMO weather code -> short description (used to label conditions)   */
/* ------------------------------------------------------------------ */

const WMO_DESC: Record<number, string> = {
  0: "Clear sky",
  1: "Mainly clear",
  2: "Partly cloudy",
  3: "Overcast",
  45: "Fog",
  48: "Rime fog",
  51: "Light drizzle",
  53: "Drizzle",
  55: "Dense drizzle",
  56: "Freezing drizzle",
  57: "Freezing drizzle",
  61: "Slight rain",
  63: "Rain",
  65: "Heavy rain",
  66: "Freezing rain",
  67: "Freezing rain",
  71: "Slight snow",
  73: "Snow",
  75: "Heavy snow",
  77: "Snow grains",
  80: "Rain showers",
  81: "Rain showers",
  82: "Violent showers",
  85: "Snow showers",
  86: "Snow showers",
  95: "Thunderstorm",
  96: "Thunderstorm, hail",
  99: "Thunderstorm, hail",
};

export interface WeatherResp {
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

async function tryOpenMeteo(q: string | null, lat: string | null, lon: string | null) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 12000);
  try {
    let latNum: number;
    let lonNum: number;
    let place: WeatherResp["place"];

    if (lat && lon) {
      latNum = Number(lat);
      lonNum = Number(lon);
      place = { name: `${latNum.toFixed(2)}, ${lonNum.toFixed(2)}`, country: "" };
    } else if (q) {
      const gres = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=1&language=en&format=json`,
        { signal: ctrl.signal }
      );
      if (!gres.ok) throw new Error(`geocode HTTP ${gres.status}`);
      const gdata = (await gres.json()) as {
        results?: { name: string; country: string; admin1?: string; latitude: number; longitude: number }[];
      };
      const hit = gdata.results?.[0];
      if (!hit) throw new Error(`no place named "${q}"`);
      place = { name: hit.name, region: hit.admin1, country: hit.country };
      latNum = hit.latitude;
      lonNum = hit.longitude;
    } else {
      throw new Error("missing q or lat/lon");
    }

    const furl =
      `https://api.open-meteo.com/v1/forecast?latitude=${latNum}&longitude=${lonNum}` +
      `&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,is_day` +
      `&hourly=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min` +
      `&timezone=auto&forecast_days=7`;
    const res = await fetch(furl, { signal: ctrl.signal });
    if (!res.ok) throw new Error(`forecast HTTP ${res.status}`);
    const f = (await res.json()) as {
      current: {
        temperature_2m: number;
        relative_humidity_2m: number;
        apparent_temperature: number;
        weather_code: number;
        wind_speed_10m: number;
        is_day: number;
        time: string;
      };
      hourly: { time: string[]; temperature_2m: number[]; weather_code: number[] };
      daily: {
        time: string[];
        weather_code: number[];
        temperature_2m_max: number[];
        temperature_2m_min: number[];
      };
    };

    let start = f.hourly.time.findIndex((t) => t >= f.current.time);
    if (start < 0) start = 0;
    const hours = Array.from({ length: 24 }, (_, i) => {
      const idx = start + i;
      return {
        time: f.hourly.time[idx] ?? "",
        temp: f.hourly.temperature_2m[idx] ?? 0,
        code: f.hourly.weather_code[idx] ?? 0,
      };
    });

    const daily = f.daily.time.map((t, i) => ({
      date: t,
      code: f.daily.weather_code[i] ?? 0,
      max: f.daily.temperature_2m_max[i] ?? 0,
      min: f.daily.temperature_2m_min[i] ?? 0,
    }));

    const out: WeatherResp = {
      place,
      current: {
        temp: Math.round(f.current.temperature_2m),
        feels: Math.round(f.current.apparent_temperature),
        humidity: f.current.relative_humidity_2m,
        wind: Math.round(f.current.wind_speed_10m),
        code: f.current.weather_code,
        desc: WMO_DESC[f.current.weather_code] ?? "Mixed",
        isDay: f.current.is_day === 1,
      },
      hours,
      daily,
      source: "open-meteo",
    };
    return out;
  } finally {
    clearTimeout(timer);
  }
}

async function tryWttr(q: string | null, lat: string | null, lon: string | null) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 15000);
  try {
    const where = q ? encodeURIComponent(q) : `~${lat},${lon}`;
    const res = await fetch(`https://wttr.in/${where}?format=j1`, {
      signal: ctrl.signal,
      headers: { "User-Agent": "curl/8.0" },
    });
    if (!res.ok) throw new Error(`wttr HTTP ${res.status}`);
    const d = (await res.json()) as {
      current_condition: {
        temp_C: string;
        FeelsLikeC: string;
        humidity: string;
        windspeedKmph: string;
        weatherDesc: { value: string }[];
        weatherCode: string;
      }[];
      weather: {
        date: string;
        maxtempC: string;
        mintempC: string;
        hourly: { time: string; tempC: string; weatherCode: string }[];
      }[];
    };

    const cc = d.current_condition[0];
    const curCode = Number(cc.weatherCode) || 0;

    // wttr gives 3h steps; flatten upcoming 8 slots
    const hours: WeatherResp["hours"] = [];
    for (const day of d.weather) {
      for (const h of day.hourly) {
        hours.push({
          time: `${day.date} ${String(Number(h.time) / 100).padStart(2, "0")}:00`,
          temp: Number(h.tempC),
          code: Number(h.weatherCode) || 0,
        });
      }
    }

    const daily = d.weather.map((w) => ({
      date: w.date,
      code: Number(w.hourly[4]?.weatherCode) || 0,
      max: Math.round(Number(w.maxtempC)),
      min: Math.round(Number(w.mintempC)),
    }));

    const out: WeatherResp = {
      place: { name: q ?? `${lat}, ${lon}`, country: "" },
      current: {
        temp: Number(cc.temp_C),
        feels: Number(cc.FeelsLikeC),
        humidity: Number(cc.humidity),
        wind: Number(cc.windspeedKmph),
        code: curCode,
        desc: cc.weatherDesc?.[0]?.value ?? "Mixed",
        isDay: true,
      },
      hours: hours.slice(0, 24),
      daily,
      source: "wttr.in",
    };
    return out;
  } finally {
    clearTimeout(timer);
  }
}

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q")?.trim() ?? null;
  const lat = req.nextUrl.searchParams.get("lat");
  const lon = req.nextUrl.searchParams.get("lon");

  if (!q && !(lat && lon)) {
    return NextResponse.json({ ok: false, error: "missing q or lat/lon" }, { status: 400 });
  }

  try {
    try {
      const out = await tryOpenMeteo(q, lat, lon);
      return NextResponse.json({ ok: true, ...out });
    } catch (primaryErr) {
      // open-meteo daily quota / network hiccup — fall back to wttr.in
      const out = await tryWttr(q, lat, lon);
      return NextResponse.json({ ok: true, ...out });
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : "weather lookup failed";
    return NextResponse.json({ ok: false, error: message.slice(0, 200) }, { status: 502 });
  }
}
