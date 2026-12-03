"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  RotateCw,
  House,
  Plus,
  X,
  MoreVertical,
  Search as SearchIcon,
  Lock,
  Globe,
  Star,
  Trash2,
  Clock,
} from "lucide-react";
import { useBrowserStore, useWindowStore, useToastStore } from "@/lib/stores";
import { sounds } from "@/lib/sound";
import { cn } from "@/lib/utils";
import { takePendingBrowse } from "@/lib/handoff";
import {
  NewTabPage,
  SearchResultsPage,
  ErrorPage,
  LoadingPage,
  Favicon,
  type WebResult,
} from "./browser-pages";

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

interface PageEntry {
  kind: "newtab" | "search" | "page";
  url: string;
  title: string;
  html?: string;
  results?: WebResult[];
  query?: string;
  engine?: string;
}

interface Tab {
  id: string;
  entries: PageEntry[];
  idx: number;
  loading: boolean;
  error?: string;
}

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

function looksLikeUrl(input: string): boolean {
  const t = input.trim();
  if (/^https?:\/\//i.test(t)) return true;
  if (/^localhost(:\d+)?(\/|$)/i.test(t)) return true;
  if (/\s/.test(t)) return false;
  // host.tld style
  if (/^[a-z0-9-]+(\.[a-z0-9-]+)+(:\d+)?(\/.*)?$/i.test(t)) return true;
  return false;
}

function normalizeUrl(input: string): string {
  const t = input.trim();
  if (/^https?:\/\//i.test(t)) return t;
  return `https://${t}`;
}

let tabSeq = 0;
const newTabId = () => `tab-${Date.now()}-${++tabSeq}`;

const NEWTAB: PageEntry = { kind: "newtab", url: "about:newtab", title: "New Tab" };

/* ------------------------------------------------------------------ */
/* Omnibox                                                             */
/* ------------------------------------------------------------------ */

interface OmniboxProps {
  value: string;
  onGo: (input: string) => void;
  isSearch: boolean;
}

function Omnibox({ value, onGo, isSearch }: OmniboxProps) {
  const [text, setText] = useState(value);
  const [remote, setRemote] = useState<string[]>([]);
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const history = useBrowserStore((st) => st.history);

  useEffect(() => {
    setText(value);
  }, [value]);

  /* remote suggestions (best-effort, may be empty when unreachable) */
  useEffect(() => {
    if (!focused || text.trim().length < 2 || text === value) {
      setRemote([]);
      return;
    }
    const t = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/browser/search?mode=suggest&q=${encodeURIComponent(text)}`
        );
        const data = (await res.json()) as { suggestions?: string[] };
        setRemote(data.suggestions ?? []);
      } catch {
        setRemote([]);
      }
    }, 220);
    return () => clearTimeout(t);
  }, [text, focused, value]);

  /* local history suggestions */
  const local = text.trim().length > 1
    ? history
        .filter(
          (h) =>
            h.url.toLowerCase().includes(text.trim().toLowerCase()) ||
            h.title.toLowerCase().includes(text.trim().toLowerCase())
        )
        .slice(0, 3)
        .map((h) => h.url)
    : [];

  const suggestions = [...new Set([...remote, ...local])].slice(0, 6);

  const submit = (v: string) => {
    inputRef.current?.blur();
    onGo(v);
  };

  return (
    <div className="relative min-w-0 flex-1">
      <form
        className={cn(
          "flex h-8 items-center gap-2 rounded-full border px-3 transition",
          focused
            ? "border-[var(--accent)] bg-white shadow-inner dark:bg-white/10"
            : "border-black/10 bg-black/5 dark:border-white/10 dark:bg-white/10"
        )}
        onSubmit={(e) => {
          e.preventDefault();
          submit(text);
        }}
      >
        {isSearch ? (
          <SearchIcon size={13} className="shrink-0 text-zinc-400" />
        ) : (
          <Lock size={12} className="shrink-0 text-emerald-500" />
        )}
        <input
          ref={inputRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onFocus={(e) => {
            setFocused(true);
            e.currentTarget.select();
          }}
          onBlur={() => {
            setFocused(false);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              setText(value);
              inputRef.current?.blur();
            } else if (e.key === "ArrowDown" && suggestions[0]) {
              setText(suggestions[0]);
              e.preventDefault();
            }
          }}
          placeholder="Search the web or type a URL"
          aria-label="Address and search bar"
          className="w-full min-w-0 bg-transparent text-[13px] text-zinc-800 outline-none placeholder:text-zinc-400 dark:text-zinc-100"
          spellCheck={false}
        />
        {text && (
          <button
            type="button"
            aria-label="Clear"
            className="shrink-0 rounded-full p-0.5 text-zinc-400 hover:bg-black/10 dark:hover:bg-white/10"
            onClick={() => {
              setText("");
              inputRef.current?.focus();
            }}
          >
            <X size={11} />
          </button>
        )}
      </form>

      {focused && suggestions.length > 0 && (
        <div className="absolute left-0 right-0 top-9 z-50 overflow-hidden rounded-xl border border-black/10 bg-white shadow-2xl dark:border-white/10 dark:bg-[#1c1c22]">
          {suggestions.map((s) => (
            <button
              key={s}
              type="button"
              className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-[13px] text-zinc-700 hover:bg-black/5 dark:text-zinc-200 dark:hover:bg-white/10"
              onMouseDown={(e) => {
                e.preventDefault();
                submit(s);
              }}
            >
              <SearchIcon size={12} className="text-zinc-400" />
              {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Main browser app                                                    */
/* ------------------------------------------------------------------ */

export function BrowserApp({ winId }: { winId?: string }) {
  const [tabs, setTabs] = useState<Tab[]>([
    { id: newTabId(), entries: [{ ...NEWTAB }], idx: 0, loading: false },
  ]);
  const [activeId, setActiveId] = useState(() => tabs[0].id);
  const [menuOpen, setMenuOpen] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const tabsRef = useRef(tabs);
  const activeIdRef = useRef(activeId);
  useEffect(() => {
    tabsRef.current = tabs;
    activeIdRef.current = activeId;
  }, [tabs, activeId]);
  const { bookmarks, history, toggleBookmark, pushHistory, clearHistory } =
    useBrowserStore();
  const setWinTitle = useWindowStore((s) => s.setTitle);
  const toast = useToastStore((s) => s.toast);

  const activeTab = tabs.find((t) => t.id === activeId) ?? tabs[0];
  const activeEntry = activeTab.entries[activeTab.idx];

  /* window title follows active tab */
  useEffect(() => {
    const title = activeEntry?.title
      ? `${activeEntry.title} — Coolkid Browser`
      : "Coolkid Browser";
    setWinTitle(winId ?? "", title);
  }, [activeEntry?.title, winId, setWinTitle]);

  /* listen for link clicks posted from sandboxed page frames */
  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      const data = e.data as { __coolkidNav?: string } | null;
      if (!data || typeof data.__coolkidNav !== "string") return;
      const cur = activeTab?.entries[activeTab.idx];
      if (!cur || cur.kind !== "page") return;
      try {
        const abs = new URL(data.__coolkidNav, cur.url).toString();
        go(activeTab.id, abs);
      } catch {
        /* ignore malformed */
      }
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, [activeTab?.id, activeTab?.idx, tabs]);

  /* ---------------- navigation ---------------- */
  const patchEntry = useCallback(
    (tabId: string, entryIdx: number, patch: Partial<PageEntry>) => {
      setTabs((prev) =>
        prev.map((t) =>
          t.id === tabId
            ? {
                ...t,
                entries: t.entries.map((en, i) =>
                  i === entryIdx ? { ...en, ...patch } : en
                ),
              }
            : t
        )
      );
    },
    []
  );

  const go = useCallback(
    async (tabId: string, input: string) => {
      const isUrl = looksLikeUrl(input);
      const targetUrl = isUrl ? normalizeUrl(input) : "";
      const query = isUrl ? "" : input.trim();

      const cur = tabsRef.current.find((t) => t.id === tabId);
      const entryIdx = (cur?.idx ?? 0) + 1;

      let placeholder: PageEntry;
      if (isUrl) {
        placeholder = {
          kind: "page",
          url: targetUrl,
          title: "",
        };
        try {
          placeholder.title = new URL(targetUrl).hostname;
        } catch {
          /* keep empty */
        }
      } else {
        placeholder = {
          kind: "search",
          url: `search:${query}`,
          title: `${query} — Search`,
          query,
        };
      }

      setTabs((prev) =>
        prev.map((t) =>
          t.id === tabId
            ? {
                ...t,
                loading: true,
                error: undefined,
                entries: [...t.entries.slice(0, t.idx + 1), placeholder],
                idx: t.idx + 1,
              }
            : t
        )
      );

      try {
        if (isUrl) {
          const res = await fetch(`/api/browser/proxy?url=${encodeURIComponent(targetUrl)}`);
          const data = (await res.json()) as {
            ok: boolean;
            url?: string;
            title?: string;
            html?: string;
            error?: string;
          };
          if (!data.ok || !data.html) {
            throw new Error(data.error || "Page unavailable");
          }
          patchEntry(tabId, entryIdx, {
            url: data.url ?? targetUrl,
            title: data.title ?? targetUrl,
            html: data.html,
          });
          pushHistory(data.title ?? data.url ?? targetUrl, data.url ?? targetUrl);
        } else {
          const res = await fetch(
            `/api/browser/search?q=${encodeURIComponent(query)}&num=12`
          );
          const data = (await res.json()) as {
            ok: boolean;
            results?: WebResult[];
            engine?: string;
          };
          if (!data.ok) throw new Error("Search failed");
          patchEntry(tabId, entryIdx, {
            results: data.results ?? [],
            engine: data.engine ?? "zai",
          });
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Something went wrong";
        setTabs((prev) =>
          prev.map((t) => (t.id === tabId ? { ...t, error: msg } : t))
        );
      } finally {
        setTabs((prev) => prev.map((t) => (t.id === tabId ? { ...t, loading: false } : t)));
      }
    },
    [patchEntry, pushHistory]
  );

  /* ---------------- tab actions ---------------- */
  /* listen for browse requests from other apps (e.g. terminal) */
  useEffect(() => {
    const onBrowse = (e: Event) => {
      const input = (e as CustomEvent).detail?.input;
      if (typeof input === "string" && input.trim()) {
        go(activeIdRef.current, input);
      }
    };
    const pending = takePendingBrowse();
    if (pending) {
      go(activeIdRef.current, pending);
    }
    window.addEventListener("coolkid-browse", onBrowse);
    return () => window.removeEventListener("coolkid-browse", onBrowse);
  }, [go]);

  const newTab = () => {
    sounds.open();
    const t: Tab = { id: newTabId(), entries: [{ ...NEWTAB }], idx: 0, loading: false };
    setTabs((prev) => [...prev, t]);
    setActiveId(t.id);
  };

  const closeTab = (tabId: string) => {
    sounds.close();
    setTabs((prev) => {
      const idx = prev.findIndex((t) => t.id === tabId);
      const next = prev.filter((t) => t.id !== tabId);
      if (next.length === 0) {
        const t: Tab = { id: newTabId(), entries: [{ ...NEWTAB }], idx: 0, loading: false };
        setActiveId(t.id);
        return [t];
      }
      if (tabId === activeId) {
        setActiveId(next[Math.min(idx, next.length - 1)].id);
      }
      return next;
    });
  };

  const back = () => {
    if (activeTab.idx > 0) {
      sounds.click();
      setTabs((prev) =>
        prev.map((t) => (t.id === activeTab.id ? { ...t, idx: t.idx - 1, error: undefined } : t))
      );
    }
  };

  const forward = () => {
    if (activeTab.idx < activeTab.entries.length - 1) {
      sounds.click();
      setTabs((prev) =>
        prev.map((t) => (t.id === activeTab.id ? { ...t, idx: t.idx + 1, error: undefined } : t))
      );
    }
  };

  const reload = () => {
    const cur = activeTab.entries[activeTab.idx];
    if (!cur || cur.kind === "newtab") return;
    sounds.click();
    if (cur.kind === "page") {
      go(activeTab.id, cur.url);
    } else if (cur.kind === "search" && cur.query) {
      go(activeTab.id, cur.query);
    }
  };

  const home = () => {
    sounds.click();
    setTabs((prev) =>
      prev.map((t) => {
        if (t.id !== activeTab.id) return t;
        const cut = t.entries.slice(0, t.idx + 1);
        return { ...t, error: undefined, entries: [...cut, { ...NEWTAB }], idx: cut.length };
      })
    );
  };

  /* ---------------- keyboard shortcuts ---------------- */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      const k = e.key.toLowerCase();
      if (k === "t") {
        e.preventDefault();
        newTab();
      } else if (k === "w") {
        e.preventDefault();
        closeTab(activeId);
      } else if (k === "l") {
        e.preventDefault();
        const el = document.querySelector<HTMLInputElement>(
          'input[aria-label="Address and search bar"]'
        );
        el?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeId, tabs]);

  const entry = activeEntry;
  const isSearch = entry?.kind === "search";
  const bookmarked = entry?.kind === "page" && bookmarks.some((b) => b.url === entry.url);

  const tabBtn = (tab: Tab, i: number) => {
    const e = tab.entries[tab.idx];
    const active = tab.id === activeId;
    return (
      <div
        key={tab.id}
        role="tab"
        aria-selected={active}
        tabIndex={0}
        onClick={() => setActiveId(tab.id)}
        onKeyDown={(ev) => ev.key === "Enter" && setActiveId(tab.id)}
        className={cn(
          "group relative flex h-9 min-w-0 max-w-[200px] flex-1 cursor-pointer items-center gap-2 rounded-t-lg px-3 text-[12px] transition",
          active
            ? "bg-white text-zinc-800 shadow-sm dark:bg-[#2a2a32] dark:text-zinc-100"
            : "bg-black/5 text-zinc-500 hover:bg-black/10 dark:bg-white/5 dark:text-zinc-400 dark:hover:bg-white/10"
        )}
      >
        {e?.kind === "page" ? (
          <Favicon url={e.url} size={12} />
        ) : e?.kind === "search" ? (
          <SearchIcon size={12} className="shrink-0 text-zinc-400" />
        ) : (
          <Globe size={12} className="shrink-0 text-zinc-400" />
        )}
        <span className="min-w-0 flex-1 truncate">
          {tab.loading ? "Loading..." : e?.title || "New Tab"}
        </span>
        <button
          aria-label={`Close ${e?.title ?? "tab"}`}
          className="shrink-0 rounded-full p-1 text-zinc-400 opacity-0 transition hover:bg-black/10 hover:text-zinc-700 group-hover:opacity-100 dark:hover:bg-white/10"
          onClick={(ev) => {
            ev.stopPropagation();
            closeTab(tab.id);
          }}
        >
          <X size={10} />
        </button>
      </div>
    );
  };

  return (
    <div className="flex h-full min-h-0 flex-col bg-zinc-100 dark:bg-[#1a1a20]">
      {/* Tab strip */}
      <div className="flex shrink-0 items-end gap-1 px-2 pt-1.5">
        {tabs.map(tabBtn)}
        <button
          aria-label="New tab"
          onClick={newTab}
          className="mb-1 grid size-7 shrink-0 place-items-center rounded-lg text-zinc-500 transition hover:bg-black/10 dark:text-zinc-400 dark:hover:bg-white/10"
        >
          <Plus size={14} />
        </button>
      </div>

      {/* Toolbar */}
      <div className="flex shrink-0 items-center gap-1 border-b border-black/10 bg-white px-2 py-1.5 dark:border-white/10 dark:bg-[#23232b]">
        <button
          aria-label="Back"
          disabled={activeTab.idx === 0}
          className="grid size-8 place-items-center rounded-full text-zinc-600 transition enabled:hover:bg-black/10 disabled:opacity-30 dark:text-zinc-300 dark:enabled:hover:bg-white/10"
          onClick={back}
        >
          <ArrowLeft size={16} />
        </button>
        <button
          aria-label="Forward"
          disabled={activeTab.idx >= activeTab.entries.length - 1}
          className="grid size-8 place-items-center rounded-full text-zinc-600 transition enabled:hover:bg-black/10 disabled:opacity-30 dark:text-zinc-300 dark:enabled:hover:bg-white/10"
          onClick={forward}
        >
          <ArrowRight size={16} />
        </button>
        <button
          aria-label="Reload"
          className="grid size-8 place-items-center rounded-full text-zinc-600 transition hover:bg-black/10 dark:text-zinc-300 dark:hover:bg-white/10"
          onClick={reload}
        >
          <RotateCw size={14} className={activeTab.loading ? "animate-spin" : ""} />
        </button>
        <button
          aria-label="Home"
          className="grid size-8 place-items-center rounded-full text-zinc-600 transition hover:bg-black/10 dark:text-zinc-300 dark:hover:bg-white/10"
          onClick={home}
        >
          <House size={14} />
        </button>

        <Omnibox
          value={
            entry?.kind === "page"
              ? entry.url.replace(/^https?:\/\//, "")
              : entry?.kind === "search"
              ? entry.query ?? ""
              : ""
          }
          isSearch={isSearch}
          onGo={(input) => go(activeTab.id, input)}
        />

        <button
          aria-label={bookmarked ? "Remove bookmark" : "Add bookmark"}
          className="grid size-8 shrink-0 place-items-center rounded-full transition hover:bg-black/10 dark:hover:bg-white/10"
          onClick={() => {
            if (!entry || entry.kind !== "page") {
              toast("Bookmarks", "Open a web page first");
              return;
            }
            const added = toggleBookmark(entry.title, entry.url);
            sounds.click();
            toast(added ? "Bookmark added" : "Bookmark removed", entry.title);
          }}
        >
          <Star
            size={15}
            className={cn(
              "transition",
              bookmarked ? "fill-amber-400 text-amber-400" : "text-zinc-400 hover:text-zinc-500"
            )}
          />
        </button>

        <div className="relative shrink-0">
          <button
            aria-label="Browser menu"
            className="grid size-8 place-items-center rounded-full text-zinc-600 transition hover:bg-black/10 dark:text-zinc-300 dark:hover:bg-white/10"
            onClick={() => setMenuOpen((v) => !v)}
          >
            <MoreVertical size={15} />
          </button>
          {menuOpen && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />
              <div className="absolute right-0 top-9 z-50 w-52 rounded-xl border border-black/10 bg-white p-1.5 shadow-2xl dark:border-white/10 dark:bg-[#1c1c22]">
                <button
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] text-zinc-700 hover:bg-black/5 dark:text-zinc-200 dark:hover:bg-white/10"
                  onClick={() => {
                    setMenuOpen(false);
                    newTab();
                  }}
                >
                  <Plus size={14} /> New tab
                </button>
                <button
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] text-zinc-700 hover:bg-black/5 dark:text-zinc-200 dark:hover:bg-white/10"
                  onClick={() => {
                    setMenuOpen(false);
                    setShowHistory((v) => !v);
                  }}
                >
                  <Clock size={14} /> {showHistory ? "Hide history" : "Show history"}
                </button>
                <button
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] text-zinc-700 hover:bg-black/5 dark:text-zinc-200 dark:hover:bg-white/10"
                  onClick={() => {
                    setMenuOpen(false);
                    clearHistory();
                    toast("History cleared");
                  }}
                >
                  <Trash2 size={14} /> Clear history
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Bookmarks bar */}
      <div className="flex shrink-0 items-center gap-1 overflow-x-auto border-b border-black/10 bg-white px-2 py-1 dark:border-white/10 dark:bg-[#23232b]">
        {bookmarks.map((b) => (
          <button
            key={b.id}
            onClick={() => go(activeTab.id, b.url)}
            className="flex shrink-0 items-center gap-1.5 rounded-md px-2 py-1 text-[11px] text-zinc-600 transition hover:bg-black/5 dark:text-zinc-300 dark:hover:bg-white/10"
            title={b.url}
          >
            <Favicon url={b.url} size={12} />
            <span className="max-w-[110px] truncate">{b.title}</span>
          </button>
        ))}
        {bookmarks.length === 0 && (
          <span className="px-2 py-1 text-[11px] text-zinc-400">
            Star a page to bookmark it
          </span>
        )}
      </div>

      {/* loading progress */}
      {activeTab.loading && (
        <div className="h-0.5 w-full overflow-hidden bg-transparent">
          <div className="ck-progress h-full w-1/3 bg-gradient-to-r from-emerald-400 via-[var(--accent)] to-fuchsia-400" />
        </div>
      )}

      {/* History panel */}
      {showHistory && (
        <div className="max-h-40 shrink-0 overflow-y-auto border-b border-black/10 bg-white px-3 py-2 dark:border-white/10 dark:bg-[#1c1c22]">
          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            History
          </p>
          {history.length === 0 && (
            <p className="py-2 text-xs text-zinc-400">Nothing here yet. Go browse!</p>
          )}
          {history.map((h) => (
            <button
              key={h.id}
              className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left hover:bg-black/5 dark:hover:bg-white/10"
              onClick={() => go(activeTab.id, h.url)}
            >
              <Favicon url={h.url} size={12} />
              <span className="min-w-0 flex-1 truncate text-[12px] text-zinc-700 dark:text-zinc-200">
                {h.title}
              </span>
              <span className="shrink-0 text-[10px] text-zinc-400">
                {new Date(h.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Content */}
      <div className="relative min-h-0 flex-1 bg-white dark:bg-[#141418]">
        {activeTab.error && entry ? (
          <ErrorPage
            url={entry.url}
            error={activeTab.error}
            onRetry={() => go(activeTab.id, entry.url)}
            onHome={home}
          />
        ) : entry?.kind === "newtab" ? (
          <NewTabPage
            onSearch={(input) => go(activeTab.id, input)}
            bookmarks={bookmarks}
            history={history}
          />
        ) : entry?.kind === "search" ? (
          activeTab.loading ? (
            <LoadingPage />
          ) : (
            <SearchResultsPage
              query={entry.query ?? ""}
              results={entry.results ?? []}
              engine={entry.engine ?? "zai"}
              onNavigate={(url) => go(activeTab.id, url)}
              onSearch={(q) => go(activeTab.id, q)}
            />
          )
        ) : entry?.kind === "page" ? (
          activeTab.loading ? (
            <LoadingPage />
          ) : entry.html ? (
            <iframe
              key={entry.url + entry.html.length}
              title={entry.title}
              srcDoc={entry.html}
              sandbox="allow-scripts"
              referrerPolicy="no-referrer"
              className="h-full w-full border-0 bg-white"
            />
          ) : (
            <ErrorPage
              url={entry.url}
              error="Page content unavailable"
              onRetry={() => go(activeTab.id, entry.url)}
              onHome={home}
            />
          )
        ) : (
          <LoadingPage />
        )}
      </div>
    </div>
  );
}
