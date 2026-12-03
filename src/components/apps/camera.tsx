"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Camera as CameraIcon,
  CameraOff,
  Circle,
  Download,
  Play,
  Trash2,
  Video,
  AlertTriangle,
} from "lucide-react";
import { sounds } from "@/lib/sound";
import { cn } from "@/lib/utils";

interface Shot {
  id: number;
  url: string;
  at: string;
}

export function CameraApp() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [shots, setShots] = useState<Shot[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState(true);
  const [live, setLive] = useState(false);

  const start = useCallback(async () => {
    setStarting(true);
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      streamRef.current = stream;
      setLive(true);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        void videoRef.current.play();
      }
    } catch (e) {
      setLive(false);
      setError(
        e instanceof Error && e.name === "NotAllowedError"
          ? "Camera permission was denied — allow it in your browser and retry"
          : "No camera found on this device"
      );
    } finally {
      setStarting(false);
    }
  }, []);

  useEffect(() => {
    void start();
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, [start]);

  const capture = () => {
    const v = videoRef.current;
    if (!v || !v.videoWidth) return;
    sounds.toast();
    const canvas = document.createElement("canvas");
    // snap at half resolution to keep shots light
    canvas.width = v.videoWidth;
    canvas.height = v.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1); // keep the mirror preview users see
    ctx.drawImage(v, 0, 0);
    const url = canvas.toDataURL("image/jpeg", 0.85);
    setShots((s) =>
      [{ id: Date.now(), url, at: new Date().toLocaleTimeString() }, ...s].slice(0, 12)
    );
  };

  const stop = () => {
    sounds.close();
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setLive(false);
    if (videoRef.current) videoRef.current.srcObject = null;
  };

  const download = (shot: Shot) => {
    sounds.click();
    const a = document.createElement("a");
    a.href = shot.url;
    a.download = `coolkid-photo-${shot.id}.jpg`;
    a.click();
  };

  return (
    <div className="flex h-full min-h-0 flex-col bg-black text-white">
      <div className="flex shrink-0 items-center gap-3 border-b border-white/10 px-4 py-3">
        <span className="grid size-7 place-items-center rounded-lg bg-gradient-to-br from-zinc-400 to-zinc-600">
          <CameraIcon size={14} className="text-white" />
        </span>
        <span className="text-[15px] font-bold tracking-tight">Camera</span>
        {!live && !starting && !error && (
          <button
            onClick={() => void start()}
            className="ml-auto flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-[12px] font-medium transition hover:bg-white/20"
          >
            <Play size={12} /> Start camera
          </button>
        )}
      </div>

      <div className="relative min-h-0 flex-1">
        <video
          ref={videoRef}
          playsInline
          muted
          autoPlay
          className="absolute inset-0 size-full -scale-x-100 object-cover"
        />

        {starting && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/80">
            <Video size={26} className="animate-pulse text-zinc-400" />
            <p className="text-[12px] text-zinc-400">Starting camera…</p>
          </div>
        )}

        {error && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/85 px-8 text-center">
            <AlertTriangle size={26} className="text-amber-400" />
            <p className="text-[13px] text-zinc-300">{error}</p>
            <button
              onClick={() => void start()}
              className="rounded-full bg-white/10 px-4 py-1.5 text-[12px] font-medium transition hover:bg-white/20"
            >
              Retry
            </button>
          </div>
        )}
      </div>

      {/* controls */}
      <div className="flex shrink-0 items-center justify-center gap-4 border-t border-white/10 px-4 py-3">
        <button
          onClick={stop}
          aria-label="Stop camera"
          disabled={!live}
          className="grid size-11 place-items-center rounded-full bg-white/10 text-zinc-300 transition hover:bg-white/20 disabled:opacity-30"
        >
          <CameraOff size={18} />
        </button>
        <button
          onClick={capture}
          aria-label="Take photo"
          disabled={!!error || starting}
          className="group grid size-16 place-items-center rounded-full bg-white/10 transition active:scale-90 disabled:opacity-30"
        >
          <span className="grid size-[52px] place-items-center rounded-full bg-gradient-to-br from-rose-400 to-red-600 shadow-lg transition group-hover:brightness-110">
            <Circle size={10} className="fill-white text-white" />
          </span>
        </button>
        <span className="text-[11px] text-zinc-500 tabular-nums">
          {shots.length}/12
        </span>
      </div>

      {/* gallery */}
      {shots.length > 0 && (
        <div className="shrink-0 border-t border-white/10 px-3 py-2">
          <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
            This session
          </p>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {shots.map((s) => (
              <div key={s.id} className="group relative shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={s.url}
                  alt={`Photo taken ${s.at}`}
                  className={cn(
                    "size-16 rounded-lg border border-white/15 object-cover"
                  )}
                />
                <div className="absolute inset-0 flex items-center justify-center gap-1.5 rounded-lg bg-black/60 opacity-0 transition group-hover:opacity-100">
                  <button
                    onClick={() => download(s)}
                    aria-label="Download photo"
                    className="grid size-6 place-items-center rounded-full bg-white/20"
                  >
                    <Download size={11} />
                  </button>
                  <button
                    onClick={() => {
                      sounds.click();
                      setShots((all) => all.filter((x) => x.id !== s.id));
                    }}
                    aria-label="Delete photo"
                    className="grid size-6 place-items-center rounded-full bg-white/20"
                  >
                    <Trash2 size={11} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
