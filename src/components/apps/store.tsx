"use client";

import { useMemo, useState, type ReactNode } from "react";
import {
  Store as StoreIcon,
  Download,
  Check,
  Trash2,
  PackageOpen,
  Loader2,
  Sparkles,
  Smartphone,
  Monitor,
  Globe,
  ExternalLink,
} from "lucide-react";
import { useWindowStore, useToastStore } from "@/lib/stores";
import {
  CATALOG,
  PREINSTALLED,
  useWebAppStore,
  pkgIcon,
  makePackageFromUrl,
  KIND_LABEL,
  type CatalogSeed,
  type PackageKind,
} from "@/lib/webapps";
import { setPendingWebApp } from "@/lib/handoff";
import { sounds } from "@/lib/sound";
import { cn } from "@/lib/utils";

export function StoreApp() {
  const openApp = useWindowStore((s) => s.openApp);
  const toast = useToastStore((s) => s.toast);
  const installed = useWebAppStore((s) => s.installed);
  const install = useWebAppStore((s) => s.install);
  const uninstall = useWebAppStore((s) => s.uninstall);

  /* package installer form */
  const [pkgName, setPkgName] = useState("");
  const [pkgUrl, setPkgUrl] = useState("");
  const [pkgKind, setPkgKind] = useState<PackageKind>("apk");
  const [installing, setInstalling] = useState<string | null>(null);

  const installedIds = useMemo(() => new Set(installed.map((p) => p.id)), [installed]);

  const open = (pkg: { id: string; name: string }) => {
    sounds.open();
    setPendingWebApp(pkg.id);
    openApp("webapp", { title: pkg.name, chromeless: true, maximized: true });
  };

  const doInstall = (seed: CatalogSeed) => {
    sounds.open();
    setInstalling(seed.id);
    // short "package install" beat, like a real app store
    setTimeout(() => {
      install(seed);
      setInstalling(null);
      toast("App installed", `${seed.name} is now on your desktop`);
    }, 700);
  };

  const doInstallCustom = () => {
    const pkg = makePackageFromUrl(pkgName, pkgUrl, pkgKind);
    if (!pkg) {
      toast("Invalid package", "Type a valid website link (e.g. hotstar.com)");
      return;
    }
    sounds.open();
    install(pkg);
    setPkgName("");
    setPkgUrl("");
    toast("Package installed", `${pkg.name} (${KIND_LABEL[pkg.kind]}) added to your desktop`);
  };

  const featured = CATALOG.filter((c) => ["pkg-hotstar", "pkg-youtube", "pkg-netflix", "pkg-spotify"].includes(c.id));

  return (
    <div className="flex h-full min-h-0 flex-col bg-[#0d0a14] text-white">
      {/* header */}
      <div className="flex shrink-0 items-center gap-3 border-b border-white/10 px-4 py-3">
        <span className="grid size-7 place-items-center rounded-lg bg-gradient-to-br from-fuchsia-500 to-violet-600">
          <StoreIcon size={14} className="text-white" />
        </span>
        <span className="text-[15px] font-bold tracking-tight">Coolkid Store</span>
        <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
          {installed.length} installed
        </span>
        <span className="ml-auto hidden items-center gap-1 text-[11px] text-zinc-500 sm:flex">
          <Sparkles size={11} className="text-amber-400" /> Real apps, real services
        </span>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        {/* featured */}
        <h2 className="mb-3 text-[13px] font-semibold uppercase tracking-wider text-zinc-400">
          Featured
        </h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {featured.map((c) => {
            const Icon = pkgIcon(c);
            const isIn = installedIds.has(c.id);
            return (
              <div
                key={c.id}
                className="group relative overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] p-4 transition hover:border-white/25"
              >
                <div
                  className={cn(
                    "pointer-events-none absolute -right-8 -top-8 size-24 rounded-full bg-gradient-to-br opacity-20 blur-2xl transition group-hover:opacity-40",
                    c.color
                  )}
                  aria-hidden
                />
                <div className="flex items-center gap-3">
                  <span className={cn("grid size-12 place-items-center rounded-[14px] bg-gradient-to-br shadow-lg", c.color)}>
                    <Icon size={24} className="text-white" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[14px] font-bold">{c.name}</p>
                    <p className="truncate text-[11px] text-zinc-500">{c.vendor}</p>
                  </div>
                </div>
                <p className="mt-2.5 line-clamp-2 min-h-8 text-[11px] leading-snug text-zinc-400">
                  {c.kind === "apk" ? "Mobile package, tuned for the OS" : c.kind === "exe" ? "Desktop package for Coolkid OS" : "Runs the real web app in-app"}
                </p>
                <StoreAction
                  seed={c}
                  isIn={isIn}
                  installing={installing === c.id}
                  onInstall={() => doInstall(c)}
                  onUninstall={() => {
                    sounds.close();
                    uninstall(c.id);
                    toast("App removed", `${c.name} was uninstalled`);
                  }}
                  onOpen={() => open(c)}
                />
              </div>
            );
          })}
        </div>

        {/* all packages */}
        <h2 className="mb-3 mt-6 text-[13px] font-semibold uppercase tracking-wider text-zinc-400">
          All apps
        </h2>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {CATALOG.map((c) => {
            const Icon = pkgIcon(c);
            const isIn = installedIds.has(c.id);
            return (
              <div
                key={c.id}
                className="flex items-center gap-3 rounded-xl border border-white/5 bg-white/[0.02] p-3 transition hover:border-white/15 hover:bg-white/5"
              >
                <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br shadow", c.color)}>
                  <Icon size={20} className="text-white" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1.5 truncate text-[13px] font-semibold">
                    {c.name}
                    <span className="rounded bg-white/10 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-zinc-400">
                      {c.kind}
                    </span>
                  </p>
                  <p className="truncate text-[11px] text-zinc-500">
                    {c.vendor} · {KIND_LABEL[c.kind]}
                  </p>
                </div>
                <StoreAction
                  seed={c}
                  isIn={isIn}
                  installing={installing === c.id}
                  compact
                  onInstall={() => doInstall(c)}
                  onUninstall={() => {
                    sounds.close();
                    uninstall(c.id);
                    toast("App removed", `${c.name} was uninstalled`);
                  }}
                  onOpen={() => open(c)}
                />
              </div>
            );
          })}
        </div>

        {/* package installer — APK / EXE / web */}
        <h2 className="mb-1 mt-6 text-[13px] font-semibold uppercase tracking-wider text-zinc-400">
          Install a package
        </h2>
        <p className="mb-3 text-[11px] text-zinc-500">
          Paste any app or website link and pick the package type. It installs to your desktop
          and opens in a fullscreen app window, like a real APK or EXE.
        </p>
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              value={pkgName}
              onChange={(e) => setPkgName(e.target.value)}
              placeholder="App name (optional)"
              aria-label="App name"
              className="w-40 shrink-0 rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-[13px] outline-none transition focus:border-white/40 placeholder:text-zinc-600"
            />
            <input
              value={pkgUrl}
              onChange={(e) => setPkgUrl(e.target.value)}
              placeholder="Link — e.g. hotstar.com or github.com"
              aria-label="Package link"
              className="min-w-0 flex-1 rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-[13px] outline-none transition focus:border-white/40 placeholder:text-zinc-600"
            />
            <div className="flex shrink-0 gap-1 rounded-lg border border-white/15 bg-black/40 p-1">
              {(
                [
                  { k: "apk", label: "APK", icon: <Smartphone size={12} /> },
                  { k: "exe", label: "EXE", icon: <Monitor size={12} /> },
                  { k: "web", label: "Web", icon: <Globe size={12} /> },
                ] as { k: PackageKind; label: string; icon: ReactNode }[]
              ).map((o) => (
                <button
                  key={o.k}
                  onClick={() => {
                    sounds.click();
                    setPkgKind(o.k);
                  }}
                  className={cn(
                    "flex items-center gap-1 rounded-md px-2.5 py-1.5 text-[11px] font-semibold transition",
                    pkgKind === o.k
                      ? "bg-gradient-to-r from-fuchsia-500 to-violet-600 text-white"
                      : "text-zinc-400 hover:bg-white/10"
                  )}
                >
                  {o.icon} {o.label}
                </button>
              ))}
            </div>
            <button
              onClick={doInstallCustom}
              disabled={!pkgUrl.trim()}
              className="flex shrink-0 items-center gap-2 rounded-lg bg-gradient-to-r from-fuchsia-500 to-violet-600 px-4 py-2 text-[13px] font-semibold shadow-lg shadow-fuchsia-900/30 transition hover:brightness-110 active:scale-95 disabled:opacity-40"
            >
              <Download size={14} /> Install
            </button>
          </div>
        </div>

        {/* installed list */}
        {installed.filter((p) => !PREINSTALLED.includes(p.id)).length > 0 && (
          <>
            <h2 className="mb-3 mt-6 text-[13px] font-semibold uppercase tracking-wider text-zinc-400">
              Installed on this device
            </h2>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {installed
                .filter((p) => !PREINSTALLED.includes(p.id))
                .map((p) => {
                  const Icon = pkgIcon(p);
                  return (
                    <div
                      key={p.id}
                      className="flex items-center gap-3 rounded-xl border border-white/5 bg-white/[0.02] p-3"
                    >
                      <span className={cn("grid size-9 shrink-0 place-items-center rounded-lg bg-gradient-to-br shadow", p.color)}>
                        <Icon size={17} className="text-white" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-semibold">{p.name}</p>
                        <p className="flex items-center gap-1 truncate text-[11px] text-zinc-500">
                          <PackageOpen size={10} /> {KIND_LABEL[p.kind]} · {p.vendor}
                        </p>
                      </div>
                      <button
                        onClick={() => open(p)}
                        className="flex shrink-0 items-center gap-1 rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-semibold transition hover:bg-white/20"
                      >
                        <ExternalLink size={11} /> Open
                      </button>
                      <button
                        aria-label={`Uninstall ${p.name}`}
                          onClick={() => {
                            sounds.close();
                            uninstall(p.id);
                            toast("App removed", `${p.name} was uninstalled`);
                          }}
                          className="grid size-8 shrink-0 place-items-center rounded-full text-zinc-500 transition hover:bg-red-500/20 hover:text-red-400"
                        >
                          <Trash2 size={13} />
                        </button>
                    </div>
                  );
                })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function StoreAction({
  seed,
  isIn,
  installing,
  compact,
  onInstall,
  onUninstall,
  onOpen,
}: {
  seed: CatalogSeed;
  isIn: boolean;
  installing: boolean;
  compact?: boolean;
  onInstall: () => void;
  onUninstall: () => void;
  onOpen: () => void;
}) {
  if (installing) {
    return (
      <span className="flex items-center gap-1.5 text-[11px] font-medium text-zinc-400">
        <Loader2 size={12} className="animate-spin" /> Installing…
      </span>
    );
  }
  if (PREINSTALLED.includes(seed.id)) {
    return (
      <div className={cn("flex items-center gap-2", compact ? "" : "mt-3")}>
        <button
          onClick={onOpen}
          className="rounded-full bg-white/10 px-3.5 py-1.5 text-[11px] font-semibold transition hover:bg-white/20"
        >
          Open
        </button>
        <span className="flex items-center gap-1 text-[10px] font-medium text-emerald-400">
          <Check size={11} /> Bundled
        </span>
      </div>
    );
  }
  if (isIn) {
    return (
      <div className={cn("flex items-center gap-2", compact ? "" : "mt-3")}>
        <button
          onClick={onOpen}
          className="flex items-center gap-1 rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-semibold transition hover:bg-white/20"
        >
          Open
        </button>
        <button
          aria-label={`Uninstall ${seed.name}`}
          onClick={onUninstall}
          className="grid size-7 place-items-center rounded-full text-zinc-500 transition hover:bg-red-500/20 hover:text-red-400"
        >
          <Trash2 size={12} />
        </button>
      </div>
    );
  }
  return (
    <button
      onClick={onInstall}
      className={cn(
        "flex items-center gap-1.5 rounded-full bg-gradient-to-r from-fuchsia-500 to-violet-600 font-semibold text-white shadow-lg shadow-fuchsia-900/30 transition hover:brightness-110 active:scale-95",
        compact ? "px-3 py-1.5 text-[11px]" : "mt-3 px-4 py-2 text-[12px]"
      )}
    >
      <Download size={12} /> Install
    </button>
  );
}
