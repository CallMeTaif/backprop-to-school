#!/usr/bin/env node
// Validates topic files without a full site build:
//   - frontmatter shape, slug/order consistency, prerequisites
//   - every LaTeX snippet (frontmatter + body) renders with KaTeX
//   - the MDX body compiles and only uses known components
//   - every code exercise: the solution passes its tests and the starter fails them
// Usage: node scripts/check-content.mjs [file.mdx ...]   (PYTHON=/path/to/python with numpy)
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import os from 'node:os';
import * as yaml from 'js-yaml';
import katex from 'katex';
import { compile } from '@mdx-js/mdx';
import remarkMath from 'remark-math';
import remarkGfm from 'remark-gfm';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const DIR = path.join(ROOT, 'src/content/topics');
const curriculum = fs.readFileSync(path.join(ROOT, 'src/data/curriculum.ts'), 'utf8');
const SLUGS = [...curriculum.slice(curriculum.indexOf('TOPIC_SLUGS')).matchAll(/'([a-z0-9-]+)'/g)].map((m) => m[1]);
const COMPONENTS = new Set(['KeyIdea', 'Example', 'MLConnection', 'Pitfall', 'DeepDive', 'Problem', 'Hint', 'Solution', 'Demo']);
const DEMOS = new Set([...fs.readFileSync(path.join(ROOT, 'src/data/demos.ts'), 'utf8').matchAll(/name: '([a-z0-9-]+)'/g)].map((m) => m[1]));
const PY = process.env.PYTHON || 'python3';
const skipPy = process.argv.includes('--no-python');

const files = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const targets = files.length ? files.map((f) => path.resolve(f)) : fs.readdirSync(DIR).filter((f) => f.endsWith('.mdx')).map((f) => path.join(DIR, f));

let errors = 0;
let warnings = 0;
const err = (f, m) => { errors++; console.log(`  ✗ ${m}`); };
const warn = (f, m) => { warnings++; console.log(`  ! ${m}`); };

function checkTex(f, where, s) {
  const re = /\$\$([\s\S]+?)\$\$|\$((?:\\\$|[^$])+?)\$/g;
  let m;
  while ((m = re.exec(s))) {
    const tex = (m[1] ?? m[2]).trim();
    try { katex.renderToString(tex, { throwOnError: true, strict: false, displayMode: m[1] !== undefined }); }
    catch (e) { err(f, `${where}: KaTeX error in "${tex.slice(0, 80)}": ${e.message.split('\n')[0]}`); }
  }
  const dollars = (s.replace(/\\\$/g, '').match(/\$/g) || []).length;
  if (dollars % 2) err(f, `${where}: odd number of $ signs (unclosed math?)`);
}

function runPy(code, label) {
  const tmp = path.join(os.tmpdir(), `bts-ex-${process.pid}-${Math.random().toString(36).slice(2)}.py`);
  fs.writeFileSync(tmp, code);
  const r = spawnSync(PY, ['-I', tmp], { encoding: 'utf8', timeout: 30000 });
  fs.unlinkSync(tmp);
  return { ok: r.status === 0, out: (r.stdout || '') + (r.stderr || ''), label };
}

