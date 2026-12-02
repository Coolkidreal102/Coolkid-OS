"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { sounds } from "@/lib/sound";
import { cn } from "@/lib/utils";

type P = { x: number; y: number };
const GRID = 17;

const SPEEDS = { Easy: 130, Normal: 95, Fast: 62 } as const;
type SpeedName = keyof typeof SPEEDS;

export function SnakeApp() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [running, setRunning] = useState(false);
  const [over, setOver] = useState(false);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(0);
  const [speedName, setSpeedName] = useState<SpeedName>("Normal");
  const dirRef = useRef<P>({ x: 1, y: 0 });
  const stateRef = useRef({ snake: [{ x: 8, y: 8 }] as P[], food: { x: 12, y: 8 } as P });
  const touchStart = useRef<P | null>(null);

  const reset = useCallback(() => {
    stateRef.current = {
      snake: [
        { x: 8, y: 8 },
        { x: 7, y: 8 },
        { x: 6, y: 8 },
      ],
      food: { x: 12, y: 8 },
    };
    dirRef.current = { x: 1, y: 0 };
    setScore(0);
    setOver(false);
    setRunning(true);
  }, []);

  const turn = useCallback((d: P) => {
    const cur = dirRef.current;
    if (cur.x === -d.x && cur.y === -d.y) return; // no 180
    if (cur.x === d.x && cur.y === d.y) return;
    dirRef.current = d;
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      switch (e.key) {
        case "ArrowUp": case "w": turn({ x: 0, y: -1 }); e.preventDefault(); break;
        case "ArrowDown": case "s": turn({ x: 0, y: 1 }); e.preventDefault(); break;
        case "ArrowLeft": case "a": turn({ x: -1, y: 0 }); e.preventDefault(); break;
        case "ArrowRight": case "d": turn({ x: 1, y: 0 }); e.preventDefault(); break;
        case "Enter": if (over) reset(); break;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [over, reset, turn]);

  const draw = useCallback(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    const cell = cv.width / GRID;
    const accent =
      getComputedStyle(document.documentElement).getPropertyValue("--accent") || "#a78bfa";

    ctx.fillStyle = "#0c0c12";
    ctx.fillRect(0, 0, cv.width, cv.height);

    // faint grid
    ctx.strokeStyle = "rgba(255,255,255,0.03)";
    for (let i = 1; i < GRID; i++) {
      ctx.beginPath();
      ctx.moveTo(i * cell, 0);
      ctx.lineTo(i * cell, cv.height);
      ctx.moveTo(0, i * cell);
      ctx.lineTo(cv.width, i * cell);
      ctx.stroke();
    }

    const st = stateRef.current;
    // food
    ctx.fillStyle = "#fb7185";
    ctx.beginPath();
    ctx.arc((st.food.x + 0.5) * cell, (st.food.y + 0.5) * cell, cell * 0.38, 0, Math.PI * 2);
    ctx.fill();

    // snake
    st.snake.forEach((s, i) => {
      ctx.fillStyle = i === 0 ? accent : `rgba(167,139,250,${Math.max(0.35, 1 - i * 0.06)})`;
      ctx.beginPath();
      ctx.roundRect(s.x * cell + 1, s.y * cell + 1, cell - 2, cell - 2, 4);
      ctx.fill();
    });
  }, []);

  /* game loop */
  useEffect(() => {
    if (!running) return;
    const speed = SPEEDS[speedName];
    const iv = setInterval(() => {
      const st = stateRef.current;
      const head = st.snake[0];
      const nx = head.x + dirRef.current.x;
      const ny = head.y + dirRef.current.y;

      // wall or self collision
      if (
        nx < 0 || ny < 0 || nx >= GRID || ny >= GRID ||
        st.snake.some((s) => s.x === nx && s.y === ny)
      ) {
        setRunning(false);
        setOver(true);
        sounds.close();
        setBest((b) => Math.max(b, score));
        return;
      }

      const grew = nx === st.food.x && ny === st.food.y;
      st.snake.unshift({ x: nx, y: ny });
      if (grew) {
        setScore((s) => s + 1);
        sounds.toast();
        let f: P;
        do {
          f = { x: Math.floor(Math.random() * GRID), y: Math.floor(Math.random() * GRID) };
        } while (st.snake.some((s) => s.x === f.x && s.y === f.y));
        st.food = f;
      } else {
        st.snake.pop();
      }
      draw();
    }, speed);
    return () => clearInterval(iv);
  }, [running, speedName, score, draw]);

  useEffect(() => {
    draw();
  }, [score, over, running, draw]);

  const onPad = (d: P) => () => {
    turn(d);
  };

  const onTouch = (e: React.TouchEvent) => {
    const t = e.touches[0];
    if (e.type === "touchstart") {
      touchStart.current = { x: t.clientX, y: t.clientY };
    } else if (e.type === "touchend" && touchStart.current) {
      const dx = t.clientX - touchStart.current.x;
      const dy = t.clientY - touchStart.current.y;
      if (Math.abs(dx) > Math.abs(dy)) turn({ x: Math.sign(dx), y: 0 });
      else if (Math.abs(dy) > 8) turn({ x: 0, y: Math.sign(dy) });
      touchStart.current = null;
    }
  };

  return (
    <div className="flex h-full flex-col items-center gap-3 overflow-y-auto bg-[#0c0c12] p-4 text-zinc-200">
      <div className="flex w-full items-center justify-between">
        <div>
          <p className="text-[11px] uppercase tracking-widest text-zinc-500">Score</p>
          <p className="text-2xl font-bold tabular-nums" style={{ color: "var(--accent)" }}>{score}</p>
        </div>
        <p className="text-lg font-semibold text-emerald-400">🐍 Cool Snake</p>
        <div className="text-right">
          <p className="text-[11px] uppercase tracking-widest text-zinc-500">Best</p>
          <p className="text-2xl font-bold tabular-nums text-zinc-300">{best}</p>
        </div>
      </div>

      <div className="relative">
        <canvas
          ref={canvasRef}
          width={340}
          height={340}
          className="touch-none rounded-xl border border-white/10"
          onTouchStart={onTouch}
          onTouchEnd={onTouch}
        />
        {(over || !running) && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-xl bg-black/70 backdrop-blur-sm">
            {over ? (
              <>
                <p className="text-xl font-bold text-rose-400">Game Over!</p>
                <p className="text-sm text-zinc-400">You scored {score} 🏆</p>
              </>
            ) : (
              <p className="text-sm text-zinc-400">Ready to play?</p>
            )}
            <button
              onClick={reset}
              className="rounded-full bg-[var(--accent)] px-6 py-2 text-sm font-bold text-zinc-950 transition hover:brightness-110 active:scale-95"
            >
              {over ? "Play again" : "Start game"}
            </button>
            <p className="text-[11px] text-zinc-500">Arrows / WASD to move · Enter to restart</p>
          </div>
        )}
      </div>

      <div className="flex items-center gap-2">
        {(Object.keys(SPEEDS) as SpeedName[]).map((s) => (
          <button
            key={s}
            onClick={() => setSpeedName(s)}
            className={cn(
              "rounded-full px-3 py-1 text-[11px] font-medium transition",
              speedName === s
                ? "bg-[var(--accent)] text-zinc-950"
                : "bg-white/10 text-zinc-400 hover:bg-white/20"
            )}
          >
            {s}
          </button>
        ))}
      </div>

      {/* touch dpad */}
      <div className="grid grid-cols-3 gap-1.5 sm:hidden">
        <span />
        <DPadBtn label="▲" onPress={onPad({ x: 0, y: -1 })} />
        <span />
        <DPadBtn label="◀" onPress={onPad({ x: -1, y: 0 })} />
        <DPadBtn label="▼" onPress={onPad({ x: 0, y: 1 })} />
        <DPadBtn label="▶" onPress={onPad({ x: 1, y: 0 })} />
      </div>
    </div>
  );
}

function DPadBtn({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <button
      className="grid size-14 place-items-center rounded-xl bg-white/10 text-lg text-zinc-300 active:bg-white/25"
      onPointerDown={onPress}
      aria-label={`Move ${label}`}
    >
      {label}
    </button>
  );
}
