import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export interface SearchResultItem {
  title: string;
  url: string;
  snippet: string;
  host: string;
}

function decodeEntities(s: string): string {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));
}

function stripTags(s: string): string {
  return decodeEntities(s.replace(/<[^>]+>/g, "")).replace(/\s+/g, " ").trim();
}

async function fetchWithTimeout(url: string, ms: number, init?: RequestInit) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    return await fetch(url, { ...init, signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
}

/* Suggestion endpoint for the omnibox — Google suggest first */
async function suggestions(q: string) {
  try {
    const res = await fetchWithTimeout(
      `https://suggestqueries.google.com/complete/search?client=firefox&q=${encodeURIComponent(q)}`,
      4000,
      {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
        },
      }
    );
    const data = (await res.json()) as unknown;
    if (Array.isArray(data) && Array.isArray(data[1])) {
      return (data[1] as unknown[]).filter((s): s is string => typeof s === "string").slice(0, 6);
    }
  } catch {
    /* fall through to ddg */
  }
  try {
    const res = await fetchWithTimeout(
      `https://duckduckgo.com/ac/?q=${encodeURIComponent(q)}&type=list`,
      4000,
      { headers: { "User-Agent": "Mozilla/5.0" } }
    );
    const data = (await res.json()) as unknown;
    if (Array.isArray(data)) {
      const flat: string[] = [];
      for (const item of data) {
        if (typeof item === "string") flat.push(item);
        else if (item && typeof item === "object" && "phrase" in (item as Record<string, unknown>)) {
          const p = (item as Record<string, unknown>).phrase;
          if (typeof p === "string") flat.push(p);
        }
      }
      return flat.slice(0, 6);
    }
  } catch {
    /* ignore */
  }
  return [];
}

async function sdkWebSearch(q: string, num: number): Promise<SearchResultItem[]> {
  const mod = (await import("z-ai-web-dev-sdk")).default;
  const zai = await mod.create();
  const results = await zai.functions.invoke("web_search", { query: q, num });
  if (!Array.isArray(results)) return [];
  return results
    .filter((r) => r && r.url)
    .slice(0, num)
    .map((r) => ({
      title: stripTags(r.name || r.url).slice(0, 110),
      url: r.url,
      snippet: stripTags(r.snippet || "").slice(0, 260),
      host: r.host_name || (() => { try { return new URL(r.url).hostname; } catch { return ""; } })(),
    }));
}

async function ddgSearch(q: string, num: number): Promise<SearchResultItem[]> {
  const res = await fetchWithTimeout(
    `https://html.duckduckgo.com/html/?q=${encodeURIComponent(q)}`,
    9000,
    {
      method: "GET",
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
        Accept: "text/html",
        "Accept-Language": "en-US,en;q=0.9",
      },
    }
  );
  const html = await res.text();

  const anchors = [...html.matchAll(/<a[^>]+class="result__a"[^>]*>[\s\S]*?<\/a>/gi)];
  const snippets = [...html.matchAll(/<a[^>]+class="result__snippet"[^>]*>[\s\S]*?<\/a>/gi)];

  const items: SearchResultItem[] = [];
  for (const m of anchors) {
    const block = m[0];
    const href = block.match(/href="([^"]+)"/)?.[1] ?? "";
    const inner = block.match(/>([\s\S]*?)<\/a>/i)?.[1] ?? "";
    let target = href;
    try {
      if (href.includes("uddg=")) {
        const u = new URL(href, "https://duckduckgo.com");
        target = u.searchParams.get("uddg") ?? href;
      }
    } catch {
      /* keep href */
    }
    if (!/^https?:/i.test(target)) continue;
    const host = (() => { try { return new URL(target).hostname; } catch { return ""; } })();
    items.push({
      title: stripTags(inner).slice(0, 110),
      url: target,
      snippet: "",
      host,
    });
    if (items.length >= num) break;
  }
  // pair snippets in order
  snippets.slice(0, items.length).forEach((sm, i) => {
    const inner = sm[0].match(/>([\s\S]*?)<\/a>/i)?.[1] ?? "";
    items[i].snippet = stripTags(inner).slice(0, 260);
  });
  return items;
}

/* Google engine — the basic no-JS results page (gbv=1) parses cleanly */
const GOOGLE_SKIP = /(^|\.)(google\.[a-z.]+|blogger\.com|youtube\.com|gstatic\.com|googleusercontent\.com)$/i;

async function googleSearch(q: string, num: number): Promise<SearchResultItem[]> {
  const res = await fetchWithTimeout(
    `https://www.google.com/search?q=${encodeURIComponent(q)}&num=${num + 10}&hl=en&gl=us&gbv=1`,
    9000,
    {
      method: "GET",
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml",
        "Accept-Language": "en-US,en;q=0.9",
        Cookie: "CONSENT=YES+cb.20240101-01-p0.en+FX+000",
      },
    }
  );
  if (res.status === 429 || res.status === 403) throw new Error(`google HTTP ${res.status}`);
  const html = await res.text();
  if (/unusual traffic|g-recaptcha|captcha-form/i.test(html)) {
    throw new Error("google bot-check");
  }

  const items: SearchResultItem[] = [];
  const seen = new Set<string>();
  const anchors = [
    ...html.matchAll(/<a[^>]+href="(https?:\/\/[^"&]+)"[^>]*>([\s\S]*?)<\/a>/gi),
  ];
  for (const a of anchors) {
    let target = a[1];
    try {
      if (target.includes("/url?q=")) {
        const u = new URL(target, "https://www.google.com");
        target = u.searchParams.get("q") ?? "";
      }
      const host = new URL(target).hostname.replace(/^www\./, "");
      if (GOOGLE_SKIP.test(host)) continue;
      if (seen.has(target)) continue;
      seen.add(target);
      const title = stripTags(a[2]).slice(0, 110);
      if (!title) continue;
      items.push({ title, url: target, snippet: "", host });
      if (items.length >= num) break;
    } catch {
      /* skip malformed */
    }
  }
  return items;
}

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q")?.trim();
  const mode = req.nextUrl.searchParams.get("mode");

  if (mode === "suggest") {
    if (!q) return NextResponse.json({ ok: true, suggestions: [] });
    return NextResponse.json({ ok: true, suggestions: await suggestions(q) });
  }

  if (!q) {
    return NextResponse.json({ ok: false, error: "missing query" }, { status: 400 });
  }

  const num = Math.min(Math.max(Number(req.nextUrl.searchParams.get("num") ?? 10), 1), 15);

  let results: SearchResultItem[] = [];
  let engine = "google";

  try {
    results = await googleSearch(q, num);
  } catch {
    engine = "google-lite";
  }

  if (results.length === 0) {
    try {
      results = await sdkWebSearch(q, num);
      engine = "google-lite";
    } catch {
      engine = "ddg";
    }
  }

  if (results.length === 0) {
    try {
      results = await ddgSearch(q, num);
      engine = "ddg";
    } catch {
      engine = "none";
    }
  }

  return NextResponse.json({ ok: true, engine, query: q, results });
}