for (const file of targets) {
  const slug = path.basename(file, '.mdx');
  console.log(`\n${slug}`);
  const src = fs.readFileSync(file, 'utf8');
  const fm = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(src);
  if (!fm) { err(file, 'missing frontmatter'); continue; }
  let d;
  try { d = yaml.load(fm[1]); } catch (e) { err(file, 'YAML parse error: ' + e.message.split('\n')[0]); continue; }
  const body = fm[2];

  const idx = SLUGS.indexOf(slug);
  if (idx < 0) err(file, `slug "${slug}" is not in src/data/curriculum.ts`);
  else if (d.order !== idx + 1) err(file, `order should be ${idx + 1}, got ${d.order}`);
  for (const k of ['title', 'tier', 'area', 'order', 'summary', 'minutes']) if (d[k] === undefined) err(file, `missing frontmatter field "${k}"`);
  if (!['foundations', 'core', 'next', 'bio'].includes(d.tier)) err(file, `bad tier "${d.tier}"`);
  for (const p of d.prerequisites || []) if (!SLUGS.includes(p)) err(file, `unknown prerequisite "${p}"`);
  if (typeof d.title === 'string' && d.title.includes('$')) warn(file, 'avoid LaTeX in the title');
  checkTex(file, 'summary', d.summary || '');
  (d.realLife || []).forEach((r, i) => {
    if (!r.icon || !r.title || !r.text) err(file, `realLife ${i + 1} needs icon, title and text`);
    checkTex(file, `realLife ${i + 1} title`, r.title || '');
    checkTex(file, `realLife ${i + 1} text`, r.text || '');
  });
  (d.origins || []).forEach((o, i) => {
    for (const k of ['term', 'era', 'name', 'story']) if (!o[k]) err(file, `origins ${i + 1} needs ${k}`);
    for (const k of ['term', 'name', 'story']) checkTex(file, `origins ${i + 1} ${k}`, o[k] || '');
  });
  if ((d.origins || []).length < 3) warn(file, `only ${(d.origins || []).length} origins items (aim for 3–6)`);
  if ((d.realLife || []).length < 3) warn(file, `only ${(d.realLife || []).length} realLife items (aim for 3–4)`);

  (d.flashcards || []).forEach((c, i) => { checkTex(file, `flashcard ${i + 1} front`, c.front || ''); checkTex(file, `flashcard ${i + 1} back`, c.back || ''); if (!c.front || !c.back) err(file, `flashcard ${i + 1} needs front and back`); });
  (d.quiz || []).forEach((q, i) => {
    const w = `quiz ${i + 1}`;
    checkTex(file, w + ' q', q.q || '');
    checkTex(file, w + ' explain', q.explain || '');
    if (!q.explain) err(file, `${w}: missing explain`);
    if (q.choices) {
      q.choices.forEach((c, j) => checkTex(file, `${w} choice ${j + 1}`, String(c)));
      if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer >= q.choices.length) err(file, `${w}: answer index out of range`);
      if (q.choices.some((c) => typeof c !== 'string')) err(file, `${w}: every choice must be a quoted string`);
    } else if (typeof q.numeric !== 'number') err(file, `${w}: needs choices+answer or a numeric answer`);
  });

  const counts = { flashcards: (d.flashcards || []).length, quiz: (d.quiz || []).length, exercises: (d.exercises || []).length, problems: (body.match(/<Problem\b/g) || []).length };
  if (counts.flashcards < 5) warn(file, `only ${counts.flashcards} flashcards (aim for 6–10)`);
  if (counts.quiz < 5) warn(file, `only ${counts.quiz} quiz questions (aim for 5–7)`);
  if (counts.problems < 4) warn(file, `only ${counts.problems} problems (aim for 5–7)`);
  if (counts.exercises < 1) warn(file, 'no code exercise');

  // body: compile MDX, check math + components
  const mathNodes = [];
  const components = new Set();
  const collect = () => (tree) => {
    const walk = (n) => {
      if (n.type === 'math' || n.type === 'inlineMath') mathNodes.push(n);
      if ((n.type === 'mdxJsxFlowElement' || n.type === 'mdxJsxTextElement') && n.name) {
        components.add(n.name);
        if (n.name === 'Demo') {
          const nm = n.attributes?.find((a) => a.name === 'name')?.value;
          if (!DEMOS.has(nm)) err(file, `unknown demo "${nm}"`);
        }
      }
      (n.children || []).forEach(walk);
    };
    walk(tree);
  };
  try {
    await compile(body, { remarkPlugins: [remarkGfm, remarkMath, collect] });
  } catch (e) {
    err(file, `MDX compile error (line ${e.line ?? '?'} of the body): ${String(e.reason || e.message).split('\n')[0]}`);
  }
  for (const n of mathNodes) {
    try { katex.renderToString(n.value, { throwOnError: true, strict: false, displayMode: n.type === 'math' }); }
    catch (e) { err(file, `body KaTeX error (line ${n.position?.start.line}): "${n.value.slice(0, 80)}": ${e.message.split('\n')[0]}`); }
  }
  for (const c of components) if (!COMPONENTS.has(c) && !/^[a-z]/.test(c)) err(file, `unknown component <${c}>`);
  for (const c of components) if (/^[a-z]/.test(c) && !['br', 'sup', 'sub', 'kbd', 'em', 'strong', 'span', 'div', 'small'].includes(c)) warn(file, `raw HTML tag <${c}> in body`);
  if (!/^## /m.test(body)) warn(file, 'body has no ## headings');

  // exercises
  if (!skipPy) for (const ex of d.exercises || []) {
    for (const k of ['id', 'title', 'prompt', 'starter', 'solution', 'test']) if (!ex[k]) err(file, `exercise ${ex.id}: missing ${k}`);
    checkTex(file, `exercise ${ex.id} prompt`, ex.prompt || '');
    const good = runPy(`${ex.solution}\n\n${ex.test}\n`, 'solution');
    if (!good.ok) err(file, `exercise ${ex.id}: reference solution FAILS its tests:\n${good.out.split('\n').slice(-6).join('\n')}`);
    const bad = runPy(`${ex.starter}\n\n${ex.test}\n`, 'starter');
    if (bad.ok) err(file, `exercise ${ex.id}: starter code already passes the tests (tests too weak?)`);
  }
  console.log(`  ${counts.problems} problems · ${counts.quiz} quiz · ${counts.flashcards} cards · ${counts.exercises} exercises`);
}

const missing = SLUGS.filter((s) => !fs.existsSync(path.join(DIR, `${s}.mdx`)));
if (!files.length && missing.length) console.log(`\nMissing topics (${missing.length}): ${missing.join(', ')}`);
console.log(`\n${errors} error(s), ${warnings} warning(s)`);
process.exit(errors ? 1 : 0);
