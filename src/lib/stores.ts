"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

export type AppId =
  | "browser"
  | "files"
  | "notepad"
  | "calculator"
  | "terminal"
  | "snake"
  | "music"
  | "settings"
  | "youtube"
  | "maps"
  | "weather"
  | "wiki"
  | "hotstar"
  | "camera"
  | "store"
  | "webapp";

export interface OSWindow {
  id: string;
  appId: AppId;
  title: string;
  x: number;
  y: number;
  w: number;
  h: number;
  minimized: boolean;
  maximized: boolean;
  /** kiosk mode: no title bar, hidden controls reveal on hover */
  chromeless?: boolean;
  z: number;
  /** restore rect when un-maximizing / un-snapping */
  prev?: { x: number; y: number; w: number; h: number };
}

export interface Toast {
  id: string;
  title: string;
  description?: string;
}

export type ThemeMode = "light" | "dark";

export interface OSSettings {
  theme: ThemeMode;
  wallpaper: string;
  accent: string;
  sounds: boolean;
  volume: number; // 0 - 1
  brightness: number; // 0.4 - 1
  wifi: boolean;
  bluetooth: boolean;
  dnd: boolean;
  /** warm-screen color filter */
  nightShift: boolean;
  /** kills wifi + bluetooth radios */
  airplaneMode: boolean;
  /** 24-hour clock in taskbar / menu bar / lock screen */
  clock24: boolean;
  /** calms animations system-wide */
  reduceMotion: boolean;
  /** boosts contrast of the desktop */
  highContrast: boolean;
  /** caps brightness to save battery */
  batterySaver: boolean;
}

export const ACCENTS: Record<string, string> = {
  violet: "#a78bfa",
  fuchsia: "#e879f9",
  emerald: "#34d399",
  amber: "#fbbf24",
  rose: "#fb7185",
};

export interface WallpaperDef {
  id: string;
  name: string;
  css: string;
  dark: boolean;
}

export const WALLPAPERS: WallpaperDef[] = [
  {
    id: "nebula",
    name: "Nebula",
    dark: true,
    css: "radial-gradient(ellipse 80% 60% at 20% 10%, rgba(232,121,249,0.35), transparent 60%), radial-gradient(ellipse 70% 50% at 80% 30%, rgba(167,139,250,0.30), transparent 60%), radial-gradient(ellipse 90% 80% at 50% 100%, rgba(52,211,153,0.20), transparent 70%), linear-gradient(160deg, #0f0b1e 0%, #1b1035 45%, #071a1c 100%)",
  },
  {
    id: "sunset",
    name: "Sunset",
    dark: true,
    css: "radial-gradient(ellipse 90% 70% at 80% 100%, rgba(251,113,133,0.55), transparent 65%), radial-gradient(ellipse 70% 60% at 15% 20%, rgba(251,191,36,0.35), transparent 60%), linear-gradient(180deg, #1f0a2b 0%, #3b0f3f 50%, #6b1030 100%)",
  },
  {
    id: "forest",
    name: "Deep Forest",
    dark: true,
    css: "radial-gradient(ellipse 80% 60% at 70% 15%, rgba(52,211,153,0.28), transparent 60%), radial-gradient(ellipse 70% 70% at 20% 90%, rgba(16,185,129,0.22), transparent 65%), linear-gradient(150deg, #04140d 0%, #072a1c 60%, #020b08 100%)",
  },
  {
    id: "graphite",
    name: "Graphite",
    dark: true,
    css: "radial-gradient(ellipse 70% 50% at 50% 0%, rgba(120,120,140,0.18), transparent 70%), linear-gradient(160deg, #16161c 0%, #1f1f26 60%, #131318 100%)",
  },
  {
    id: "candy",
    name: "Candy",
    dark: false,
    css: "radial-gradient(ellipse 60% 50% at 15% 20%, rgba(251,113,133,0.35), transparent 60%), radial-gradient(ellipse 60% 50% at 85% 80%, rgba(167,139,250,0.30), transparent 60%), linear-gradient(150deg, #fff1f5 0%, #fce7f3 45%, #f3e8ff 100%)",
  },
  {
    id: "cream",
    name: "Cream",
    dark: false,
    css: "radial-gradient(ellipse 70% 60% at 80% 10%, rgba(251,191,36,0.25), transparent 60%), linear-gradient(160deg, #fdfaf3 0%, #f7f1e3 55%, #efe6d3 100%)",
  },
];

