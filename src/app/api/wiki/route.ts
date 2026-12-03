import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const UA =
  "CoolkidOS/1.0 (https://github.com/Coolkidreal102/Coolkid-OS; educational browser-OS demo) node-fetch";

export interface WikiSearchHit {
  title: string;
  snippet: string;
}

export interface WikiArticle {
  title: string;
  extract: string;
  thumb?: string;
}

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q")?.trim();
  const title = req.nextUrl.searchParams.get("title")?.trim();

  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 12000);
    try {
      if (title) {
        /* full article (plaintext, with == headings ==) */
        const res = await fetch(
          `https://en.wikipedia.org/w/api.php?action=query&prop=extracts|pageimages&explaintext=1&piprop=original&redirects=1&titles=${encodeURIComponent(title)}&format=json`,
          { signal: ctrl.signal, headers: { "User-Agent": UA } }
        );
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as {
          query?: {
            pages?: Record<
              string,
              { title: string; extract?: string; original?: { source?: string } }
            >;
          };
        };
        const page = Object.values(data.query?.pages ?? {})[0];
        if (!page || !page.extract || page.extract.startsWith("may refer to")) {
          throw new Error("article not found");
        }
        const article: WikiArticle = {
          title: page.title,
          extract: page.extract.slice(0, 30000),
          thumb: page.original?.source,
        };
        return NextResponse.json({ ok: true, article });
      }

      if (q) {
        /* search */
        const res = await fetch(
          `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(q)}&srlimit=10&format=json`,
          { signal: ctrl.signal, headers: { "User-Agent": UA } }
        );
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as {
          query?: { search?: { title: string; snippet: string }[] };
        };
        const hits: WikiSearchHit[] = (data.query?.search ?? []).map((s) => ({
          title: s.title,
          // strip HTML highlight tags from snippets
          snippet: s.snippet.replace(/<[^>]+>/g, "").slice(0, 160),
        }));
        return NextResponse.json({ ok: true, hits });
      }

      return NextResponse.json({ ok: false, error: "missing q or title" }, { status: 400 });
    } finally {
      clearTimeout(timer);
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : "wiki lookup failed";
    return NextResponse.json({ ok: false, error: message.slice(0, 200) }, { status: 502 });
  }
}
