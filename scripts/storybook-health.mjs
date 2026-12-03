#!/usr/bin/env node
// Storybook health: loads every docs page of a built Storybook and writes ONE results file.
// This is the 2 Dec 2026 page-by-page review as a repeatable check.
//
//   node scripts/storybook-health.mjs [base-url] [--out brain/health/storybook.json] [--strict]
//
// base-url defaults to http://127.0.0.1:6106 (serve storybook-static there; never 6006, which is
// CHIP's run port). Run "npm run build-storybook" first. In CI: build, serve, run, upload the file.
// Exit code is 0 unless --strict is given and a page is Broken (a page that does not load).
//
// A page is Ready when none of its checks failed, Needs work when one did, Broken when it does
// not load, shows Story UI's red "server is not running" box, or logs a real console error.
import { chromium } from 'playwright';
import { readFileSync, readdirSync, writeFileSync, mkdirSync, existsSync, statSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { ROOT } from './brain.mjs';

const args = process.argv.slice(2);
const base = args.find((a) => /^https?:/.test(a)) || 'http://127.0.0.1:6106';
const out = resolve(ROOT, args.includes('--out') ? args[args.indexOf('--out') + 1] : 'brain/health/storybook.json');
const strict = args.includes('--strict');

// ---- what exists, from the brain's own files and the source CSS ----
const tokens = JSON.parse(readFileSync(resolve(ROOT, 'brain/tokens.json'), 'utf8')).tokens;
const cssVars = new Set(tokens.map((t) => t.css));
const dotNames = new Set(tokens.map((t) => t.name));
const slashNames = new Set(tokens.map((t) => t.name.replace(/\./g, '/')));
(function walk(d) {
  for (const f of readdirSync(d)) {
    const p = join(d, f);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.(css|tsx?|mdx)$/.test(f)) for (const m of readFileSync(p, 'utf8').matchAll(/(--[a-z][a-z0-9-]*)\s*:/gi)) cssVars.add(m[1]); // declared locally by a part
  }
})(resolve(ROOT, 'src'));
const tokenKnown = (n) => cssVars.has(n) || dotNames.has(n) || slashNames.has(n);

const index = await (await fetch(`${base}/index.json`)).json();
const docs = Object.values(index.entries).filter((e) => e.type === 'docs');
const stories = Object.values(index.entries).filter((e) => e.type === 'story');

const INTERACTIVE = /onClick|onKeyDown|onChange|role=|href=|<input|<button|tabIndex|<select|<textarea/;
const interactive = (importPath) => {
  const dir = resolve(ROOT, dirname(importPath));
  if (!existsSync(dir) || !statSync(dir).isDirectory()) return null;
  const tsx = readdirSync(dir).filter((f) => f.endsWith('.tsx') && !f.includes('.stories.'));
  return tsx.length ? tsx.some((f) => INTERACTIVE.test(readFileSync(join(dir, f), 'utf8'))) : null;
};

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
let consoleErrs = [];
page.on('console', (m) => m.type() === 'error' && consoleErrs.push(m.text()));
page.on('pageerror', (e) => consoleErrs.push(String(e)));

