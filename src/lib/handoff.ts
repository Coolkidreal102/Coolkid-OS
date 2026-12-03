/**
 * Tiny cross-app "handoff" registry.
 * Used when one app opens another app with pending data
 * (e.g. Files → Notepad, Terminal → Browser). The pending value is
 * consumed on the receiving app's mount, so it survives the race where
 * the target app mounts after the event was dispatched.
 */

export interface PendingFile {
  dir: string;
  name: string;
  content: string;
}

declare global {
  interface Window {
    __ckPendingFile?: PendingFile;
    __ckPendingBrowse?: string;
  }
}

export function setPendingFile(f: PendingFile) {
  window.__ckPendingFile = f;
}

export function takePendingFile(): PendingFile | null {
  const f = window.__ckPendingFile;
  window.__ckPendingFile = undefined;
  return f ?? null;
}

export function setPendingBrowse(url: string) {
  window.__ckPendingBrowse = url;
}

export function takePendingBrowse(): string | null {
  const u = window.__ckPendingBrowse;
  window.__ckPendingBrowse = undefined;
  return u ?? null;
}
