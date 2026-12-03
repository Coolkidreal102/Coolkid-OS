import { NextResponse } from "next/server";
import { getCached, innerTube, setCached } from "@/lib/yt";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/* real YouTube trending feed so the app opens with live content */
export async function GET() {
  const key = "trending";
  const hit = getCached(key);
  if (hit) {
    return NextResponse.json({ ok: true, results: hit });
  }

  try {
    const results = await innerTube("browse", { browseId: "FEtrending" });
    setCached(key, results);
    return NextResponse.json({ ok: true, results });
  } catch (err) {
    const message = err instanceof Error ? err.message : "trending failed";
    return NextResponse.json({ ok: false, error: message.slice(0, 200) }, { status: 502 });
  }
}