/* ------------------------------------------------------------------ */
/* Window manager store (not persisted)                                */
/* ------------------------------------------------------------------ */

interface WindowStore {
  windows: OSWindow[];
  nextZ: number;
  focusWindow: (id: string) => void;
  openApp: (
    appId: AppId,
    opts?: {
      title?: string;
      w?: number;
      h?: number;
      x?: number;
      y?: number;
      /** kiosk window: no title bar, hidden hover controls */
      chromeless?: boolean;
      /** open pre-maximized */
      maximized?: boolean;
    }
  ) => string;
  closeWindow: (id: string) => void;
  minimizeWindow: (id: string) => void;
  restoreWindow: (id: string) => void;
  toggleMaximize: (id: string) => void;
  moveWindow: (id: string, x: number, y: number) => void;
  resizeWindow: (id: string, w: number, h: number) => void;
  setPrevRect: (id: string, rect: OSWindow["prev"]) => void;
  setTitle: (id: string, title: string) => void;
  closeAll: () => void;
}

let winId = 0;

export const useWindowStore = create<WindowStore>((set, get) => ({
  windows: [],
  nextZ: 10,

  focusWindow: (id) =>
    set((s) => {
      const z = s.nextZ;
      return {
        nextZ: z + 1,
        windows: s.windows.map((w) =>
          w.id === id ? { ...w, z, minimized: false } : w
        ),
      };
    }),

  openApp: (appId, opts) => {
    const { windows, nextZ } = get();
    // single-instance: focus + restore existing window
    const existing = windows.find((w) => w.appId === appId);
    if (existing) {
      set((s) => {
        const z = s.nextZ;
        return {
          nextZ: z + 1,
          windows: s.windows.map((w) =>
            w.id === existing.id ? { ...w, z, minimized: false } : w
          ),
        };
      });
      return existing.id;
    }
    const id = `win-${++winId}`;
    const vw = typeof window !== "undefined" ? window.innerWidth : 1280;
    const vh = typeof window !== "undefined" ? window.innerHeight : 800;
    const w = Math.min(opts?.w ?? 900, vw - 80);
    const h = Math.min(opts?.h ?? 600, vh - 130);
    const x = opts?.x ?? Math.max(12, (vw - w) / 2 + (windows.length % 5) * 28 - 40);
    const y = opts?.y ?? Math.max(44, (vh - h - 56) / 2 + (windows.length % 5) * 22 - 30);
    set((s) => ({
      nextZ: s.nextZ + 1,
      windows: [
        ...s.windows,
        {
          id,
          appId,
          title: opts?.title ?? appId,
          x,
          y,
          w,
          h,
          minimized: false,
          maximized: opts?.maximized ?? false,
          chromeless: opts?.chromeless ?? false,
          z: nextZ,
        },
      ],
    }));
    return id;
  },

  closeWindow: (id) =>
    set((s) => ({ windows: s.windows.filter((w) => w.id !== id) })),

  minimizeWindow: (id) =>
    set((s) => ({
      windows: s.windows.map((w) =>
        w.id === id ? { ...w, minimized: true } : w
      ),
    })),

  restoreWindow: (id) => get().focusWindow(id),

  toggleMaximize: (id) =>
    set((s) => ({
      windows: s.windows.map((w) => {
        if (w.id !== id) return w;
        if (w.maximized) {
          const p = w.prev ?? { x: 80, y: 60, w: 900, h: 600 };
          return { ...w, maximized: false, ...p, prev: undefined };
        }
        return {
          ...w,
          maximized: true,
          prev: { x: w.x, y: w.y, w: w.w, h: w.h },
        };
      }),
    })),

  moveWindow: (id, x, y) =>
    set((s) => ({
      windows: s.windows.map((w) => (w.id === id ? { ...w, x, y } : w)),
    })),

  resizeWindow: (id, w, h) =>
    set((s) => ({
      windows: s.windows.map((win) =>
        win.id === id ? { ...win, w, h } : win
      ),
    })),

  setPrevRect: (id, rect) =>
    set((s) => ({
      windows: s.windows.map((w) =>
        w.id === id ? { ...w, prev: rect } : w
      ),
    })),

  setTitle: (id, title) =>
    set((s) => ({
      windows: s.windows.map((w) =>
        w.id === id ? { ...w, title } : w
      ),
    })),

  closeAll: () => set({ windows: [] }),
}));

