// Runs Python (Pyodide + NumPy) off the main thread so a slow/infinite loop never freezes the page.
// Loaded as a module worker: Pyodide is pulled in with dynamic import() from the CDN.
const PYODIDE = 'https://cdn.jsdelivr.net/pyodide/v314.0.8/full/';

const ready = (async () => {
  const { loadPyodide } = await import(PYODIDE + 'pyodide.mjs');
  const py = await loadPyodide({ indexURL: PYODIDE });
  await py.loadPackage(['numpy']);
  postMessage({ type: 'ready' });
  return py;
})().catch((err) => {
  postMessage({ type: 'load-error', error: String(err && err.message ? err.message : err) });
  throw err;
});

function cleanTraceback(msg) {
  const lines = String(msg).split('\n');
  const start = lines.findIndex((l) => l.includes('File "<exec>"'));
  const kept = start >= 0 ? ['Traceback (most recent call last):', ...lines.slice(start)] : lines.slice(-8);
  return kept.join('\n').trim();
}

onmessage = async (e) => {
  const { id, code, test } = e.data;
  const py = await ready;
  let out = '';
  py.setStdout({ batched: (s) => (out += s + '\n') });
  py.setStderr({ batched: (s) => (out += s + '\n') });
  const ns = py.globals.get('dict')();
  try {
    await py.runPythonAsync(code, { globals: ns });
  } catch (err) {
    postMessage({ id, ok: false, stage: 'code', out, error: cleanTraceback(err.message || err) });
    ns.destroy();
    return;
  }
  if (test) {
    try {
      await py.runPythonAsync(test, { globals: ns });
    } catch (err) {
      postMessage({ id, ok: false, stage: 'test', out, error: cleanTraceback(err.message || err) });
      ns.destroy();
      return;
    }
  }
  ns.destroy();
  postMessage({ id, ok: true, out, passed: !!test });
};
