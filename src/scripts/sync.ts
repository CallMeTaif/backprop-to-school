// Optional cloud sync via Firebase (Sign in with Google + Firestore).
// Does nothing unless src/data/firebase-config.ts contains a config.
// Model: one document per user, progress/{uid} = { data: JSON string, updatedAt, name }.
//  - first sign-in on a device: merge local + cloud (keep the best of both)
//  - afterwards: last writer wins by updatedAt; local changes are pushed (debounced),
//    cloud changes from other devices arrive live via onSnapshot.
import { firebaseConfig } from '../data/firebase-config';
import { load, save, merge, normalize, saveFriend, type Progress } from './store';

export type SyncStatus = 'off' | 'signed-out' | 'syncing' | 'synced' | 'error';
export interface SyncState { enabled: boolean; status: SyncStatus; user: { uid: string; name: string; photo: string | null } | null; error?: string }

const META_KEY = 'bts-sync-meta';
const BUDDY_KEY = 'bts-buddy';
const state: SyncState = { enabled: !!firebaseConfig, status: firebaseConfig ? 'signed-out' : 'off', user: null };
const listeners = new Set<(s: SyncState) => void>();
const emit = () => listeners.forEach((f) => f({ ...state }));

export function onSyncChange(fn: (s: SyncState) => void) {
  listeners.add(fn);
  fn({ ...state });
  return () => listeners.delete(fn);
}

let fb: Awaited<ReturnType<typeof loadFirebase>> | null = null;
let applyingRemote = false;
let pushTimer: number | undefined;
let unsubOwn: (() => void) | null = null;
let unsubBuddy: (() => void) | null = null;

async function loadFirebase() {
  const [{ initializeApp }, auth, fs] = await Promise.all([import('firebase/app'), import('firebase/auth'), import('firebase/firestore')]);
  const app = initializeApp(firebaseConfig!);
  return { auth, fs, authInst: auth.getAuth(app), db: fs.getFirestore(app) };
}

const meta = (): { uid?: string } => { try { return JSON.parse(localStorage.getItem(META_KEY) || '{}'); } catch { return {}; } };
const setStatus = (s: SyncStatus, error?: string) => { state.status = s; state.error = error; emit(); };

function applyRemote(p: Progress) {
  applyingRemote = true;
  try { save(p, { touch: false }); } finally { applyingRemote = false; }
}

async function push(p: Progress) {
  if (!fb || !state.user) return;
  setStatus('syncing');
  try {
    await fb.fs.setDoc(fb.fs.doc(fb.db, 'progress', state.user.uid), { data: JSON.stringify(p), updatedAt: p.updatedAt, name: (p.name || '').slice(0, 40) });
    setStatus('synced');
  } catch (e: any) {
    setStatus('error', e?.message ?? String(e));
  }
}

async function firstSync(uid: string, displayName: string) {
  const { fs, db } = fb!;
  const ref = fs.doc(db, 'progress', uid);
  setStatus('syncing');
  const snap = await fs.getDoc(ref);
  const local = load();
  const m = meta();
  let result: Progress;
  if (!snap.exists()) {
    result = local; // first device ever: upload what's here
  } else {
    const remote = normalize(JSON.parse(snap.data().data));
    if (!m.uid) result = merge(local, remote); // this browser never synced: keep the best of both
    else if (m.uid !== uid) {
      localStorage.setItem('bts-progress-backup', JSON.stringify(local)); // someone else used this browser: keep a backup
      result = remote;
    } else result = remote.updatedAt >= local.updatedAt ? remote : local;
  }
  if (!result.name && displayName) result.name = displayName.split(' ')[0].slice(0, 40);
  result.updatedAt = Math.max(result.updatedAt, 1);
  applyRemote(result);
  localStorage.setItem(META_KEY, JSON.stringify({ uid }));
  await push(result);

  // live updates from other devices
  unsubOwn?.();
  unsubOwn = fs.onSnapshot(ref, (s) => {
    if (!s.exists() || s.metadata.hasPendingWrites) return;
    const remote = normalize(JSON.parse(s.data().data));
    if (remote.updatedAt > load().updatedAt) applyRemote(remote);
  });
}

function watchBuddy() {
  unsubBuddy?.();
  unsubBuddy = null;
  const code = getBuddy();
  if (!fb || !state.user || !code) return;
  unsubBuddy = fb.fs.onSnapshot(
    fb.fs.doc(fb.db, 'progress', code),
    (s) => {
      if (!s.exists()) { window.dispatchEvent(new CustomEvent('bts:toast', { detail: 'No progress found for that buddy code yet' })); return; }
      const p = normalize(JSON.parse(s.data().data));
      if (!p.name) p.name = s.data().name || 'Buddy';
      saveFriend(p);
    },
    () => window.dispatchEvent(new CustomEvent('bts:toast', { detail: 'Could not load your buddy’s progress' })),
  );
}

export const getBuddy = () => localStorage.getItem(BUDDY_KEY) || '';
export function setBuddy(code: string | null) {
  const c = (code || '').trim();
  if (c) localStorage.setItem(BUDDY_KEY, c);
  else { localStorage.removeItem(BUDDY_KEY); saveFriend(null); }
  watchBuddy();
}

export async function signIn() {
  if (!fb) return;
  const provider = new fb.auth.GoogleAuthProvider();
  try {
    await fb.auth.signInWithPopup(fb.authInst, provider);
  } catch (e: any) {
    if (e?.code === 'auth/popup-blocked' || e?.code === 'auth/operation-not-supported-in-this-environment') {
      await fb.auth.signInWithRedirect(fb.authInst, provider);
    } else if (e?.code !== 'auth/popup-closed-by-user' && e?.code !== 'auth/cancelled-popup-request') {
      setStatus('error', e?.message ?? String(e));
    }
  }
}

export async function signOut() {
  if (!fb) return;
  unsubOwn?.(); unsubOwn = null;
  unsubBuddy?.(); unsubBuddy = null;
  await fb.auth.signOut(fb.authInst);
}

let started = false;
export async function initSync() {
  if (!firebaseConfig || started) return;
  started = true;
  try {
    fb = await loadFirebase();
  } catch (e: any) {
    setStatus('error', 'Could not load sign-in: ' + (e?.message ?? e));
    return;
  }
  fb.auth.getRedirectResult(fb.authInst).catch(() => {});
  fb.auth.onAuthStateChanged(fb.authInst, async (u) => {
    if (!u) { state.user = null; setStatus('signed-out'); return; }
    state.user = { uid: u.uid, name: u.displayName || 'You', photo: u.photoURL };
    emit();
    try {
      await firstSync(u.uid, u.displayName || '');
      // a buddy link like /progress?buddy=CODE sets your buddy
      const fromUrl = new URLSearchParams(location.search).get('buddy');
      if (fromUrl && fromUrl !== u.uid) {
        setBuddy(fromUrl);
        window.dispatchEvent(new CustomEvent('bts:toast', { detail: 'Study buddy added 👥' }));
      } else watchBuddy();
    } catch (e: any) {
      setStatus('error', e?.message ?? String(e));
    }
  });
  window.addEventListener('bts:progress', () => {
    if (applyingRemote || !state.user) return;
    clearTimeout(pushTimer);
    setStatus('syncing');
    pushTimer = window.setTimeout(() => { pushTimer = undefined; push(load()); }, 1500);
  });
  // flush before leaving the page
  window.addEventListener('pagehide', () => { if (pushTimer && state.user) { clearTimeout(pushTimer); push(load()); } });
}
