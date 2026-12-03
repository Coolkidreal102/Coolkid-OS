"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useWindowStore, type AppId, type OSWindow } from "@/lib/stores";
import { sounds } from "@/lib/sound";
import { cn } from "@/lib/utils";
import { KioskControls } from "@/components/apps/webapp";

function KioskButtons({ title, winId }: { title: string; winId: string }) {
  return <KioskControls title={title} winId={winId} />;
}

export const MENUBAR_H = 34;
export const TASKBAR_H = 60;
const MIN_W = 380;
const MIN_H = 260;
const SNAP_EDGE = 14;

interface WindowProps {
  win: OSWindow;
  renderApp: (appId: AppId, winId: string) => React.ReactNode;
}

export function OSWindow({ win, renderApp }: WindowProps) {
  const {
    focusWindow,
    closeWindow,
    minimizeWindow,
    toggleMaximize,
    moveWindow,
    resizeWindow,
  } = useWindowStore();
  const [dragging, setDragging] = useState(false);
  const [resizing, setResizing] = useState<null | "se" | "e" | "s">(null);
  const dragRef = useRef({ ox: 0, oy: 0 });
  const sizeRef = useRef({ w: 0, h: 0 });
  const onSnap = useRef<null | "left" | "right" | "max">(null);
  const winId = win.id;

  /* ---------------- dragging via window-level listeners (capture-proof) ---------------- */
  useEffect(() => {
    if (!dragging) return;
    const onMove = (e: PointerEvent) => {
      const nx = e.clientX - dragRef.current.ox;
      const ny = Math.max(
        MENUBAR_H,
        Math.min(e.clientY - dragRef.current.oy, window.innerHeight - TASKBAR_H - 40)
      );
      moveWindow(winId, nx, ny);
      if (e.clientX <= SNAP_EDGE) onSnap.current = "left";
      else if (e.clientX >= window.innerWidth - SNAP_EDGE) onSnap.current = "right";
      else if (e.clientY <= MENUBAR_H + 4) onSnap.current = "max";
      else onSnap.current = null;
    };
    const onUp = () => {
      setDragging(false);
      const snap = onSnap.current;
      onSnap.current = null;
      const w = useWindowStore.getState().windows.find((x) => x.id === winId);
      if (!w || snap === null) return;
      if (snap === "left" || snap === "right") {
        useWindowStore.getState().setPrevRect(winId, { x: w.x, y: w.y, w: w.w, h: w.h });
        moveWindow(winId, snap === "left" ? 0 : Math.floor(window.innerWidth / 2), MENUBAR_H);
        resizeWindow(
          winId,
          Math.floor(window.innerWidth / 2),
          window.innerHeight - MENUBAR_H - TASKBAR_H
        );
      } else if (snap === "max") {
        useWindowStore.getState().toggleMaximize(winId);
      }
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, [dragging, winId, moveWindow, resizeWindow]);

  const onHeaderPointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest("[data-nodrag]")) return;
    focusWindow(win.id);
    if (win.maximized) {
      toggleMaximize(win.id);
      return;
    }
    dragRef.current = { ox: e.clientX - win.x, oy: e.clientY - win.y };
    setDragging(true);
  };

  /* ---------------- resizing via window-level listeners ---------------- */
  useEffect(() => {
    if (!resizing) return;
    const onMove = (e: PointerEvent) => {
      const cur = useWindowStore.getState().windows.find((x) => x.id === winId);
      if (!cur) return;
      const nw = Math.max(MIN_W, sizeRef.current.w + e.clientX - dragRef.current.ox);
      const nh = Math.max(MIN_H, sizeRef.current.h + e.clientY - dragRef.current.oy);
      if (resizing === "se") {
        resizeWindow(winId, nw, nh);
      } else if (resizing === "e") {
        resizeWindow(winId, nw, cur.h);
      } else if (resizing === "s") {
        resizeWindow(winId, cur.w, nh);
      }
    };
    const onUp = () => setResizing(null);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, [resizing, winId, resizeWindow]);

  const onResizePointerDown = (e: React.PointerEvent, dir: "se" | "e" | "s") => {
    e.stopPropagation();
    focusWindow(win.id);
    dragRef.current = { ox: e.clientX, oy: e.clientY };
    sizeRef.current = { w: win.w, h: win.h };
    setResizing(dir);
  };

  /* ---------------- keep window in viewport ---------------- */
  const clamp = useCallback(() => {
    const w = useWindowStore.getState().windows.find((x) => x.id === win.id);
    if (!w || w.maximized) return;
    const maxX = window.innerWidth - Math.min(w.w, 400);
    const maxY = window.innerHeight - 100;
    const minX = -(w.w - 140); // keep at least 140px visible on the left
    let { x, y } = w;
    if (x > maxX) x = Math.max(0, maxX);
    if (x < minX) x = minX;
    if (y > maxY) y = Math.max(MENUBAR_H, maxY);
    if (x !== w.x || y !== w.y) moveWindow(win.id, x, y);
  }, [win.id, moveWindow]);

  useEffect(() => {
    const id = setTimeout(clamp, 600);
    return () => clearTimeout(id);
  }, [clamp]);

  const style: React.CSSProperties = win.maximized
    ? { left: 0, top: MENUBAR_H, width: "100%", height: `calc(100% - ${MENUBAR_H + TASKBAR_H}px)`, zIndex: win.z }
    : { left: win.x, top: win.y, width: win.w, height: win.h, zIndex: win.z };

  return (
    <div
      className={cn(
        "ck-win absolute flex-col overflow-hidden rounded-xl border border-black/10 shadow-2xl",
        "bg-white/95 text-zinc-800 dark:border-white/10 dark:bg-[#1c1c22]/95"
      )}
      style={style}
      onPointerDown={() => focusWindow(win.id)}
    >
      {/* title bar — hidden in kiosk mode, replaced by a hover strip */}
      {win.chromeless ? (
        <div
          className="group absolute inset-x-0 top-0 z-40 h-5"
          onPointerDown={onHeaderPointerDown}
        >
          <div
            data-nodrag
            className="pointer-events-none absolute inset-x-0 top-0 flex h-5 items-center gap-2 bg-black/80 px-3 opacity-0 backdrop-blur transition group-hover:pointer-events-auto group-hover:opacity-100"
          >
            <KioskButtons title={win.title} winId={win.id} />
          </div>
        </div>
      ) : (
      <div
        className={cn(
          "relative z-20 flex h-9 shrink-0 select-none items-center gap-2 border-b border-black/5 px-3",
          "bg-zinc-100/90 dark:bg-[#26262e]/90 dark:border-white/5",
          !win.maximized && "cursor-grab",
          dragging && "cursor-grabbing"
        )}
        onPointerDown={onHeaderPointerDown}
        onDoubleClick={() => toggleMaximize(win.id)}
      >
        <div className="flex items-center gap-2" data-nodrag>
          <button
            aria-label="Close window"
            className="group grid size-3 place-items-center rounded-full bg-[#ff5f57] transition hover:brightness-110"
            onClick={() => {
              sounds.close();
              closeWindow(win.id);
            }}
          >
            <span className="hidden text-[7px] font-black leading-none text-black/70 group-hover:block">x</span>
          </button>
          <button
            aria-label="Minimize window"
            className="group grid size-3 place-items-center rounded-full bg-[#febc2e] transition hover:brightness-110"
            onClick={() => {
              sounds.click();
              minimizeWindow(win.id);
            }}
          >
            <span className="hidden text-[8px] font-black leading-none text-black/70 group-hover:block">-</span>
          </button>
          <button
            aria-label="Maximize window"
            className="group grid size-3 place-items-center rounded-full bg-[#28c840] transition hover:brightness-110"
            onClick={() => {
              sounds.click();
              toggleMaximize(win.id);
            }}
          >
            <span className="hidden text-[7px] font-black leading-none text-black/70 group-hover:block">+</span>
          </button>
        </div>
        <div className="pointer-events-none absolute inset-x-0 select-none text-center text-xs font-medium text-zinc-600 dark:text-zinc-300">
          {win.title}
        </div>
      </div>
      )}

      {/* body */}
      <div
        className={cn(
          "relative min-h-0 flex-1 bg-white dark:bg-[#141418]",
          (dragging || resizing) && "ck-disable-children"
        )}
      >
        {renderApp(win.appId, win.id)}
      </div>

      {/* resize handles */}
      {!win.maximized && (
        <>
          <div
            className="absolute bottom-0 right-0 z-30 size-4 cursor-se-resize"
            onPointerDown={(e) => onResizePointerDown(e, "se")}
          />
          <div
            className="absolute bottom-0 right-2 z-30 h-1.5 w-[70%] cursor-s-resize"
            onPointerDown={(e) => onResizePointerDown(e, "s")}
          />
          <div
            className="absolute bottom-2 right-0 z-30 h-[60%] w-1.5 cursor-e-resize"
            onPointerDown={(e) => onResizePointerDown(e, "e")}
          />
        </>
      )}
    </div>
  );
}
