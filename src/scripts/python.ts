// Main-thread client for the Pyodide worker. One worker per page, restarted on timeout.
type Result = { ok: boolean; out: string; error?: string; stage?: 'code' | 'test'; passed?: boolean };

let worker: Worker | null = null;
let readyP: Promise<void> | null = null;
let seq = 0;
const pending = new Map<number, (r: Result) => void>();
const listeners = new Set<(s: string) => void>();

export function onStatus(fn: (s: string) => void) {
  listeners.add(fn);
}
const emit = (s: string) => listeners.forEach((f) => f(s));

function start() {
  worker = new Worker(import.meta.env.BASE_URL.replace(/\/$/, '') + '/py-worker.js', { type: 'module' });
  emit('Loading Python (first time takes ~10s)…');
  readyP = new Promise((resolve, reject) => {
    worker!.onmessage = (e) => {
      const d = e.data;
      if (d.type === 'ready') { emit('Python ready'); resolve(); return; }
      if (d.type === 'load-error') { emit('Could not load Python: ' + d.error); reject(new Error(d.error)); return; }
      const cb = pending.get(d.id);
      if (cb) { pending.delete(d.id); cb(d); }
    };
  });
}

export function warmUp() {
  if (!worker) start();
  return readyP!;
}

export async function runPython(code: string, test?: string, timeoutMs = 15000): Promise<Result> {
  await warmUp();
  const id = ++seq;
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      pending.delete(id);
      worker?.terminate();
      worker = null;
      resolve({ ok: false, out: '', error: `Timed out after ${timeoutMs / 1000}s (infinite loop?). Python was restarted.` });
    }, timeoutMs);
    pending.set(id, (r) => { clearTimeout(timer); resolve(r); });
    worker!.postMessage({ id, code, test });
  });
}
