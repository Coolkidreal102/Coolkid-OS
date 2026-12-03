"use client";

import { useCallback, useState } from "react";
import {
  Search as SearchIcon,
  BookOpen,
  Loader2,
  ChevronLeft,
  AlertTriangle,
  ListOrdered,
  ExternalLink,
} from "lucide-react";
import { sounds } from "@/lib/sound";
import { cn } from "@/lib/utils";

interface WikiHit {
  title: string;
  snippet: string;
}

interface WikiArticle {
  title: string;
  extract: string;
  thumb?: string;
}

const STARTERS = ["Dinosaur", "Solar System", "Cricket", "Taj Mahal", "Black hole", "Anime"];

/** split the plaintext extract into sections at == headings == */
function sectionsOf(extract: string) {
  const parts = extract.split(/\n==+ ([^=]+?) ==+\n/);
  // parts = [intro, heading1, body1, heading2, body2...]
  const out: { heading: string | null; text: string }[] = [];
  if (parts[0]?.trim()) out.push({ heading: null, text: parts[0].trim() });
  for (let i = 1; i < parts.length; i += 2) {
    out.push({ heading: parts[i].trim(), text: (parts[i + 1] ?? "").trim() });
  }
  return out;
}

export function WikipediaApp() {
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<WikiHit[]>([]);
  const [article, setArticle] = useState<WikiArticle | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeHeading, setActiveHeading] = useState<string | null>(null);

  const search = useCallback(async (q: string) => {
    const term = q.trim();
    if (!term) return;
    setLoading(true);
    setError(null);
    setArticle(null);
    sounds.click();
    try {
      const res = await fetch(`/api/wiki?q=${encodeURIComponent(term)}`);
      const data = (await res.json()) as { ok: boolean; hits?: WikiHit[]; error?: string };
      if (!data.ok || !data.hits?.length) {
        throw new Error(data.error || "No articles matched that search");
      }
      setHits(data.hits);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Search failed");
      setHits([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const openArticle = useCallback(async (title: string) => {
    setLoading(true);
    setError(null);
    setHits([]);
    sounds.open();
    try {
      const res = await fetch(`/api/wiki?title=${encodeURIComponent(title)}`);
      const data = (await res.json()) as { ok: boolean; article?: WikiArticle; error?: string };
      if (!data.ok || !data.article) throw new Error(data.error || "Could not open that article");
      setArticle(data.article);
      setActiveHeading(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not open that article");
    } finally {
      setLoading(false);
    }
  }, []);

  const sections = article ? sectionsOf(article.extract) : [];

  return (
    <div className="flex h-full min-h-0 flex-col bg-[#101014] text-zinc-100">
      {/* toolbar */}
      <div className="flex shrink-0 items-center gap-3 border-b border-white/10 px-4 py-3">
        {article ? (
          <button
            onClick={() => {
              sounds.click();
              setArticle(null);
            }}
            className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-[12px] font-medium transition hover:bg-white/20"
          >
            <ChevronLeft size={14} /> Back
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <span className="grid size-7 place-items-center rounded-lg bg-gradient-to-br from-zinc-300 to-zinc-500">
              <BookOpen size={14} className="text-zinc-900" />
            </span>
            <span className="text-[15px] font-bold tracking-tight">Wikipedia</span>
          </div>
        )}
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
            placeholder="Search 6,900,000+ articles"
            aria-label="Search Wikipedia"
            className="min-w-0 flex-1 rounded-l-full border border-white/15 bg-black/40 px-4 py-2 text-[13px] outline-none transition focus:border-white/40 placeholder:text-zinc-500"
          />
          <button
            type="submit"
            aria-label="Search Wikipedia"
            className="grid size-9 place-items-center rounded-r-full border border-l-0 border-white/15 bg-white/10 transition hover:bg-white/20"
          >
            <SearchIcon size={14} />
          </button>
        </form>
      </div>

      {/* body */}
      <div className="min-h-0 flex-1 overflow-y-auto">
        {loading && (
          <div className="flex h-full flex-col items-center justify-center gap-3 text-zinc-400">
            <Loader2 size={26} className="animate-spin text-zinc-300" />
            <p className="text-[13px]">Talking to Wikipedia…</p>
          </div>
        )}

        {error && !loading && (
          <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
            <AlertTriangle size={26} className="text-amber-400" />
            <p className="text-[13px] text-zinc-300">{error}</p>
            <button
              onClick={() => void search(query)}
              className="rounded-full bg-white/10 px-4 py-1.5 text-[12px] font-medium transition hover:bg-white/20"
            >
              Try again
            </button>
          </div>
        )}

        {!loading && !article && !error && hits.length === 0 && (
          <div className="flex h-full flex-col items-center justify-center gap-4">
            <span className="grid size-16 place-items-center rounded-2xl bg-white/5">
              <BookOpen size={24} className="text-zinc-300" />
            </span>
            <p className="text-[13px] text-zinc-400">
              The whole encyclopedia, live from Wikipedia.
            </p>
            <div className="flex max-w-md flex-wrap justify-center gap-2">
              {STARTERS.map((s) => (
                <button
                  key={s}
                  onClick={() => {
                    setQuery(s);
                    void search(s);
                  }}
                  className="rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-[12px] text-zinc-300 transition hover:border-white/30 hover:bg-white/10"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {!loading && hits.length > 0 && (
          <div className="space-y-2 p-4">
            <p className="px-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
              {hits.length} matches
            </p>
            {hits.map((h) => (
              <button
                key={h.title}
                onClick={() => void openArticle(h.title)}
                className="block w-full rounded-xl border border-white/5 bg-white/[0.03] p-3.5 text-left transition hover:border-white/20 hover:bg-white/[0.06]"
              >
                <p className="text-[13px] font-semibold">{h.title}</p>
                <p className="mt-1 line-clamp-2 text-[12px] leading-relaxed text-zinc-400">
                  {h.snippet}…
                </p>
              </button>
            ))}
          </div>
        )}

        {!loading && article && (
          <div className="mx-auto max-w-2xl p-5">
            <div className="flex items-start gap-4">
              <div className="min-w-0 flex-1">
                <h1 className="text-xl font-bold leading-tight">{article.title}</h1>
                <p className="mt-1 text-[11px] text-zinc-500">From Wikipedia, the free encyclopedia</p>
              </div>
              {article.thumb && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={article.thumb}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="size-20 shrink-0 rounded-xl border border-white/10 object-cover"
                />
              )}
            </div>

            {sections.length > 1 && (
              <div className="mt-4 rounded-xl border border-white/10 bg-white/[0.03] p-3">
                <p className="mb-2 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                  <ListOrdered size={12} /> Contents
                </p>
                <div className="flex flex-wrap gap-x-4 gap-y-1">
                  {sections
                    .filter((s) => s.heading)
                    .map((s) => (
                      <button
                        key={s.heading}
                        onClick={() => {
                          sounds.click();
                          setActiveHeading(s.heading);
                          document.getElementById(`wk-${s.heading}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
                        }}
                        className={cn(
                          "text-left text-[12px] transition hover:underline",
                          activeHeading === s.heading
                            ? "text-[var(--accent)]"
                            : "text-zinc-400"
                        )}
                      >
                        {s.heading}
                      </button>
                    ))}
                </div>
              </div>
            )}

            <div className="mt-4 space-y-4">
              {sections.map((s, i) => (
                <section key={i}>
                  {s.heading && (
                    <h2
                      id={`wk-${s.heading}`}
                      className="mb-1.5 scroll-mt-4 border-b border-white/10 pb-1 text-[15px] font-semibold"
                    >
                      {s.heading}
                    </h2>
                  )}
                  <p className="whitespace-pre-line text-[13px] leading-relaxed text-zinc-300">
                    {s.text}
                  </p>
                </section>
              ))}
            </div>

            <a
              href={`https://en.wikipedia.org/wiki/${encodeURIComponent(article.title)}`}
              target="_blank"
              rel="noreferrer"
              className="mt-6 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-[12px] font-medium text-zinc-300 transition hover:border-white/30 hover:bg-white/10"
            >
              See on wikipedia.org <ExternalLink size={12} />
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
