const base = import.meta.env.BASE_URL.replace(/\/$/, '');
/** Prefix an internal path with the deploy base path (e.g. /repo-name on GitHub Pages). */
export function url(path = '/'): string {
  const p = path.startsWith('/') ? path : `/${path}`;
  return `${base}${p}` || '/';
}
