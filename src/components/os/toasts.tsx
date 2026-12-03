"use client";

import { useToastStore } from "@/lib/stores";
import { CheckCircle2, Info, X } from "lucide-react";
import { cn } from "@/lib/utils";

export function OsToasts() {
  const { toasts, dismiss } = useToastStore();
  return (
    <div className="pointer-events-none fixed bottom-[70px] right-3 z-[80] flex flex-col gap-2">
      {toasts.map((t) => (
        <div
          key={t.id}
          role="status"
          className={cn(
            "pointer-events-auto flex w-72 items-start gap-3 rounded-xl border border-black/10 bg-white/95 p-3 shadow-2xl backdrop-blur-xl ck-pop",
            "dark:border-white/10 dark:bg-[#1c1c22]/95"
          )}
        >
          <Info size={16} className="mt-0.5 shrink-0 text-[var(--accent)]" />
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-semibold text-zinc-800 dark:text-zinc-100">{t.title}</p>
            {t.description && (
              <p className="mt-0.5 line-clamp-2 text-[12px] text-zinc-500 dark:text-zinc-400">
                {t.description}
              </p>
            )}
          </div>
          <button
            aria-label="Dismiss notification"
            className="rounded-md p-1 text-zinc-400 hover:bg-black/5 hover:text-zinc-600 dark:hover:bg-white/10"
            onClick={() => dismiss(t.id)}
          >
            <X size={13} />
          </button>
        </div>
      ))}
    </div>
  );
}
