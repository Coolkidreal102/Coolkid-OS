import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";

export interface YTVideo {
  videoId: string;
  title: string;
  channel: string;
  views?: string;
  length?: string;
  live: boolean;
  thumb: string;
}

/* small in-memory cache so repeated searches are polite to YouTube */
const CACHE_TTL = 5 * 60 * 1000;
const cache = new Map<string, { at: number; data: YTVideo[] }>();

function parseResults(html: string): YTVideo[] {
  const m = /ytInitialData\s*=\s*(\{[\s\S]*?\});<\/script>/.exec(html);
  if (!m) return [];
  let data: unknown;
  try {
    data = JSON.parse(m[1]);
  } catch {
    return [];
  }

  const found: Record<string, unknown>[] = [];
  const walk = (o: unknown) => {
    if (Array.isArray(o)) {
      o.forEach(walk);
      return;
    }
    if (o && typeof o === "object") {
      const obj = o as Record<string, unknown>;
      if (obj.videoRenderer) found.push(obj.videoRenderer as Record<string, unknown>);
      for (const v of Object.values(obj)) walk(v);
    }
  };
  walk(data);

  const out: YTVideo[] = [];
  for (const v of found) {
    const videoId = v.videoId as string;
    if (!videoId) continue;
    const title =
      (v.title as { runs?: { text?: string }[] })?.runs?.[0]?.text ?? "";
    const channel =
      (v.ownerText as { runs?: { text?: string }[] })?.runs?.[0]?.text ?? "";
    const views = (v.viewCountText as { simpleText?: string })?.simpleText;
    const length = (v.lengthText as { simpleText?: string })?.simpleText;
    const badges = v.badges as { metadataBadgeRenderer?: { label?: string } }[] | undefined;
    const live =
      !length || (badges ?? []).some((b) => b?.metadataBadgeRenderer?.label === "LIVE");
    if (!title) continue;
    out.push({
      videoId,
      title,
      channel,
      views,
      length,
      live,
      thumb: `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`,
    });
    if (out.length >= 24) break;
  }
  return out;
}

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q")?.trim();
  if (!q) {
    return NextResponse.json({ ok: false, error: "missing q" }, { status: 400 });
  }

  const key = q.toLowerCase();
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_TTL) {
    return NextResponse.json({ ok: true, results: hit.data });
  }

  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 12000);
    let results: YTVideo[] = [];
    try {
      const res = await fetch(
        `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}&hl=en&gl=US`,
        {
          signal: ctrl.signal,
          redirect: "follow",
          headers: {
            "User-Agent": UA,
            "Accept-Language": "en-US,en;q=0.9",
          },
        }
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const html = (await res.text()).slice(0, 4_000_000);
      results = parseResults(html);
    } finally {
      clearTimeout(timer);
    }

    if (results.length === 0) throw new Error("no results parsed");

    cache.set(key, { at: Date.now(), data: results });
    return NextResponse.json({ ok: true, results });
  } catch (err) {
    const message = err instanceof Error ? err.message : "search failed";
    return NextResponse.json({ ok: false, error: message.slice(0, 200) }, { status: 502 });
  }
}
