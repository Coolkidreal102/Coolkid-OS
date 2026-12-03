"use client";

import {
  Clapperboard,
  Video,
  Music2,
  MessageCircle,
  Instagram,
  AtSign,
  Ghost,
  MessageSquare,
  Twitch,
  Pin,
  Linkedin,
  ShoppingBag,
  Mail,
  Facebook,
  Palette,
  Headphones,
  Send,
  Globe,
  Youtube,
  Tv,
  type LucideIcon,
} from "lucide-react";
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

/* ------------------------------------------------------------------ */
/* "Real app" packages — every one ships with the OS, ready to open.   */
/* Nothing is ever downloaded: opening an app just runs it.            */
/* ------------------------------------------------------------------ */

/** how the app runs once opened */
export type AppMode =
  | "player" // runs the built-in real YouTube app inside the OS
  | "kiosk" // loads the real site on the OS engine in a fullscreen window
  | "launch"; // opens the real app in a full browser tab

export interface WebAppPackage {
  id: string;
  name: string;
  vendor: string;
  url: string;
  mode: AppMode;
  color: string; // tailwind gradient classes
  icon: string; // key into ICONS map
  installedAt: number;
  custom?: boolean;
}

export const ICONS: Record<string, LucideIcon> = {
  youtube: Youtube,
  tv: Tv,
  clapperboard: Clapperboard,
  video: Video,
  music: Music2,
  chat: MessageCircle,
  instagram: Instagram,
  at: AtSign,
  ghost: Ghost,
  chatSquare: MessageSquare,
  twitch: Twitch,
  pin: Pin,
  linkedin: Linkedin,
  shopping: ShoppingBag,
  mail: Mail,
  facebook: Facebook,
  palette: Palette,
  headphones: Headphones,
  send: Send,
  globe: Globe,
};

export function pkgIcon(p: { icon: string }): LucideIcon {
  return ICONS[p.icon] ?? Globe;
}

/* catalog: the real services people actually use — all preinstalled */
export type CatalogSeed = Omit<WebAppPackage, "installedAt">;

export const CATALOG: CatalogSeed[] = [
  { id: "pkg-youtube", name: "YouTube", vendor: "Google", url: "https://www.youtube.com/", mode: "player", color: "from-red-500 to-rose-600", icon: "youtube" },
  { id: "pkg-hotstar", name: "JioHotstar", vendor: "Star India", url: "https://www.hotstar.com/", mode: "kiosk", color: "from-rose-500 to-red-700", icon: "tv" },
  { id: "pkg-netflix", name: "Netflix", vendor: "Netflix Inc.", url: "https://www.netflix.com/", mode: "kiosk", color: "from-red-600 to-red-900", icon: "clapperboard" },
  { id: "pkg-prime", name: "Prime Video", vendor: "Amazon", url: "https://www.primevideo.com/", mode: "kiosk", color: "from-sky-400 to-blue-700", icon: "video" },
  { id: "pkg-spotify", name: "Spotify", vendor: "Spotify AB", url: "https://open.spotify.com/", mode: "kiosk", color: "from-green-400 to-green-700", icon: "music" },
  { id: "pkg-whatsapp", name: "WhatsApp", vendor: "Meta", url: "https://web.whatsapp.com/", mode: "kiosk", color: "from-emerald-400 to-green-600", icon: "chat" },
  { id: "pkg-instagram", name: "Instagram", vendor: "Meta", url: "https://www.instagram.com/", mode: "launch", color: "from-fuchsia-500 to-amber-400", icon: "instagram" },
  { id: "pkg-x", name: "X", vendor: "X Corp.", url: "https://x.com/", mode: "kiosk", color: "from-zinc-600 to-zinc-900", icon: "at" },
  { id: "pkg-snapchat", name: "Snapchat", vendor: "Snap Inc.", url: "https://web.snapchat.com/", mode: "kiosk", color: "from-yellow-300 to-amber-400", icon: "ghost" },
  { id: "pkg-reddit", name: "Reddit", vendor: "Reddit Inc.", url: "https://www.reddit.com/", mode: "kiosk", color: "from-orange-400 to-red-500", icon: "chatSquare" },
  { id: "pkg-twitch", name: "Twitch", vendor: "Amazon", url: "https://www.twitch.tv/", mode: "kiosk", color: "from-violet-500 to-purple-700", icon: "twitch" },
  { id: "pkg-pinterest", name: "Pinterest", vendor: "Pinterest Inc.", url: "https://www.pinterest.com/", mode: "kiosk", color: "from-rose-500 to-red-600", icon: "pin" },
  { id: "pkg-linkedin", name: "LinkedIn", vendor: "Microsoft", url: "https://www.linkedin.com/", mode: "launch", color: "from-sky-500 to-blue-700", icon: "linkedin" },
  { id: "pkg-amazon", name: "Amazon", vendor: "Amazon", url: "https://www.amazon.in/", mode: "launch", color: "from-amber-400 to-orange-600", icon: "shopping" },
  { id: "pkg-gmail", name: "Gmail", vendor: "Google", url: "https://mail.google.com/", mode: "launch", color: "from-red-400 to-rose-600", icon: "mail" },
  { id: "pkg-facebook", name: "Facebook", vendor: "Meta", url: "https://www.facebook.com/", mode: "launch", color: "from-blue-500 to-blue-800", icon: "facebook" },
  { id: "pkg-canva", name: "Canva", vendor: "Canva Pty", url: "https://www.canva.com/", mode: "kiosk", color: "from-fuchsia-400 to-violet-600", icon: "palette" },
  { id: "pkg-discord", name: "Discord", vendor: "Discord Inc.", url: "https://discord.com/app", mode: "kiosk", color: "from-violet-400 to-fuchsia-600", icon: "headphones" },
  { id: "pkg-telegram", name: "Telegram", vendor: "Telegram FZ", url: "https://web.telegram.org/", mode: "kiosk", color: "from-sky-400 to-sky-600", icon: "send" },
  { id: "pkg-google", name: "Google", vendor: "Google", url: "https://www.google.com/", mode: "launch", color: "from-blue-400 to-emerald-500", icon: "globe" },
];

