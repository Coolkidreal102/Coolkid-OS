# Coolkid OS

A browser-based desktop operating system that fuses the best of **macOS, Windows and Android** into a single web experience — including **Coolkid Browser**, a genuinely working web browser with tabs, an omnibox, bookmarks and live web search.

It boots, locks, launches apps, manages windows, browses the real web, and remembers everything — all inside one page.

## The blend

| Inspired by | What you get |
| --- | --- |
| macOS | Boot-to-lock-screen flow, top menu bar, traffic-light window buttons, translucency everywhere |
| Windows 11 | Centered taskbar, Start menu with app grid and search, drag-to-edge window snapping, desktop context menu |
| Android | Boot animation, pull-down Quick Settings shade with tiles, wallpaper and accent theming |

## Included apps

| App | What it does |
| --- | --- |
| Coolkid Browser | Tabs, omnibox (URL or search), bookmarks bar, history, back/forward/reload, new tab page with shortcuts, in-app search results |
| Files | Folder tree navigation, text file browsing, create/rename/delete |
| Notepad | Edit and save text files into the virtual filesystem |
| Calculator | Full keyboard + click calculator with operator precedence |
| Terminal | Command line: help, neofetch, echo, date, whoami, open, search, clear, and a sudo easter egg |
| Cool Snake | Classic snake with keyboard controls and score tracking |
| Settings | Wallpaper picker, accent colors, dark/light mode, sound and display sliders, storage reset |

## How the browser works

Real websites normally refuse to run inside an iframe (`X-Frame-Options`), so Coolkid Browser routes every page through a server-side proxy:

1. The `/api/browser/proxy` route fetches the page with a desktop user agent (blocking private/localhost targets, capping size and time).
2. Scripts and active content are stripped, then a small shim is injected that intercepts link clicks and form submits and forwards them to the app.
3. The sanitized HTML renders in a sandboxed iframe with a `<base>` tag so relative assets still load.

Web search runs through `/api/browser/search`, which returns real results with titles, URLs and snippets.

## Tech stack

- Next.js 16 (App Router) + React 19 + TypeScript
- Tailwind CSS 4 for the entire UI system
- zustand with persist middleware — windows, files, bookmarks and settings survive reloads
- lucide-react icons; all UI sounds synthesized live with the WebAudio API (zero asset files)

## Run it

```bash
npm install        # or: bun install
npm run dev        # or: bun run dev
```

Open http://localhost:3000 and you are booting Coolkid OS.

## Project structure

```
src/
  app/                  Next.js shell, browser proxy + search API routes
  components/os/        boot, lock screen, menu bar, taskbar, windows, desktop
  components/apps/      the seven bundled apps
  lib/                  app registry, zustand stores, sound engine
```

## Status

Work in progress — the OS core and all bundled apps are functional, with ongoing polish on the browser (more site compatibility, downloads, tabs-in-history) and more apps to come. State lives in `localStorage`; clearing site data resets the OS to factory settings.