const results = [];
for (const e of docs) {
  consoleErrs = [];
  const r = { id: e.id, title: e.title, group: e.title.split('/')[0], reasons: [], checks: {} };
  try {
    const resp = await page.goto(`${base}/iframe.html?viewMode=docs&id=${e.id}`, { waitUntil: 'networkidle', timeout: 30000 });
    if (!resp?.ok()) throw new Error(`HTTP ${resp?.status()}`);
    await page.waitForTimeout(300);
    const d = await page.evaluate(() => {
      const root = document.querySelector('.sbdocs-content') || document.body;
      const clone = root.cloneNode(true);
      clone.querySelectorAll('.docs-story, .sbdocs-preview, [id^="story--"], style, script').forEach((n) => n.remove());
      const heads = [...clone.querySelectorAll('h1,h2,h3,h4')].map((h) => h.textContent.trim());
      const h1 = clone.querySelector('h1');
      let summary = null;
      for (let n = h1?.nextElementSibling; n; n = n.nextElementSibling) { if (n.tagName === 'P') { summary = n.textContent.trim(); break; } if (/^H[1-4]$/.test(n.tagName)) break; }
      if (summary === null) summary = clone.querySelector('p')?.textContent.trim() ?? null;
      const err = document.body.innerText.match(/server is not running|Disconnected/i);
      return { text: clone.innerText, heads, summary, tables: clone.querySelectorAll('table').length, error: err ? err[0] : null, h1: !!h1 };
    });
    const T = d.text, H = d.heads.join('\n');
    const kind = r.group === 'Components' ? 'component' : r.group === 'Patterns' ? 'pattern' : 'other';
    const isInteractive = kind === 'component' ? interactive(e.importPath) : null;

    const sentences = (d.summary || '').split(/(?<=[.!?])\s+/).filter(Boolean).length;
    const c = r.checks;
    c.summary = { applies: true, pass: !!d.summary && sentences === 1 && d.summary.length <= 160, detail: d.summary ? `${d.summary.length} chars, ${sentences} sentence(s)` : 'none' };
    c.whenToUse = { applies: kind !== 'other', pass: /when to use|use (it )?when/i.test(H + T) && /when not to use|use something else|don['\u2019]?t use|do not use|when to avoid/i.test(H + T) };
    c.doDont = { applies: kind === 'component', pass: /\bdo\b/i.test(H) && /\bdon['\u2019]?t\b/i.test(H) };
    c.keyboard = { applies: kind === 'component' && isInteractive === true, pass: /keyboard/i.test(H) && d.tables > 0 };
    c.accessibility = { applies: kind === 'component', pass: /accessib|a11y/i.test(H) };
    const tokenNames = [...new Set([...T.matchAll(/(?<![\w/])--[a-z][a-z0-9-]*/gi)].map((m) => m[0]))];
    const bad = tokenNames.filter((n) => !tokenKnown(n));
    const shorthand = [...new Set([...T.matchAll(/\b(?:border|color|spacing|size|typography|shadow|breakpoint)\/[a-z0-9/-]+/g)].map((m) => m[0]))].filter((n) => !slashNames.has(n));
    c.tokenNames = { applies: true, pass: bad.length + shorthand.length === 0, detail: [...bad, ...shorthand].slice(0, 5).join(', ') };
    const px = [...T.matchAll(/\b\d+(?:\.\d+)?px\b/g)].length, hex = [...T.matchAll(/#[0-9a-f]{6}\b/gi)].length;
    c.typedValues = { applies: true, pass: px + hex === 0, detail: `${px} px, ${hex} hex` };
    const hist = [...T.matchAll(/\b\d{4}-\d{2}-\d{2}\b|\b\d{1,2} (?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]* 20\d\d\b|\b\d+:\d+\b(?=[^\n]*node)|\bher pick\b|\bElleta (?:confirmed|picked)\b|\bpicked [A-E]\b/gi)].length;
    c.history = { applies: e.id !== 'changelog--docs' && !/changelog/i.test(e.title), pass: hist === 0, detail: `${hist} dated note(s)` };

    const real = consoleErrs.filter((m) => !/vite-inject-mocker|Failed to load resource/.test(m) && !/cannot be a descendant|cannot contain a nested|unrecognized|hydration/i.test(m));
    const broken = d.error ? `Story UI says "${d.error}"` : real.length ? `console error: ${real[0].slice(0, 80)}` : !d.h1 ? 'no title on the page' : null;
    r.state = broken ? 'Broken' : Object.values(c).some((x) => x.applies && !x.pass) ? 'Needs work' : 'Ready';
    if (broken) r.reasons.push(broken);
    for (const [k, v] of Object.entries(c)) if (v.applies && !v.pass) r.reasons.push(`${k}${v.detail ? `: ${v.detail}` : ''}`);
  } catch (err) {
    r.state = 'Broken'; r.reasons.push(`did not load: ${String(err.message).slice(0, 80)}`);
  }
  results.push(r);
}
await browser.close();

const names = ['summary', 'whenToUse', 'doDont', 'keyboard', 'accessibility', 'tokenNames', 'typedValues', 'history'];
const checks = Object.fromEntries(names.map((n) => {
  const rel = results.filter((r) => r.checks[n]?.applies);
  return [n, { checked: rel.length, failed: rel.filter((r) => !r.checks[n].pass).length }];
}));
const structure = ['summary', 'whenToUse', 'doDont', 'keyboard', 'accessibility'];
const summary = {
  docsPagesInIndex: docs.length, pagesChecked: results.length, storiesInIndex: stories.length,
  states: Object.fromEntries(['Ready', 'Needs work', 'Broken'].map((s) => [s, results.filter((r) => r.state === s).length])),
  onTemplate: results.filter((r) => structure.every((n) => !r.checks[n]?.applies || r.checks[n].pass) && r.state !== 'Broken').length,
};
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, JSON.stringify({
  generatedBy: 'scripts/storybook-health.mjs', date: new Date().toISOString().slice(0, 10), base,
  notOn: 'Light theme, 1440 wide, docs pages only. Stories, dark themes and other widths are not loaded.',
  definitions: {
    onTemplate: 'summary is one sentence of 160 characters or fewer, When to use and When not to use, Do and Don\'t (components), a keyboard table (components that take input), an accessibility section (components)',
    keyboardApplies: 'a heuristic: the part\'s source mentions onClick, onKeyDown, role, href, input and the like',
    tokenNames: 'a --css-variable or a Figma-style name (border/strong) in the page text that is not in the brain\'s tokens or declared by a part',
  },
  summary, checks, pages: results,
}, null, 1) + '\n');
console.log(`checked ${summary.pagesChecked} of ${summary.docsPagesInIndex} docs pages · Ready ${summary.states.Ready}, Needs work ${summary.states['Needs work']}, Broken ${summary.states.Broken} · on the template ${summary.onTemplate}`);
for (const [k, v] of Object.entries(checks)) console.log(`  ${k}: failed ${v.failed} of ${v.checked}`);
console.log(`wrote ${out}`);
if (strict && summary.states.Broken) process.exit(1);
