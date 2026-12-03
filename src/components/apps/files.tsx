"use client";

import { useEffect, useState } from "react";
import {
  Folder,
  FileText,
  ArrowLeft,
  House,
  Trash2,
  FolderPlus,
  Save,
  Pencil,
} from "lucide-react";
import { useFSStore, type FileNode } from "@/lib/stores";
import { sounds } from "@/lib/sound";
import { cn } from "@/lib/utils";
import { useToastStore, useWindowStore } from "@/lib/stores";
import { setPendingFile } from "@/lib/handoff";

export function FilesApp({ winId }: { winId?: string }) {
  const { tree, writeFile, createFolder, deleteNode, renameNode } = useFSStore();
  const [dir, setDir] = useState("/home");
  const [selected, setSelected] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const openApp = useWindowStore((s) => s.openApp);
  const setWinTitle = useWindowStore((s) => s.setTitle);
  const toast = useToastStore((s) => s.toast);

  useEffect(() => {
    setWinTitle(winId ?? "", dir === "/home" ? "Files — Home" : `Files — ${dir}`);
  }, [dir, winId, setWinTitle]);

  const children = tree[dir] ?? [];
  const breadcrumbs = dir.split("/").filter(Boolean);

  const openNode = (node: FileNode) => {
    sounds.open();
    if (node.kind === "folder") {
      const path = dir === "/" ? `/${node.name}` : `${dir}/${node.name}`;
      setDir(path);
    } else if (node.kind === "text") {
      openApp("notepad", { title: `${node.name} — Notepad` });
      // pass file content via a global handoff (survives the mount race)
      setPendingFile({ dir, name: node.name, content: node.content ?? "" });
      window.dispatchEvent(
        new CustomEvent("coolkid-openfile", {
          detail: { dir, name: node.name, content: node.content ?? "" },
        })
      );
    } else if (node.kind === "app" && node.app) {
      openApp(node.app, { title: node.name });
    }
  };

  const crumbs = [{ label: "Home", path: "/home" }];
  let acc = "";
  for (const b of breadcrumbs.slice(1)) {
    acc += `/${b}`;
    crumbs.push({ label: b, path: acc });
  }

  return (
    <div className="flex h-full min-h-0 flex-col bg-zinc-50 dark:bg-[#141418]">
      {/* toolbar */}
      <div className="flex shrink-0 items-center gap-1 border-b border-black/5 bg-white px-2 py-1.5 dark:border-white/5 dark:bg-[#1e1e24]">
        <button
          aria-label="Back"
          disabled={dir === "/home"}
          className="grid size-8 place-items-center rounded-full text-zinc-600 enabled:hover:bg-black/10 disabled:opacity-30 dark:text-zinc-300 dark:enabled:hover:bg-white/10"
          onClick={() => setDir(crumbs[crumbs.length - 2]?.path ?? "/home")}
        >
          <ArrowLeft size={15} />
        </button>
        <button
          aria-label="Home"
          className="grid size-8 place-items-center rounded-full text-zinc-600 hover:bg-black/10 dark:text-zinc-300 dark:hover:bg-white/10"
          onClick={() => setDir("/home")}
        >
          <House size={14} />
        </button>
        <div className="mx-2 flex min-w-0 flex-1 items-center gap-1 overflow-x-auto rounded-full border border-black/10 bg-black/5 px-3 py-1 text-[12px] dark:border-white/10 dark:bg-white/5">
          {crumbs.map((c, i) => (
            <span key={c.path} className="flex items-center gap-1 whitespace-nowrap">
              {i > 0 && <span className="text-zinc-400">/</span>}
              <button
                className="rounded px-1 text-zinc-600 hover:bg-black/10 dark:text-zinc-300 dark:hover:bg-white/10"
                onClick={() => setDir(c.path)}
              >
                {c.label}
              </button>
            </span>
          ))}
        </div>
        <button
          aria-label="New folder"
          className="grid size-8 place-items-center rounded-full text-zinc-600 hover:bg-black/10 dark:text-zinc-300 dark:hover:bg-white/10"
          onClick={() => {
            const name = `New Folder ${(tree[dir]?.length ?? 0) + 1}`;
            createFolder(dir, name);
            sounds.click();
            toast("Folder created", name);
          }}
        >
          <FolderPlus size={15} />
        </button>
      </div>

      {/* file grid */}
      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        <div className="grid grid-cols-[repeat(auto-fill,minmax(96px,1fr))] gap-2">
          {children.map((node) => (
            <div
              key={node.id}
              className={cn(
                "group relative flex cursor-pointer flex-col items-center gap-2 rounded-xl p-3 transition",
                selected === node.id
                  ? "bg-[var(--accent)]/20 ring-1 ring-[var(--accent)]"
                  : "hover:bg-black/5 dark:hover:bg-white/5"
              )}
              onClick={() => setSelected(node.id)}
              onDoubleClick={() => openNode(node)}
            >
              {node.kind === "folder" ? (
                <Folder size={40} className="fill-amber-400/30 text-amber-500" />
              ) : node.kind === "text" ? (
                <FileText size={40} className="text-sky-500 dark:text-sky-400" />
              ) : (
                <Save size={40} className="text-emerald-500" />
              )}
              {editing === node.id ? (
                <input
                  autoFocus
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  onBlur={() => {
                    renameNode(dir, node.id, editName.trim() || node.name);
                    setEditing(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      renameNode(dir, node.id, editName.trim() || node.name);
                      setEditing(null);
                    }
                  }}
                  className="w-full rounded border border-black/10 bg-white text-center text-[11px] outline-none dark:border-white/20 dark:bg-white/10 dark:text-zinc-100"
                  onClick={(e) => e.stopPropagation()}
                />
              ) : (
                <span className="w-full truncate text-center text-[11px] font-medium text-zinc-700 dark:text-zinc-300">
                  {node.name}
                </span>
              )}
              {/* hover actions */}
              <div className="absolute right-1 top-1 hidden gap-0.5 group-hover:flex">
                <button
                  aria-label="Rename"
                  className="rounded-md bg-white/90 p-1 text-zinc-500 shadow hover:text-zinc-800 dark:bg-black/60 dark:text-zinc-400"
                  onClick={(e) => {
                    e.stopPropagation();
                    setEditing(node.id);
                    setEditName(node.name);
                  }}
                >
                  <Pencil size={11} />
                </button>
                <button
                  aria-label="Delete"
                  className="rounded-md bg-white/90 p-1 text-zinc-500 shadow hover:text-red-500 dark:bg-black/60 dark:text-zinc-400"
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteNode(dir, node.id);
                    sounds.close();
                    toast("Deleted", node.name);
                  }}
                >
                  <Trash2 size={11} />
                </button>
              </div>
            </div>
          ))}
          {children.length === 0 && (
            <p className="col-span-full py-16 text-center text-sm text-zinc-400">
              This folder is empty
            </p>
          )}
        </div>
      </div>

      {/* status bar */}
      <div className="shrink-0 border-t border-black/5 bg-white px-3 py-1 text-[11px] text-zinc-400 dark:border-white/5 dark:bg-[#1e1e24]">
        {children.length} item{children.length === 1 ? "" : "s"} · Coolkid Files
      </div>
    </div>
  );
}
