// Small helpers shared by the interactive demos.
export const css = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

export function setupCanvas(c: HTMLCanvasElement, aspect = 0.62) {
  const dpr = window.devicePixelRatio || 1;
  const w = c.clientWidth || 600;
  const h = Math.round(w * aspect);
  c.width = Math.round(w * dpr);
  c.height = Math.round(h * dpr);
  c.style.height = h + 'px';
  const ctx = c.getContext('2d')!;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, w, h };
}

/** Linear map from world window [x0,x1]x[y0,y1] to pixels. */
export function view(w: number, h: number, x0: number, x1: number, y0: number, y1: number) {
  return {
    X: (x: number) => ((x - x0) / (x1 - x0)) * w,
    Y: (y: number) => h - ((y - y0) / (y1 - y0)) * h,
    invX: (px: number) => x0 + (px / w) * (x1 - x0),
    invY: (py: number) => y0 + ((h - py) / h) * (y1 - y0),
  };
}

export function axes(ctx: CanvasRenderingContext2D, v: ReturnType<typeof view>, w: number, h: number, x0: number, x1: number, y0: number, y1: number, step = 1) {
  ctx.lineWidth = 1;
  ctx.strokeStyle = css('--line');
  ctx.beginPath();
  for (let x = Math.ceil(x0 / step) * step; x <= x1; x += step) { ctx.moveTo(v.X(x), 0); ctx.lineTo(v.X(x), h); }
  for (let y = Math.ceil(y0 / step) * step; y <= y1; y += step) { ctx.moveTo(0, v.Y(y)); ctx.lineTo(w, v.Y(y)); }
  ctx.stroke();
  ctx.strokeStyle = css('--muted');
  ctx.beginPath();
  if (y0 <= 0 && y1 >= 0) { ctx.moveTo(0, v.Y(0)); ctx.lineTo(w, v.Y(0)); }
  if (x0 <= 0 && x1 >= 0) { ctx.moveTo(v.X(0), 0); ctx.lineTo(v.X(0), h); }
  ctx.stroke();
}

export function onResize(el: HTMLElement, fn: () => void) {
  let raf = 0;
  new ResizeObserver(() => { cancelAnimationFrame(raf); raf = requestAnimationFrame(fn); }).observe(el);
  new MutationObserver(fn).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
}