/* ------------------------------------------------------------------ */
/* Settings store (persisted)                                          */
/* ------------------------------------------------------------------ */

interface SettingsStore extends OSSettings {
  setSettings: (patch: Partial<OSSettings>) => void;
}

export const useSettingsStore = create<SettingsStore>()(
  persist(
    (set) => ({
      theme: "dark",
      wallpaper: "nebula",
      accent: "violet",
      sounds: true,
      volume: 0.5,
      brightness: 1,
      wifi: true,
      bluetooth: false,
      dnd: false,
      nightShift: false,
      airplaneMode: false,
      clock24: false,
      reduceMotion: false,
      highContrast: false,
      batterySaver: false,
      setSettings: (patch) => set(patch),
    }),
    {
      name: "coolkid-settings",
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
    }
  )
);

/* ------------------------------------------------------------------ */
/* Virtual filesystem store (persisted)                                */
/* ------------------------------------------------------------------ */

export interface FileNode {
  id: string;
  name: string;
  kind: "folder" | "text" | "app";
  /** for text files */
  content?: string;
  /** for app files: which app opens it */
  app?: AppId;
}

export type FolderMap = Record<string, FileNode[]>; // path -> children

interface FSStore {
  tree: FolderMap;
  writeFile: (dir: string, name: string, content: string) => void;
  createFolder: (dir: string, name: string) => void;
  deleteNode: (dir: string, id: string) => void;
  renameNode: (dir: string, id: string, name: string) => void;
}

let fsId = 0;
const nid = () => `f-${Date.now()}-${++fsId}`;

export const DEFAULT_FS: FolderMap = {
  "/home": [
    { id: nid(), name: "Documents", kind: "folder" },
    { id: nid(), name: "Pictures", kind: "folder" },
    { id: nid(), name: "Downloads", kind: "folder" },
    { id: nid(), name: "read-me-first.txt", kind: "text", content: "Welcome to Coolkid OS!\n\nThis is your new laptop. A few tips:\n\n1. Open Coolkid Browser and search anything you like.\n2. Double-click desktop icons to open apps.\n3. Right-click the desktop for options.\n4. Drag windows to the screen edges to snap them.\n5. Have fun, cool kid.\n" },
  ],
  "/home/Documents": [
    { id: nid(), name: "homework.txt", kind: "text", content: "TODO:\n- Finish science project about volcanoes\n- Read 20 pages of the library book\n- Practice 15 min of keyboard typing\n" },
    { id: nid(), name: "secret-plans.txt", kind: "text", content: "TOP SECRET PLAN #1\nBuild the ultimate tree house:\n- Rope ladder\n- Lantern\n- Snack stash (cookies)\n- Flag with the Coolkid logo\n" },
  ],
  "/home/Pictures": [
    { id: nid(), name: "gradient-art-1.png", kind: "app", app: "calculator" },
    { id: nid(), name: "gradient-art-2.png", kind: "app", app: "snake" },
  ],
  "/home/Downloads": [
    { id: nid(), name: "coolkid-os-guide.txt", kind: "text", content: "Coolkid OS Guide\n================\nThe browser supports real web pages. Try searching 'dinosaurs'.\n" },
  ],
};

export const useFSStore = create<FSStore>()(
  persist(
    (set) => ({
      tree: DEFAULT_FS,
      writeFile: (dir, name, content) =>
        set((s) => {
          const children = s.tree[dir] ?? [];
          const existing = children.find((c) => c.name === name && c.kind === "text");
          let next: FileNode[];
          if (existing) {
            next = children.map((c) =>
              c.id === existing.id ? { ...c, content } : c
            );
          } else {
            next = [...children, { id: nid(), name, kind: "text", content }];
          }
          return { tree: { ...s.tree, [dir]: next } };
        }),
      createFolder: (dir, name) =>
        set((s) => {
          const children = s.tree[dir] ?? [];
          const folder: FileNode = { id: nid(), name, kind: "folder" };
          const path = dir === "/" ? `/${name}` : `${dir}/${name}`;
          return {
            tree: {
              ...s.tree,
              [dir]: [...children, folder],
              [path]: [],
            },
          };
        }),
      deleteNode: (dir, id) =>
        set((s) => {
          const children = (s.tree[dir] ?? []).filter((c) => c.id !== id);
          return { tree: { ...s.tree, [dir]: children } };
        }),
      renameNode: (dir, id, name) =>
        set((s) => {
          const children = (s.tree[dir] ?? []).map((c) =>
            c.id === id ? { ...c, name } : c
          );
          return { tree: { ...s.tree, [dir]: children } };
        }),
    }),
    {
      name: "coolkid-fs",
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
    }
  )
);

