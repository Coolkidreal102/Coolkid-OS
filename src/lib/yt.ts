/* YouTube data helpers shared by the yt API routes.
 *
 * Search and trending come from YouTube's InnerTube JSON API — the same
 * public endpoint youtube.com itself calls from the browser. Unlike scraping
 * the HTML results page (which YouTube bot-gates for datacenter IPs), the
 * JSON API works from any server IP, including Vercel deployments. The HTML
 * scraper is kept as a fallback for residential IPs.
 */

export interface YTVideo {
  videoId: string;
  title: string;
  channel: string;
  views?: string;
  length?: string;
  live: boolean;
  thumb: string;
}

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";

/* public web-client key that youtube.com itself ships to every visitor */
const IT_KEY = "AIzaSyAO_FJ2SlqU8Q4STEHLGCilx_Ytv_7N";
const IT_CLIENT = {
  clientName: "WEB",
  clientVersion: "2.20240101.00.00",
  hl: "en",
  gl: "US",
};

type Node = Record<string, unknown>;

function runsText(runs: unknown): string {
  const r = (runs as { runs?: { text?: string }[] } | undefined)?.runs;
  return r?.[0]?.text ?? "";
}

function toVideo(v: Node): YTVideo | null {
  const videoId = v.videoId as string | undefined;
  const title = runsText(v.title) || runsText(v.headline);
  if (!videoId || !title) return null;
  const channel =
    runsText(v.ownerText) || runsText(v.longBylineText) || runsText(v.shortBylineText);
  const views =
    (v.viewCountText as { simpleText?: string } | undefined)?.simpleText ??
    (v.shortViewCountText as { simpleText?: string } | undefined)?.simpleText;
  const length = (v.lengthText as { simpleText?: string } | undefined)?.simpleText;
  const badges = (v.badges as { metadataBadgeRenderer?: { label?: string } }[] | undefined) ?? [];
  const live = !length || badges.some((b) => b?.metadataBadgeRenderer?.label === "LIVE");
  return {
    videoId,
    title,
    channel,
    views,
    length,
    live,
    thumb: `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`,
  };
}

/* walk any InnerTube/ytInitialData payload and pull out video entries
   (videoRenderer for search results, gridVideoRenderer for grids) */
function collectVideos(data: unknown, limit: number): YTVideo[] {
  const found: Node[] = [];
  const walk = (o: unknown) => {
    if (found.length >= limit) return;
    if (Array.isArray(o)) {
      o.forEach(walk);
      return;
    }
    if (o && typeof o === "object") {
      const obj = o as Node;
      if (obj.videoRenderer) found.push(obj.videoRenderer as Node);
      else if (obj.gridVideoRenderer) found.push(obj.gridVideoRenderer as Node);
      for (const v of Object.values(obj)) walk(v);
    }
  };
  walk(data);
  const out: YTVideo[] = [];
  for (const v of found) {
    const vid = toVideo(v);
    if (vid) out.push(vid);
    if (out.length >= limit) break;
  }
  return out;
}

export async function innerTube(
  endpoint: "search" | "browse",
  body: Record<string, unknown>
): Promise<YTVideo[]> {
  const res = await fetch(
    `https://www.youtube.com/youtubei/v1/${endpoint}?key=${IT_KEY}&prettyPrint=false`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "User-Agent": UA,
        Origin: "https://www.youtube.com",
        Referer: "https://www.youtube.com/",
        "Accept-Language": "en-US,en;q=0.9",
      },
      body: JSON.stringify({ context: { client: IT_CLIENT }, ...body }),
      signal: AbortSignal.timeout(12000),
    }
  );
  if (!res.ok) throw new Error(`InnerTube HTTP ${res.status}`);
  const data = (await res.json()) as unknown;
  const out = collectVideos(data, 24);
  if (!out.length) throw new Error("InnerTube returned no videos");
  return out;
}

/* fallback: parse the classic results page (ytInitialData in HTML) */
export function parseResultsHtml(html: string): YTVideo[] {
  const m = /ytInitialData\s*=\s*(\{[\s\S]*?\});<\/script>/.exec(html);
  if (!m) return [];
  try {
    return collectVideos(JSON.parse(m[1]) as unknown, 24);
  } catch {
    return [];
  }
}

export async function fetchResultsPage(q: string): Promise<YTVideo[]> {
  const res = await fetch(
    `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}&hl=en&gl=US`,
    {
      headers: { "User-Agent": UA, "Accept-Language": "en-US,en;q=0.9" },
      signal: AbortSignal.timeout(12000),
    }
  );
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const html = (await res.text()).slice(0, 4_000_000);
  return parseResultsHtml(html);
}

/* small in-memory cache so repeated calls are polite to YouTube */
const CACHE_TTL = 5 * 60 * 1000;
const cache = new Map<string, { at: number; data: YTVideo[] }>();

export function getCached(key: string): YTVideo[] | null {
  const hit = cache.get(key);
  return hit && Date.now() - hit.at < CACHE_TTL ? hit.data : null;
}

export function setCached(key: string, data: YTVideo[]): void {
  cache.set(key, { at: Date.now(), data });
}
