"use client";

import { useEffect, useState } from "react";
import { Save, FileText } from "lucide-react";
import { useFSStore, useToastStore, useWindowStore } from "@/lib/stores";
import { sounds } from "@/lib/sound";
import { takePendingFile } from "@/lib/handoff";

export function NotepadApp({ winId }: { winId?: string }) {
  const { writeFile } = useFSStore();
  const setWinTitle = useWindowStore((s) => s.setTitle);
  const toast = useToastStore((s) => s.toast);

  const [text, setText] = useState("");
  const [name, setName] = useState("untitled.txt");
  const [dir, setDir] = useState("/home/Documents");
  const [saved, setSaved] = useState(true);

  /* listen for files opened from the Files app */
  useEffect(() => {
    const apply = (d: { dir: string; name: string; content: string }) => {
      setText(d.content);
      setName(d.name);
      setDir(d.dir);
      setSaved(true);
    };
    const onOpen = (e: Event) => {
      apply((e as CustomEvent).detail);
    };
    const pending = takePendingFile();
    if (pending) apply(pending);
    window.addEventListener("coolkid-openfile", onOpen);
    return () => window.removeEventListener("coolkid-openfile", onOpen);
  }, []);

  useEffect(() => {
    setWinTitle(winId ?? "", `${saved ? "" : "• "}${name} — Notepad`);
  }, [name, saved, winId, setWinTitle]);

  const save = () => {
    writeFile(dir, name, text);
    setSaved(true);
    sounds.toast();
    toast("Saved", `${name} → ${dir}`);
  };

  const words = text.trim() ? text.trim().split(/\s+/).length : 0;

  return (
    <div className="flex h-full min-h-0 flex-col bg-white dark:bg-[#141418]">
      <div className="flex shrink-0 items-center gap-2 border-b border-black/5 bg-zinc-50 px-3 py-1.5 dark:border-white/5 dark:bg-[#1e1e24]">
        <FileText size={14} className="text-zinc-400" />
        <input
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setSaved(false);
          }}
          className="w-44 rounded-md border border-transparent bg-transparent px-2 py-0.5 text-[12px] font-medium text-zinc-700 outline-none hover:border-black/10 focus:border-[var(--accent)] dark:text-zinc-200 dark:hover:border-white/10"
          aria-label="File name"
        />
        <span className="text-[11px] text-zinc-400">{saved ? "saved" : "unsaved changes"}</span>
        <button
          onClick={save}
          className="ml-auto flex items-center gap-1.5 rounded-full bg-[var(--accent)] px-3.5 py-1 text-[12px] font-semibold text-zinc-950 transition hover:brightness-110 active:scale-95"
        >
          <Save size={12} /> Save
        </button>
      </div>
      <textarea
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setSaved(false);
        }}
        placeholder="Start typing your notes..."
        aria-label="Text editor"
        className="min-h-0 flex-1 resize-none bg-white p-4 font-mono text-[13px] leading-relaxed text-zinc-800 outline-none placeholder:text-zinc-300 dark:bg-[#141418] dark:text-zinc-200 dark:placeholder:text-zinc-600"
      />
      <div className="shrink-0 border-t border-black/5 bg-zinc-50 px-3 py-1 text-[11px] text-zinc-400 dark:border-white/5 dark:bg-[#1e1e24]">
        {words} words · {text.length} chars · saves to {dir}
      </div>
    </div>
  );
}