/* ------------------------------------------------------------------ */
/* Browser prefs store (persisted): bookmarks + history                */
/* ------------------------------------------------------------------ */

export interface Bookmark {
  id: string;
  title: string;
  url: string;
  preset?: boolean;
}

export interface HistoryItem {
  id: string;
  title: string;
  url: string;
  at: number;
}

export const PRESET_BOOKMARKS: Bookmark[] = [
  { id: "bm-wiki", title: "Wikipedia", url: "https://en.wikipedia.org", preset: true },
  { id: "bm-hn", title: "Hacker News", url: "https://news.ycombinator.com", preset: true },
  { id: "bm-cnn", title: "CNN Lite", url: "https://lite.cnn.com", preset: true },
  { id: "bm-mdn", title: "MDN", url: "https://developer.mozilla.org", preset: true },
  { id: "bm-python", title: "Python Docs", url: "https://docs.python.org", preset: true },
  { id: "bm-example", title: "Example.com", url: "https://example.com", preset: true },
];

interface BrowserStore {
  bookmarks: Bookmark[];
  history: HistoryItem[];
  toggleBookmark: (title: string, url: string) => boolean;
  removeBookmark: (id: string) => void;
  pushHistory: (title: string, url: string) => void;
  clearHistory: () => void;
}

export const useBrowserStore = create<BrowserStore>()(
  persist(
    (set, get) => ({
      bookmarks: PRESET_BOOKMARKS,
      history: [],
      toggleBookmark: (title, url) => {
        const exists = get().bookmarks.find((b) => b.url === url);
        if (exists) {
          set({ bookmarks: get().bookmarks.filter((b) => b.url !== url) });
          return false;
        }
        set({
          bookmarks: [
            ...get().bookmarks,
            { id: `bm-${Date.now()}`, title: title || url, url },
          ],
        });
        return true;
      },
      removeBookmark: (id) =>
        set({ bookmarks: get().bookmarks.filter((b) => b.id !== id) }),
      pushHistory: (title, url) => {
        const h = get().history.filter((x) => x.url !== url);
        set({
          history: [
            { id: `h-${Date.now()}`, title: title || url, url, at: Date.now() },
            ...h,
          ].slice(0, 50),
        });
      },
      clearHistory: () => set({ history: [] }),
    }),
    {
      name: "coolkid-browser",
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
    }
  )
);

/* ------------------------------------------------------------------ */
/* Music player state (not persisted; engine drives it)                */
/* ------------------------------------------------------------------ */

export interface MusicState {
  trackId: string;
  playing: boolean;
  position: number;
  duration: number;
  repeat: boolean;
  shuffle: boolean;
  patch: (p: Partial<Omit<MusicState, "patch">>) => void;
}

export const useMusicStore = create<MusicState>((set) => ({
  trackId: "theme",
  playing: false,
  position: 0,
  duration: 0,
  repeat: false,
  shuffle: false,
  patch: (p) => set(p),
}));

/* ------------------------------------------------------------------ */
/* Toasts                                                              */
/* ------------------------------------------------------------------ */

interface ToastStore {
  toasts: Toast[];
  toast: (title: string, description?: string) => void;
  dismiss: (id: string) => void;
}

let toastId = 0;

export const useToastStore = create<ToastStore>((set, get) => ({
  toasts: [],
  toast: (title, description) => {
    const id = `t-${Date.now()}-${++toastId}`;
    set({ toasts: [...get().toasts, { id, title, description }] });
    setTimeout(() => get().dismiss(id), 3200);
  },
  dismiss: (id) => set({ toasts: get().toasts.filter((t) => t.id !== id) }),
}));
