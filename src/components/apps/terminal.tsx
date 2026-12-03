"use client";

import { useEffect, useRef, useState } from "react";
import { useFSStore, useWindowStore, type AppId } from "@/lib/stores";
import { sounds } from "@/lib/sound";
import { APP_MAP, appOpenOpts } from "@/lib/apps";
import { setPendingBrowse } from "@/lib/handoff";

interface Line {
  text: string;
  kind: "in" | "out" | "err" | "ok";
}

const BANNER = `  ____  _         _       _ _
 / ___|| |__   __| | ___ | | |
 \\___ \\| '_ \\ / _\` |/ _ \\| | |
  ___) | | | | (_| |  __/| | |
 |____/|_| |_|\\__,_|\\___||_|_|
 MAC . WINDOWS . ANDROID`;

export function TerminalApp({ winId }: { winId?: string }) {
  const [lines, setLines] = useState<Line[]>([
    { text: BANNER, kind: "ok" },
    { text: "Welcome to Coolkid Shell. Type 'help' to see commands.", kind: "out" },
  ]);
  const [input, setInput] = useState("");
  const [histIdx, setHistIdx] = useState(-1);
  const historyRef = useRef<string[]>([]);
  const { tree } = useFSStore();
  const openApp = useWindowStore((s) => s.openApp);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [lines]);

  useEffect(() => {
    inputRef.current?.focus();
  }, [winId]);

  const out = (text: string, kind: Line["kind"] = "out") =>
    setLines((l) => [...l, { text, kind }]);

  const run = (raw: string) => {
    const cmd = raw.trim();
    setLines((l) => [...l, { text: `coolkid@os:~$ ${cmd}`, kind: "in" }]);
    if (!cmd) return;
    historyRef.current.unshift(cmd);

    const [name, ...args] = cmd.split(/\s+/);
    const arg = args.join(" ");

    switch (name.toLowerCase()) {
      case "help":
        out("Commands:");
        out("  help          this list");
        out("  ls            list files in /home");
        out("  cat <file>    print a text file");
        out("  echo <text>   say something back");
        out("  open <app>    launch an app (browser, files, notepad, snake, calculator, settings)");
        out("  browse <url>  open a website in Coolkid Browser");
        out("  neofetch      show system info");
        out("  whoami        who are you?");
        out("  date          current date & time");
        out("  joke          a terrible joke");
        out("  clear         clear the screen");
        break;
      case "ls": {
        const kids = tree["/home"] ?? [];
        out(kids.map((k) => (k.kind === "folder" ? `${k.name}/` : k.name)).join("   ") || "(empty)");
        break;
      }
      case "cat": {
        if (!arg) { out("usage: cat <file>", "err"); break; }
        const f = (tree["/home"] ?? []).find((c) => c.name === arg);
        if (f?.kind === "text") out(f.content ?? "");
        else out(`cat: ${arg}: no such file`, "err");
        break;
      }
      case "echo":
        out(arg || "");
        break;
      case "open": {
        const app = arg.toLowerCase() as AppId;
        if (APP_MAP[app]) {
          openApp(app, appOpenOpts(APP_MAP[app]));
          sounds.open();
          out(`Launching ${APP_MAP[app].name}...`, "ok");
        } else {
          out(`open: unknown app '${arg}'. Try: ${Object.keys(APP_MAP).join(", ")}`, "err");
        }
        break;
      }
      case "browse": {
        if (!arg) { out("usage: browse <url>", "err"); break; }
        openApp("browser", { title: "Coolkid Browser" });
        sounds.open();
        setPendingBrowse(arg);
        window.dispatchEvent(
          new CustomEvent("coolkid-browse", { detail: { input: arg } })
        );
        out(`Opening ${arg} in Coolkid Browser...`, "ok");
        break;
      }
      case "neofetch":
        out(`coolkid@os`, "ok");
        out(`---------------`);
        out(`OS: Coolkid OS 1.0 (Hybrid)`);
        out(`Kernel: coolkernel-6.12`);
        out(`Shell: coolsh 1.0`);
        out(`DE: AquaFluent (macOS + Windows + Android)`);
        out(`CPU: CoolCore i9 (virtual)`);
        out(`Memory: plenty for a cool kid`);
        out(`Uptime: ${Math.floor(performance.now() / 1000)}s`);
        break;
      case "whoami":
        out("coolkid (obviously the coolest user on this machine)", "ok");
        break;
      case "date":
        out(new Date().toString());
        break;
      case "joke":
        out("Why did the computer go to art school? Because it wanted to learn how to draw a better ASCII art. 🤖", "ok");
        break;
      case "clear":
        setLines([]);
        break;
      case "sudo":
        out("Nice try. This is Coolkid OS — everyone is already admin here. 😎", "err");
        break;
      default:
        out(`coolsh: command not found: ${name}`, "err");
    }
  };

  return (
    <div
      className="flex h-full min-h-0 flex-col bg-[#0c0c12] p-3 font-mono text-[12.5px] leading-relaxed"
      onClick={() => inputRef.current?.focus()}
    >
      <div className="min-h-0 flex-1 overflow-y-auto text-zinc-300">
        {lines.map((l, i) => (
          <pre
            key={i}
            className={
              l.kind === "in"
                ? "text-emerald-400"
                : l.kind === "err"
                ? "text-rose-400"
                : l.kind === "ok"
                ? "text-fuchsia-400"
                : "text-zinc-300"
            }
          >
{l.text}
</pre>
        ))}
        <div ref={endRef} />
      </div>
      <div className="flex shrink-0 items-center gap-2 pt-1">
        <span className="text-emerald-400">coolkid@os:~$</span>
        <input
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              run(input);
              setInput("");
              setHistIdx(-1);
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              const i = Math.min(histIdx + 1, historyRef.current.length - 1);
              if (i >= 0) {
                setHistIdx(i);
                setInput(historyRef.current[i]);
              }
            } else if (e.key === "ArrowDown") {
              e.preventDefault();
              const i = histIdx - 1;
              setHistIdx(i);
              setInput(i >= 0 ? historyRef.current[i] : "");
            }
          }}
          className="w-full bg-transparent text-zinc-100 caret-emerald-400 outline-none"
          aria-label="Terminal input"
          spellCheck={false}
          autoFocus
        />
      </div>
    </div>
  );
}
