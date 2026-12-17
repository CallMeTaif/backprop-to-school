// All progress lives in this browser's localStorage. No accounts, no server.
// Export/import (Progress page) moves it between devices or shares it with a study buddy.

export type TopicStatus = 'not-started' | 'learning' | 'done';

export interface CardState {
  ease: number; // SM-2 ease factor
  interval: number; // days
  reps: number;
  due: string; // YYYY-MM-DD
}

export interface Progress {
  version: 1;
  name: string;
  topics: Record<string, { status: TopicStatus; lastVisit?: string }>;
  quizzes: Record<string, { best: number; total: number; attempts: number; last: number }>;
  problems: Record<string, boolean>; // "slug#index" -> solved
  exercises: Record<string, { passed?: string; code?: string }>; // "slug/id"
  cards: Record<string, CardState>; // "slug:index"
  days: string[]; // dates with any study activity (for streaks)
  qotd: Record<string, boolean>; // date -> answered correctly
  updatedAt: number; // ms timestamp of the last local change (used by cloud sync)
}

const KEY = 'bts-progress-v1';
const FRIEND_KEY = 'bts-friend-v1';

export const today = (d = new Date()) => {
  const z = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
};

export function empty(): Progress {
  return { version: 1, name: '', topics: {}, quizzes: {}, problems: {}, exercises: {}, cards: {}, days: [], qotd: {}, updatedAt: 0 };
}

export function normalize(raw: any): Progress {
  const p = empty();
  if (!raw || typeof raw !== 'object') return p;
  for (const k of Object.keys(p) as (keyof Progress)[]) {
    if (raw[k] !== undefined && typeof raw[k] === typeof p[k]) (p as any)[k] = raw[k];
  }
  return p;
}

export function load(): Progress {
  try {
    return normalize(JSON.parse(localStorage.getItem(KEY) || 'null'));
  } catch {
    return empty();
  }
}

export function save(p: Progress, { touch = true } = {}) {
  if (touch) p.updatedAt = Date.now();
  localStorage.setItem(KEY, JSON.stringify(p));
  window.dispatchEvent(new CustomEvent('bts:progress'));
}

/** Load, mutate, mark today as a study day, save. */
export function update(fn: (p: Progress) => void, { activity = true } = {}) {
  const p = load();
  fn(p);
  if (activity) {
    const t = today();
    if (!p.days.includes(t)) p.days.push(t);
  }
  save(p);
  return p;
}

export function streak(p: Progress): { current: number; best: number } {
  const set = new Set(p.days);
  const d = new Date();
  // the streak survives until the end of today even if you haven't studied yet today
  if (!set.has(today(d))) d.setDate(d.getDate() - 1);
  let current = 0;
  while (set.has(today(d))) {
    current++;
    d.setDate(d.getDate() - 1);
  }
  const sorted = [...set].sort();
  let best = 0;
  let run = 0;
  let prev: Date | null = null;
  for (const s of sorted) {
    const cur = new Date(s + 'T00:00:00');
    run = prev && Math.round((+cur - +prev) / 86400000) === 1 ? run + 1 : 1;
    best = Math.max(best, run);
    prev = cur;
  }
  return { current, best: Math.max(best, current) };
}

export function topicStatus(p: Progress, slug: string): TopicStatus {
  return p.topics[slug]?.status ?? 'not-started';
}

export function exportJSON(p: Progress): string {
  return JSON.stringify({ app: 'backprop-to-school', exported: new Date().toISOString(), progress: p }, null, 2);
}

export function parseImport(text: string): Progress {
  const raw = JSON.parse(text);
  const prog = raw?.progress ?? raw;
  if (!prog || prog.version !== 1) throw new Error('This does not look like a Backprop to School progress file.');
  return normalize(prog);
}

