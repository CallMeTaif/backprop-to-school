// Small safe expression parser (no eval). Used for numeric quiz answers and the pop-out calculator.
// Supports + - * / ^ ! ( ), implicit multiplication (2pi, 3(4+1)), constants pi, e, tau, phi,
// and functions sqrt cbrt ln log log2 log10 exp sin cos tan asin acos atan sinh cosh tanh abs floor ceil round,
// plus two-argument nCr(n,k) nPr(n,k) logb(base,x) atan2(y,x) min(a,b) max(a,b).
export interface EvalOptions { deg?: boolean; vars?: Record<string, number> }

function factorial(n: number): number {
  if (!Number.isInteger(n) || n < 0 || n > 170) return NaN;
  let r = 1;
  for (let k = 2; k <= n; k++) r *= k;
  return r;
}
function nCr(n: number, k: number): number {
  if (!Number.isInteger(n) || !Number.isInteger(k) || k < 0 || n < 0 || k > n) return NaN;
  k = Math.min(k, n - k);
  let r = 1;
  for (let j = 1; j <= k; j++) r = (r * (n - k + j)) / j;
  return Math.round(r);
}

export function evalNumber(input: string, opts: EvalOptions = {}): number | null {
  const s = input
    .replace(/\s+/g, '').replace(/[×·]/g, '*').replace(/÷/g, '/').replace(/−/g, '-')
    .replace(/π/g, 'pi').replace(/√/g, 'sqrt').replace(/τ/g, 'tau').replace(/φ/g, 'phi').toLowerCase();
  if (!s) return null;
  const toRad = (x: number) => (opts.deg ? (x * Math.PI) / 180 : x);
  const fromRad = (x: number) => (opts.deg ? (x * 180) / Math.PI : x);
  const fns1: Record<string, (x: number) => number> = {
    sqrt: Math.sqrt, cbrt: Math.cbrt, ln: Math.log, log: Math.log, log2: Math.log2, log10: Math.log10, exp: Math.exp,
    sin: (x) => Math.sin(toRad(x)), cos: (x) => Math.cos(toRad(x)), tan: (x) => Math.tan(toRad(x)),
    asin: (x) => fromRad(Math.asin(x)), acos: (x) => fromRad(Math.acos(x)), atan: (x) => fromRad(Math.atan(x)),
    sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh, abs: Math.abs, floor: Math.floor, ceil: Math.ceil, round: Math.round,
  };
  const fns2: Record<string, (a: number, b: number) => number> = {
    ncr: nCr, npr: (n, k) => nCr(n, k) * factorial(k), logb: (b, x) => Math.log(x) / Math.log(b),
    atan2: (y, x) => fromRad(Math.atan2(y, x)), min: Math.min, max: Math.max,
  };
  const consts: Record<string, number> = { pi: Math.PI, e: Math.E, tau: 2 * Math.PI, phi: (1 + Math.sqrt(5)) / 2, ...(opts.vars ?? {}) };
  let i = 0;
  const peek = () => s[i];
  const startsAtom = () => i < s.length && /[0-9.(a-z]/.test(s[i]);
  function expr(): number {
    let v = term();
    while (peek() === '+' || peek() === '-') v = s[i++] === '+' ? v + term() : v - term();
    return v;
  }
  function term(): number {
    let v = unary();
    for (;;) {
      if (peek() === '*' || peek() === '/') v = s[i++] === '*' ? v * unary() : v / unary();
      else if (startsAtom()) v = v * power(); // implicit multiplication: 2pi, 3(1+2), (a)(b)
      else return v;
    }
  }
  function unary(): number {
    if (peek() === '-') { i++; return -unary(); }
    if (peek() === '+') { i++; return unary(); }
    return power();
  }
  function power(): number {
    let b = postfix();
    if (peek() === '^') { i++; return Math.pow(b, unary()); }
    return b;
  }
  function postfix(): number {
    let v = atom();
    while (peek() === '!') { i++; v = factorial(v); }
    return v;
  }
  function args(): number[] {
    if (s[i++] !== '(') throw 0;
    const out = [expr()];
    while (peek() === ',') { i++; out.push(expr()); }
    if (s[i++] !== ')') throw 0;
    return out;
  }
  function atom(): number {
    if (peek() === '(') { i++; const v = expr(); if (s[i++] !== ')') throw 0; return v; }
    const num = /^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/.exec(s.slice(i));
    if (num) { i += num[0].length; return parseFloat(num[0]); }
    const id = /^[a-z]+(?:2|10)?/.exec(s.slice(i));
    if (id) {
      const name = id[0];
      if (fns2[name] && s[i + name.length] === '(') {
        i += name.length;
        const a = args();
        if (a.length !== 2) throw 0;
        return fns2[name](a[0], a[1]);
      }
      if (fns1[name]) {
        i += name.length;
        if (peek() === '(') { const a = args(); if (a.length !== 1) throw 0; return fns1[name](a[0]); }
        return fns1[name](power()); // sin pi/2 style: binds to the next factor
      }
      // constants / variables: match the longest known name
      for (let L = name.length; L > 0; L--) {
        const c = name.slice(0, L);
        if (c in consts) { i += L; return consts[c]; }
      }
    }
    throw 0;
  }
  try {
    const v = expr();
    return i === s.length && Number.isFinite(v) ? v : null;
  } catch {
    return null;
  }
}

export function closeEnough(got: number, want: number, tol?: number): boolean {
  const t = tol ?? Math.max(1e-6, Math.abs(want) * 0.005);
  return Math.abs(got - want) <= t;
}

export function fmtNum(x: number): string {
  const s = Number(x).toPrecision(6);
  if (s.includes('e') || !s.includes('.')) return s;
  return s.replace(/\.?0+$/, '');
}
