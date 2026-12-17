import katex from 'katex';

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function mdLite(s: string): string {
  return escapeHtml(s)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>')
    .replace(/\n{2,}/g, '<br><br>')
    .replace(/\n/g, ' ');
}

/**
 * Render a short string that may contain $inline$ / $$display$$ LaTeX plus a tiny bit of
 * markdown (`code`, **bold**, *italic*). Used for quiz questions, flashcards and exercises,
 * which live in frontmatter rather than the MDX body.
 */
export function renderRich(src: string, opts: { throwOnError?: boolean } = {}): string {
  const out: string[] = [];
  const re = /\$\$([\s\S]+?)\$\$|\$((?:\\\$|[^$])+?)\$/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(src))) {
    out.push(mdLite(src.slice(last, m.index)));
    const display = m[1] !== undefined;
    const tex = (display ? m[1] : m[2]).trim();
    out.push(
      katex.renderToString(tex, {
        displayMode: display,
        throwOnError: opts.throwOnError ?? false,
        strict: false,
      }),
    );
    last = re.lastIndex;
  }
  out.push(mdLite(src.slice(last)));
  return out.join('');
}