export function loadFriend(): Progress | null {
  try {
    const raw = localStorage.getItem(FRIEND_KEY);
    return raw ? normalize(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

export function saveFriend(p: Progress | null) {
  if (p) localStorage.setItem(FRIEND_KEY, JSON.stringify(p));
  else localStorage.removeItem(FRIEND_KEY);
  window.dispatchEvent(new CustomEvent('bts:friend'));
}

/** Combine two progress records (used the first time a device syncs): keep the best of both. */
export function merge(a: Progress, b: Progress): Progress {
  const out = empty();
  out.name = a.name || b.name;
  const rank = { 'not-started': 0, learning: 1, done: 2 } as const;
  for (const k of new Set([...Object.keys(a.topics), ...Object.keys(b.topics)])) {
    const x = a.topics[k], y = b.topics[k];
    const best = !x ? y : !y ? x : rank[y.status] > rank[x.status] ? y : x;
    const lv = [x?.lastVisit, y?.lastVisit].filter(Boolean).sort().pop();
    out.topics[k] = { ...best, ...(lv ? { lastVisit: lv } : {}) };
  }
  for (const k of new Set([...Object.keys(a.quizzes), ...Object.keys(b.quizzes)])) {
    const x = a.quizzes[k], y = b.quizzes[k];
    out.quizzes[k] = !x ? y : !y ? x : { best: Math.max(x.best, y.best), total: x.total, attempts: x.attempts + y.attempts, last: x.last };
  }
  out.problems = { ...b.problems, ...a.problems };
  for (const k of new Set([...Object.keys(a.exercises), ...Object.keys(b.exercises)])) {
    const x = a.exercises[k], y = b.exercises[k];
    out.exercises[k] = { code: x?.code ?? y?.code, passed: x?.passed ?? y?.passed };
  }
  for (const k of new Set([...Object.keys(a.cards), ...Object.keys(b.cards)])) {
    const x = a.cards[k], y = b.cards[k];
    out.cards[k] = !x ? y : !y ? x : x.reps >= y.reps ? x : y;
  }
  out.days = [...new Set([...a.days, ...b.days])].sort();
  out.qotd = { ...b.qotd, ...a.qotd };
  out.updatedAt = Math.max(a.updatedAt, b.updatedAt);
  return out;
}

// ---------- spaced repetition (simplified SM-2) ----------
export type Rating = 0 | 1 | 2 | 3; // again, hard, good, easy

export function addDays(date: string, n: number): string {
  const d = new Date(date + 'T00:00:00');
  d.setDate(d.getDate() + n);
  return today(d);
}

export function schedule(prev: CardState | undefined, r: Rating): CardState {
  const t = today();
  const s: CardState = prev ? { ...prev } : { ease: 2.5, interval: 0, reps: 0, due: t };
  if (r === 0) {
    s.reps = 0;
    s.interval = 0; // see it again this session / today
    s.ease = Math.max(1.3, s.ease - 0.2);
    s.due = t;
    return s;
  }
  s.reps += 1;
  if (s.reps === 1) s.interval = r === 3 ? 3 : 1;
  else if (s.reps === 2) s.interval = r === 1 ? 3 : r === 2 ? 6 : 8;
  else s.interval = Math.round(s.interval * (r === 1 ? 1.2 : r === 2 ? s.ease : s.ease * 1.3));
  s.ease = Math.max(1.3, s.ease + (r === 1 ? -0.15 : r === 3 ? 0.15 : 0));
  s.due = addDays(t, s.interval);
  return s;
}

export function mastery(
  p: Progress,
  slug: string,
  counts: { quiz: number; problems: number; exercises: number },
): number {
  const parts: number[] = [];
  const q = p.quizzes[slug];
  if (counts.quiz) parts.push(q ? q.best / Math.max(1, q.total) : 0);
  if (counts.problems) {
    let n = 0;
    for (let i = 0; i < counts.problems; i++) if (p.problems[`${slug}#${i}`]) n++;
    parts.push(n / counts.problems);
  }
  if (counts.exercises) {
    const n = Object.entries(p.exercises).filter(([k, v]) => k.startsWith(slug + '/') && v.passed).length;
    parts.push(Math.min(1, n / counts.exercises));
  }
  if (!parts.length) return topicStatus(p, slug) === 'done' ? 1 : 0;
  return parts.reduce((a, b) => a + b, 0) / parts.length;
}
