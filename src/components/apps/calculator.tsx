"use client";

import { useEffect, useState } from "react";
import { sounds } from "@/lib/sound";
import { cn } from "@/lib/utils";

type Op = "+" | "-" | "×" | "÷" | null;

function Btn({
  label,
  onClick,
  variant = "num",
  wide,
}: {
  label: string;
  onClick: () => void;
  variant?: "num" | "op" | "fn" | "eq";
  wide?: boolean;
}) {
  return (
    <button
      className={cn(
        "rounded-xl text-lg font-medium transition active:scale-90",
        wide ? "col-span-2" : "",
        variant === "num" && "bg-zinc-100 text-zinc-800 hover:bg-zinc-200 dark:bg-white/10 dark:text-zinc-100 dark:hover:bg-white/20",
        variant === "op" && "bg-black/5 text-[var(--accent)] hover:bg-black/10 dark:bg-white/5 dark:hover:bg-white/10",
        variant === "fn" && "bg-black/5 text-zinc-500 hover:bg-black/10 dark:bg-white/5 dark:text-zinc-400 dark:hover:bg-white/10",
        variant === "eq" && "bg-[var(--accent)] text-zinc-950 hover:brightness-110"
      )}
      onClick={onClick}
    >
      {label}
    </button>
  );
}

export function CalculatorApp() {
  const [display, setDisplay] = useState("0");
  const [acc, setAcc] = useState<number | null>(null);
  const [op, setOp] = useState<Op>(null);
  const [fresh, setFresh] = useState(true);
  const [history, setHistory] = useState<string[]>([]);

  const num = (d: string) => {
    sounds.click();
    if (fresh) {
      setDisplay(d === "." ? "0." : d);
      setFresh(false);
    } else {
      if (d === "." && display.includes(".")) return;
      setDisplay(display === "0" && d !== "." ? d : display + d);
    }
  };

  const apply = (a: number, b: number, o: Op): number => {
    switch (o) {
      case "+": return a + b;
      case "-": return a - b;
      case "×": return a * b;
      case "÷": return b === 0 ? NaN : a / b;
      default: return b;
    }
  };

  const setOperator = (o: Op) => {
    sounds.click();
    const cur = parseFloat(display);
    if (acc !== null && op && !fresh) {
      const r = apply(acc, cur, op);
      setAcc(r);
      setDisplay(format(r));
    } else {
      setAcc(cur);
    }
    setOp(o);
    setFresh(true);
  };

  const equals = () => {
    sounds.click();
    const cur = parseFloat(display);
    if (acc === null || !op) return;
    const r = apply(acc, cur, op);
    setHistory((h) => [`${format(acc)} ${op} ${format(cur)} = ${format(r)}`, ...h].slice(0, 6));
    setDisplay(format(r));
    setAcc(null);
    setOp(null);
    setFresh(true);
  };

  const clear = () => {
    sounds.click();
    setDisplay("0");
    setAcc(null);
    setOp(null);
    setFresh(true);
  };

  const format = (n: number): string => {
    if (!isFinite(n)) return "Error";
    const s = parseFloat(n.toPrecision(12)).toString();
    return s.length > 14 ? n.toExponential(6) : s;
  };

  /* keyboard support */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = e.key;
      if (/^[0-9]$/.test(k)) num(k);
      else if (k === ".") num(".");
      else if (k === "+") setOperator("+");
      else if (k === "-") setOperator("-");
      else if (k === "*") setOperator("×");
      else if (k === "/") setOperator("÷");
      else if (k === "Enter" || k === "=") equals();
      else if (k === "Escape") clear();
      else if (k === "Backspace") {
        setDisplay((d) => (d.length <= 1 ? "0" : d.slice(0, -1)));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [display, acc, op, fresh]);

  return (
    <div className="flex h-full flex-col bg-white dark:bg-[#141418]">
      <div className="flex min-h-0 flex-1 flex-col justify-end px-4 pt-3">
        <div className="mb-2 max-h-20 overflow-y-auto text-right text-[11px] leading-relaxed text-zinc-400">
          {history.map((h, i) => (
            <div key={i} className="truncate">{h}</div>
          ))}
        </div>
        <div className="text-right text-[13px] text-zinc-400">
          {acc !== null && op ? `${format(acc)} ${op}` : "\u00A0"}
        </div>
        <div className="mb-3 truncate text-right text-[40px] font-light leading-none tabular-nums text-zinc-900 dark:text-white">
          {display}
        </div>
      </div>
      <div className="grid shrink-0 grid-cols-4 gap-2 p-3">
        <Btn label="C" variant="fn" onClick={clear} />
        <Btn label="±" variant="fn" onClick={() => setDisplay((d) => format(-parseFloat(d)))} />
        <Btn label="%" variant="fn" onClick={() => setDisplay((d) => format(parseFloat(d) / 100))} />
        <Btn label="÷" variant="op" onClick={() => setOperator("÷")} />
        <Btn label="7" onClick={() => num("7")} />
        <Btn label="8" onClick={() => num("8")} />
        <Btn label="9" onClick={() => num("9")} />
        <Btn label="×" variant="op" onClick={() => setOperator("×")} />
        <Btn label="4" onClick={() => num("4")} />
        <Btn label="5" onClick={() => num("5")} />
        <Btn label="6" onClick={() => num("6")} />
        <Btn label="−" variant="op" onClick={() => setOperator("-")} />
        <Btn label="1" onClick={() => num("1")} />
        <Btn label="2" onClick={() => num("2")} />
        <Btn label="3" onClick={() => num("3")} />
        <Btn label="+" variant="op" onClick={() => setOperator("+")} />
        <Btn label="0" wide onClick={() => num("0")} />
        <Btn label="." onClick={() => num(".")} />
        <Btn label="=" variant="eq" onClick={equals} />
      </div>
    </div>
  );
}