const seedAll = () =>
  CATALOG.map((c) => ({ ...c, installedAt: 0 }) as WebAppPackage);

/* ------------------------------------------------------------------ */
/* Persisted packages store — everything bundled, customs user-made    */
/* ------------------------------------------------------------------ */

interface WebAppStore {
  installed: WebAppPackage[];
  addCustom: (pkg: WebAppPackage) => void;
  uninstall: (id: string) => void;
  isInstalled: (id: string) => boolean;
}

export const useWebAppStore = create<WebAppStore>()(
  persist(
    (set, get) => ({
      installed: seedAll(),
      addCustom: (pkg) => {
        if (get().installed.some((p) => p.id === pkg.id)) return;
        set({ installed: [...get().installed, pkg] });
      },
      uninstall: (id) => {
        // bundled apps are part of the OS — only user-made apps can go
        const p = get().installed.find((x) => x.id === id);
        if (!p || !p.custom) return;
        set({ installed: get().installed.filter((x) => x.id !== id) });
      },
      isInstalled: (id) => get().installed.some((p) => p.id === id),
    }),
    {
      name: "coolkid-webapps",
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      version: 2,
      // v1 kept an install/download model — migrate: everything is bundled now,
      // only user-made apps carry over.
      migrate: (persisted) => {
        const old =
          persisted && typeof persisted === "object" && "installed" in persisted
            ? ((persisted as { installed: WebAppPackage[] }).installed ?? [])
            : [];
        return { installed: [...seedAll(), ...old.filter((p) => p.custom)] };
      },
    }
  )
);

/* ------------------------------------------------------------------ */
/* Turn any link into an app on the desktop                            */
/* ------------------------------------------------------------------ */

const CUSTOM_COLORS = [
  "from-violet-400 to-fuchsia-600",
  "from-emerald-400 to-teal-600",
  "from-amber-300 to-orange-500",
  "from-sky-400 to-blue-600",
  "from-rose-400 to-red-600",
];

let customSeq = 0;

export function makePackageFromUrl(
  rawName: string,
  rawUrl: string
): WebAppPackage | null {
  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(rawUrl.trim()) ? rawUrl.trim() : `https://${rawUrl.trim()}`);
  } catch {
    return null;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return null;
  const host = url.hostname.replace(/^www\./, "");
  const name = rawName.trim() || host.split(".")[0].replace(/^\w/, (c) => c.toUpperCase());
  return {
    id: `pkg-custom-${Date.now()}-${++customSeq}`,
    name,
    vendor: host,
    url: url.toString(),
    mode: "kiosk",
    color: CUSTOM_COLORS[Math.abs(host.length * 7) % CUSTOM_COLORS.length],
    icon: "globe",
    installedAt: Date.now(),
    custom: true,
  };
}
