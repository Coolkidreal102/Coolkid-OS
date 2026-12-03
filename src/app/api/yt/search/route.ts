import { NextRequest, NextResponse } from "next/server";
import {
  fetchResultsPage,
  getCached,
  innerTube,
  setCached,
  type YTVideo,
} from "@/lib/yt";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q")?.trim();
  if (!q) {
    return NextResponse.json({ ok: false, error: "missing q" }, { status: 400 });
  }

  const key = `q:${q.toLowerCase()}`;
  const hit = getCached(key);
  if (hit) {
    return NextResponse.json({ ok: true, results: hit });
  }

  const problems: string[] = [];

  /* primary: YouTube's own JSON API — works from any server IP (Vercel too) */
  let results: YTVideo[] = [];
  try {
    results = await innerTube("search", { query: q });
  } catch (err) {
    problems.push(err instanceof Error ? err.message : "innertube failed");
  }

  /* fallback: scrape the HTML results page (works from residential IPs) */
  if (!results.length) {
    try {
      results = await fetchResultsPage(q);
    } catch (err) {
      problems.push(err instanceof Error ? err.message : "scrape failed");
    }
  }

  if (!results.length) {
    return NextResponse.json(
      { ok: false, error: problems.join("; ").slice(0, 200) || "no results" },
      { status: 502 }
    );
  }

  setCached(key, results);
  return NextResponse.json({ ok: true, results });
}
