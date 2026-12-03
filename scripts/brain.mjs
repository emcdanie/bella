#!/usr/bin/env node
// The BELLA brain: facts about BELLA, generated from BELLA's own sources, never typed.
//
//   node scripts/brain.mjs build    write brain/*.json
//   node scripts/brain.mjs check    fail if brain/*.json drifted from the sources, print counts
//
// Sources: specs/components/*.spec.yaml, tokens/contracts.json, tokens/bella.json,
// tokens/figma/ (the three tiers), Storybook's manifests/components.json, and W3C's
// official wcag.json (brain/sources/wcag.json, copied unchanged from
// https://www.w3.org/WAI/WCAG22/wcag.json, W3C Software and Document License).
//
// The file split (parts, tokens, brand, accessibility) and the idea of an agent-facing
// helper borrow the shape of eddie-brain, MIT License, Copyright (c) 2025 Brad Frost Web.
// No code is copied.
import { readFileSync, readdirSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import yaml from 'js-yaml';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(resolve(ROOT, p), 'utf8');
const json = (p) => JSON.parse(read(p));
const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');
const first = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();

export const MANIFEST_PATH =
  process.env.BELLA_STORYBOOK_MANIFEST || resolve(ROOT, 'storybook-static/manifests/components.json');

// ---------- accessibility facts, read from the component code and its contract ----------
// A spec records only the first element of the first render path (Button came out as a link).
// Here every element the .tsx renders is read: a native element's own role, or the role
// attribute that overrides it. Only real WAI-ARIA 1.2 roles are kept.
export const ARIA_ROLES = new Set(('alert alertdialog application article banner blockquote button caption cell checkbox code columnheader combobox complementary contentinfo definition deletion dialog document emphasis feed figure form generic grid gridcell group heading img insertion link list listbox listitem log main marquee math menu menubar menuitem menuitemcheckbox menuitemradio meter navigation none note option paragraph presentation progressbar radio radiogroup region row rowgroup rowheader scrollbar search searchbox separator slider spinbutton status strong subscript superscript switch tab table tablist tabpanel term textbox time timer toolbar tooltip tree treegrid treeitem').split(' '));
export const NOT_RECORDED = 'not recorded';
const LIVE = new Set(['alert', 'status', 'log', 'timer', 'marquee']);
const WIDGET = ['dialog', 'alertdialog', 'table', 'grid', 'treegrid', 'tablist', 'menubar', 'menu', 'listbox', 'tree', 'toolbar', 'radiogroup', 'navigation', 'combobox', 'textbox', 'searchbox', 'slider', 'spinbutton', 'switch', 'checkbox', 'radio', 'tab', 'menuitem', 'menuitemcheckbox', 'menuitemradio', 'treeitem', 'gridcell', 'button', 'link', 'progressbar', 'meter', 'scrollbar'];
const RANK = (r) => (WIDGET.includes(r) ? WIDGET.indexOf(r) : LIVE.has(r) ? 200 : 100);
const nativeRole = (tag, attrs) => {
  if (tag === 'input') {
    const t = attrs.match(/\btype=\{?["']([\w-]+)["']/)?.[1] || 'text';
    return { checkbox: 'checkbox', radio: 'radio', range: 'slider', search: 'searchbox', button: 'button', submit: 'button', hidden: null }[t] ?? 'textbox';
  }
  if (tag === 'section' || tag === 'form') return /aria-label(ledby)?=/.test(attrs) ? (tag === 'section' ? 'region' : 'form') : null;
  if (/^h[1-6]$/.test(tag)) return 'heading';
  return { a: 'link', button: 'button', select: 'combobox', textarea: 'textbox', dialog: 'dialog', details: 'group', summary: 'button', nav: 'navigation', ul: 'list', ol: 'list', li: 'listitem', table: 'table', progress: 'progressbar', meter: 'meter', header: 'banner', footer: 'contentinfo', main: 'main', aside: 'complementary', article: 'article', hr: 'separator', img: 'img' }[tag] ?? null;
};
const NATIVE_KEYS = {
  button: ['Enter activates', 'Space activates'], link: ['Enter follows the link'],
  combobox: ['Arrow keys move through the options (native select)'], textbox: ['Type to enter text'], searchbox: ['Type to enter text'],
  checkbox: ['Space toggles'], radio: ['Arrow keys move between options'], slider: ['Arrow keys change the value'],
};
// a named key anywhere in a key handler file; Space only where it is compared to a key (key === ' ' or case ' ')
const KEY_IN_HANDLER = /['"](ArrowLeft|ArrowRight|ArrowUp|ArrowDown|Home|End|PageUp|PageDown|Enter|Escape|Tab)['"]|(?:key\s*[!=]==?\s*|case\s+)['"]( )['"]/g;
const KEY_WORDS = /\b(Tab|Enter|Space|Esc|Escape|arrow keys|arrows|Arrow[A-Z]\w*|Home|End|PageUp|PageDown)\b/;
// comments blanked to spaces so line numbers still count
const blankComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' ')).replace(/(^|[\s;{}(),])\/\/[^\n]*/g, (m, p) => p + ' '.repeat(m.length - p.length));
const TAG_RE = /<([a-zA-Z][\w.]*)\b((?:[^<>{}]|\{(?:[^{}]|\{(?:[^{}]|\{[^{}]*\})*\})*\})*)\/?>/g;

export function readA11y(name, tsx, contractA11y, hasHrefProp) {
  const at = (i) => `src/components/${name}/${name}.tsx:${tsx.slice(0, i).split('\n').length}`;
  const code = blankComments(tsx);
  const els = [];
  for (const m of code.matchAll(TAG_RE)) {
    const [, tag, attrs] = m;
    const lower = tag === tag.toLowerCase();
    let role = null; let source = null;
    const ra = attrs.match(/\brole=(\{[^}]*\}|"[^"]*"|'[^']*')/);
    if (ra) {
      const vals = [...ra[1].matchAll(/['"]([a-z]+)['"]/g)].map((x) => x[1]).filter((v) => ARIA_ROLES.has(v));
      if (vals.length) { role = vals[0]; source = 'role attribute'; }
    }
    if (!role && lower) { role = nativeRole(tag, attrs); source = role ? `native <${tag}>` : null; }
    const focusable = /\btabIndex=\{?\s*['"]?0/.test(attrs);
    if (role || focusable) els.push({ role, tag, source, at: at(m.index), focusable });
  }
  // roles set through a spread props object ({ role: 'progressbar', ... }) and headings whose level is a prop
  for (const m of code.matchAll(/\brole:\s*['"]([a-z]+)['"]/g)) if (ARIA_ROLES.has(m[1])) els.push({ role: m[1], tag: null, source: 'role in a props object', at: at(m.index) });
  const hl = code.match(/`h\$\{|['"]h[1-6]['"]/);
  if (hl && !els.some((e) => e.role === 'heading')) els.push({ role: 'heading', tag: 'h1-h6', source: 'native <h1>-<h6>, level from a prop', at: at(hl.index) });
  const roles = els.filter((e) => e.role).sort((a, b) => RANK(a.role) - RANK(b.role));
  const main = roles.find((e) => !LIVE.has(e.role)) || roles[0] || null;
  // a part that is a button or a link on different render paths (Button with href) says both
  const pair = ['button', 'link'];
  const also = [];
  if (main && pair.includes(main.role)) for (const e of roles) if (pair.includes(e.role) && e.role !== main.role && !also.some((a) => a.role === e.role))
    also.push({ role: e.role, when: e.role === 'link' && hasHrefProp ? 'when href is set' : 'on another render path', at: e.at });
  const liveRegions = roles.filter((e) => LIVE.has(e.role) && e !== main).map((e) => ({ role: e.role, at: e.at }));
  const contains = [...new Set(roles.filter((e) => e !== main && !LIVE.has(e.role) && !also.some((a) => a.at === e.at)).map((e) => e.role))];

  // keys: the native keys of the part's own element(s), the keys its handlers name, and the contract's words
  const keys = [];
  const addKey = (k, where) => { if (!keys.some((x) => x.key === k)) keys.push({ key: k, at: where }); };
  for (const e of [main, ...roles].filter(Boolean)) for (const k of NATIVE_KEYS[e.role] || []) addKey(k, e.at);
  if (main?.role === 'dialog' && /showModal\(/.test(code)) addKey('Esc closes (native modal dialog)', main.at);
  if (/onKey(Down|Up)|addEventListener\(\s*['"]key/.test(code)) for (const m of code.matchAll(KEY_IN_HANDLER)) addKey(`${m[1] || 'Space'} (handled in the code)`, at(m.index));
  const fromContract = String(contractA11y || '').split(/(?<=[.;])\s+/).filter((s) => KEY_WORDS.test(s)).map((s) => s.trim());
  const focusable = els.some((e) => e.focusable) || roles.some((e) => WIDGET.includes(e.role) && !['progressbar', 'meter', 'table', 'navigation', 'radiogroup', 'toolbar'].includes(e.role));
  let keyboard;
  if (keys.length || fromContract.length) keyboard = [...keys.map((k) => `${k.key} (${k.at})`), ...fromContract.map((s) => `contract: ${s}`)];
  else if (!focusable) keyboard = 'none: renders nothing focusable (read from the code)';
  else keyboard = NOT_RECORDED;
  return {
    role: main?.role || NOT_RECORDED,
    roleFacts: main ? { element: main.source, at: main.at, ...(also.length ? { also } : {}), ...(liveRegions.length ? { liveRegions } : {}), ...(contains.length ? { contains } : {}) } : { note: 'no element with a role found in the .tsx' },
    keyboard,
  };
}

// ---------- parts ----------
function buildParts() {
  const specFiles = readdirSync(resolve(ROOT, 'specs/components')).filter((f) => f.endsWith('.spec.yaml')).sort();
  const contracts = Object.entries(json('tokens/contracts.json').component).map(([key, c]) => ({
    key, ...c.$extensions.bella,
  }));
  const contractByNorm = new Map(contracts.map((c) => [norm(c.name), c]));
  // what the code exports: a folder's own <Name>.tsx and every exported function or const in it
  // (a spec's status can lag the code, so "in code" is read from the code itself)
  const exported = new Set();
  for (const d of readdirSync(resolve(ROOT, 'src/components'))) {
    const f = resolve(ROOT, 'src/components', d, `${d}.tsx`);
    if (!existsSync(f)) continue;
    exported.add(norm(d));
    for (const m of readFileSync(f, 'utf8').matchAll(/export (?:default )?(?:function|const) ([A-Z]\w+)/g)) exported.add(norm(m[1]));
  }

  if (!existsSync(MANIFEST_PATH)) {
    throw new Error(`Storybook manifest not found at ${MANIFEST_PATH}. Run "npm run build-storybook" first, or set BELLA_STORYBOOK_MANIFEST.`);
  }
  const manifest = Object.values(JSON.parse(readFileSync(MANIFEST_PATH, 'utf8')).components);
  const manifestByNorm = new Map(manifest.map((m) => [norm(m.name), m]));

  const specNames = new Set();
  const parts = specFiles.map((f) => {
    const s = yaml.load(read(`specs/components/${f}`));
    specNames.add(norm(s.name));
    const c = contractByNorm.get(norm(s.name));
    const m = manifestByNorm.get(norm(s.name));
    const guidance = s.guidance || {};
    const a11y = s.a11y || null;
    const tsxPath = resolve(ROOT, 'src/components', s.name, `${s.name}.tsx`);
    const facts = existsSync(tsxPath)
      ? readA11y(s.name, readFileSync(tsxPath, 'utf8'), c?.a11y, (s.props || []).some((p) => p.name === 'href'))
      : { role: NOT_RECORDED, roleFacts: { note: 'no code yet (figma-only)' }, keyboard: NOT_RECORDED };
    const orNot = (l) => (l && l.length ? l : NOT_RECORDED);
    const rows = guidance.whenToUse || [];
    const useInstead = rows.filter((r) => r.kind === 'Instead' && r.visual).map((r) => ({ task: first(r.task), use: r.visual }));
    const anatomy = (s.anatomy?.parts || []).map((p) => p.name);
    const slots = (s.props || []).filter((p) => /ReactNode|ReactElement|JSX\.Element/.test(p.type || '')).map((p) => p.name);
    return {
      name: s.name,
      status: s.status || 'coded',
      inCode: exported.has(norm(s.name)),
      category: s.category || c?.category || null,
      summary: first(guidance.lead || s.lead?.text),
      rendersAs: s.rendersAs || null,
      composedOf: s.composedOf || undefined,
      props: (s.props || []).map((p) => ({
        name: p.name, type: p.type, ...(p.values ? { values: p.values } : {}),
        ...(p.default !== undefined ? { default: p.default } : {}), required: !!p.required,
      })),
      states: s.states?.contract || c?.states || [],
      use: orNot(s.usage?.use || c?.usage),
      dont: orNot(s.usage?.dont || c?.dont),
      useInstead: orNot(useInstead),
      anatomy: orNot(anatomy),
      slots: orNot(slots),
      keyWords: guidance.keyWords || [],
      role: facts.role,
      roleFacts: facts.roleFacts,
      keyboard: facts.keyboard,
      nameSource: a11y?.nameSource?.value ?? NOT_RECORDED,
      tokensUsed: orNot([...new Set((s.tokens?.used || []).map((t) => t.token))].sort()),
      accessibility: a11yLinks(a11y, s, facts),
      links: {
        storybookPage: s.links?.storybook || null,
        storybookId: m?.id || null,
        stories: (m?.stories || []).map((x) => x.name),
        source: s.links?.github || null,
      },
      sources: { spec: `specs/components/${f}`, contract: !!c, storybook: !!m },
    };
  });

  // AGENTS.md's "Not in BELLA yet" line: the names before its first full stop, bracketed notes left out
  const agents = read('AGENTS.md').match(/Not in BELLA yet[^:]*:\s*(.+)/)?.[1] ?? '';
  const notInBella = agents.replace(/\([^)]*\)/g, '').split('.')[0].split(',').map((x) => x.trim()).filter(Boolean);
  const gaps = {
    specWithoutCode: parts.filter((p) => !p.inCode).map((p) => p.name).sort(),
    notInBella,
    specWithoutContract: parts.filter((p) => !p.sources.contract).map((p) => p.name),
    contractWithoutSpec: contracts.filter((c) => !specNames.has(norm(c.name))).map((c) => c.name),
    specWithoutStorybook: parts.filter((p) => !p.sources.storybook).map((p) => p.name),
    storybookWithoutSpec: manifest.filter((m) => !specNames.has(norm(m.name))).map((m) => m.name),
  };
  const counts = {
    specs: { source: 'specs/components/*.spec.yaml', count: specFiles.length },
    contracts: { source: 'tokens/contracts.json component', count: contracts.length },
    storybook: { source: 'storybook manifests/components.json', count: manifest.length },
  };
  return { parts, gaps, counts };
}

// ---------- accessibility ----------
const strip = (h) => String(h || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
function loadWcag() {
  const w = json('brain/sources/wcag.json');
  const out = [];
  for (const p of w.principles) for (const g of p.guidelines)
    for (const s of g.successcriteria)
      out.push({
        id: s.num, name: s.handle, level: s.level, principle: p.handle, guideline: `${g.num} ${g.handle}`,
        added: s.versions?.[0] === '2.0' ? undefined : `WCAG ${s.versions?.[0]}`,
        summary: strip(s.title),
        url: `https://www.w3.org/TR/WCAG22/#${s.id}`,
        ...(s.num === '4.1.1' ? { note: 'Obsolete in WCAG 2.2, kept in the official data' } : {}),
      });
  return out;
}
// A part's accessibility spec names facts (keyboard, focus ring, name source ...). Each fact maps
// to the success criteria it is evidence for. The link names the spec field that triggered it.
function a11yLinks(a, s, facts) {
  if (!a) return [];
  const out = [];
  const add = (id, field) => out.push({ criterion: id, because: `a11y.${field}` });
  if (facts.role !== NOT_RECORDED) add('4.1.2', 'role');
  if (a.nameSource) { add('4.1.2', 'nameSource'); if (/visible/i.test(JSON.stringify(a.nameSource))) add('2.5.3', 'nameSource'); }
  if (Array.isArray(facts.keyboard)) add('2.1.1', 'keyboard');
  if ((a.focusRing || []).length) { add('2.4.7', 'focusRing'); add('2.4.11', 'focusRing'); add('1.4.11', 'focusRing'); }
  if (a.reducedMotion) add('2.3.3', 'reducedMotion');
  if (a.targetPx) add('2.5.8', 'targetPx');
  if ((s.contrast?.pairs || []).length) { add('1.4.6', 'contrast'); add('1.4.11', 'contrast'); }
  const seen = new Set();
  return out.filter((l) => !seen.has(l.criterion) && seen.add(l.criterion));
}

// ---------- tokens ----------
function leaves(o, p = [], out = []) {
  for (const [k, v] of Object.entries(o)) {
    if (v && typeof v === 'object' && '$value' in v) out.push([[...p, k].join('.'), v]);
    else if (v && typeof v === 'object' && !k.startsWith('$')) leaves(v, [...p, k], out);
  }
  return out;
}
function buildTokens() {
  const b = json('tokens/bella.json');
  const themes = Object.keys(b.themes);
  const byName = new Map();
  for (const th of themes) for (const [name, v] of leaves(b.themes[th])) {
    const t = byName.get(name) || { name, css: v.css, tier: v.tier, type: v.$type, description: first(v.$description), values: {}, aliases: {} };
    t.values[th] = v.$value;
    if (v.alias) t.aliases[th] = v.alias;
    byName.set(name, t);
  }
  const tokens = [...byName.values()].map((t) => ({ ...t, aliases: Object.keys(t.aliases).length ? t.aliases : undefined }));
  // the same three tiers, counted from the files Figma exports
  const f = (p) => leaves(json(`tokens/figma/${p}.json`)).length;
  const figmaTier = {
    primitive: f('primitive') + f('shadow'), breakpoint: f('breakpoints/small'),
    semantic: f('semantic/chip-light'), component: f('component/chip-light'),
  };
  const tier = (t) => tokens.filter((x) => x.tier === t).length;
  const counts = {
    perTheme: { source: 'tokens/bella.json, every theme', count: tokens.length, themes: themes.length },
    ...Object.fromEntries(Object.keys(figmaTier).map((t) => [`tier:${t}`, { source: `tokens/figma/ (${t})`, count: figmaTier[t], brain: tier(t) }])),
  };
  return { tokens, themes, counts, tiers: { primitive: 'plain scale', semantic: 'shared meaning', component: "one part's own token", breakpoint: 'values that change by screen size' } };
}

// ---------- the files ----------
export function generate() {
  const { parts, gaps, counts: pc } = buildParts();
  const t = buildTokens();
  const wcag = loadWcag();
  const wcagIds = new Set(wcag.map((w) => w.id));
  const linked = parts.flatMap((p) => p.accessibility.map((l) => l.criterion));
  const stamp = { generatedBy: 'scripts/brain.mjs', note: 'Generated. Do not edit by hand. Run "node scripts/brain.mjs build".' };
  return {
    'brain/parts.json': { ...stamp, counts: { ...pc, brain: parts.length }, gaps, parts },
    'brain/tokens.json': { ...stamp, themes: t.themes, tiers: t.tiers, counts: t.counts, tokens: t.tokens },
    'brain/accessibility.json': {
      ...stamp, standard: 'WCAG 2.2', source: 'brain/sources/wcag.json (W3C)',
      counts: { criteria: { source: 'W3C wcag.json successcriteria', count: wcag.length, brain: wcag.length }, partsWithLinks: parts.filter((p) => p.accessibility.length).length },
      unknownCriteriaLinked: [...new Set(linked.filter((c) => !wcagIds.has(c)))],
      criteria: wcag,
    },
    'brain/brand.json': {
      ...stamp, status: 'stub',
      note: 'The brand book is still being drafted. Nothing is stated here until it is approved; agents must say "brand not in the brain yet" rather than answer from memory.',
      source: null,
    },
  };
}

const fmt = (o) => JSON.stringify(o, null, 2) + '\n';
export function readBrain() {
  return Object.fromEntries(['parts', 'tokens', 'brand', 'accessibility'].map((n) => [n, json(`brain/${n}.json`)]));
}

function report(files) {
  const lines = [];
  const row = (label, source, brain) => lines.push(`${brain === source ? 'ok  ' : 'FAIL'} ${label}: source ${source}, brain ${brain}`);
  const p = files['brain/parts.json'], tk = files['brain/tokens.json'], ac = files['brain/accessibility.json'];
  row('parts vs specs', p.counts.specs.count, p.parts.length);
  row('parts with a contract', p.counts.contracts.count, p.parts.filter((x) => x.sources.contract).length + p.gaps.contractWithoutSpec.length);
  row('parts with a Storybook entry', p.counts.storybook.count, p.parts.filter((x) => x.sources.storybook).length + p.gaps.storybookWithoutSpec.length);
  row('tokens per theme', tk.counts.perTheme.count, tk.tokens.length);
  for (const t of ['primitive', 'breakpoint', 'semantic', 'component']) row(`tier ${t}`, tk.counts[`tier:${t}`].count, tk.counts[`tier:${t}`].brain);
  row('WCAG 2.2 criteria', ac.counts.criteria.count, ac.criteria.length);
  const badRoles = p.parts.filter((x) => x.role !== NOT_RECORDED && !ARIA_ROLES.has(x.role)).map((x) => `${x.name} (${x.role})`);
  lines.push(`${badRoles.length ? 'FAIL' : 'ok  '} every role is a WAI-ARIA role: ${p.parts.length - badRoles.length} of ${p.parts.length}${badRoles.length ? `; not roles: ${badRoles.join(', ')}` : ''}`);
  const nr = (f) => p.parts.filter((x) => x[f] === NOT_RECORDED).length;
  lines.push(`not recorded: role ${nr('role')}, keyboard ${nr('keyboard')}, use ${nr('use')}, dont ${nr('dont')}, anatomy ${nr('anatomy')} (of ${p.parts.length} parts)`);
  if (ac.unknownCriteriaLinked.length) lines.push(`FAIL parts link to unknown criteria: ${ac.unknownCriteriaLinked}`);
  lines.push(`not in code yet ${p.gaps.specWithoutCode.length}, not in BELLA yet ${p.gaps.notInBella.length}; gaps the sources disagree on: no contract ${p.gaps.specWithoutContract.length}, contract with no spec ${p.gaps.contractWithoutSpec.length}, no Storybook entry ${p.gaps.specWithoutStorybook.length}, Storybook entry with no spec ${p.gaps.storybookWithoutSpec.length}`);
  return lines;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const cmd = process.argv[2];
  const files = generate();
  if (cmd === 'build') {
    mkdirSync(resolve(ROOT, 'brain'), { recursive: true });
    for (const [p, o] of Object.entries(files)) writeFileSync(resolve(ROOT, p), fmt(o));
    console.log(report(files).join('\n'));
  } else if (cmd === 'check') {
    const lines = report(files);
    const drift = Object.entries(files).filter(([p, o]) => !existsSync(resolve(ROOT, p)) || read(p) !== fmt(o)).map(([p]) => p);
    console.log(lines.join('\n'));
    if (drift.length) console.log(`FAIL drifted from the sources: ${drift.join(', ')}. Run "node scripts/brain.mjs build".`);
    if (drift.length || lines.some((l) => l.startsWith('FAIL'))) process.exit(1);
    console.log('brain matches its sources');
  } else if (cmd === 'health') {
    // the brain's health: do the files match their sources, where do the sources disagree, and how is Storybook
    const drift = Object.entries(files).filter(([p, o]) => !existsSync(resolve(ROOT, p)) || read(p) !== fmt(o)).map(([p]) => p);
    const g = files['brain/parts.json'].gaps;
    console.log(drift.length ? `Brain: DRIFTED (${drift.join(', ')})` : 'Brain: matches its sources');
    console.log(`Sources disagree: ${Object.entries(g).map(([k, v]) => `${k} ${v.length}`).join(', ')}`);
    const sb = resolve(ROOT, 'brain/health/storybook.json');
    if (!existsSync(sb)) console.log('Storybook: Not measured (run "npm run brain:health")');
    else {
      const h = JSON.parse(readFileSync(sb, 'utf8'));
      console.log(`Storybook (${h.date}): checked ${h.summary.pagesChecked} of ${h.summary.docsPagesInIndex} docs pages; Ready ${h.summary.states.Ready}, Needs work ${h.summary.states['Needs work']}, Broken ${h.summary.states.Broken}; on the template ${h.summary.onTemplate}`);
      for (const [k, v] of Object.entries(h.checks)) console.log(`  ${k}: failed ${v.failed} of ${v.checked}`);
    }
    if (drift.length) process.exit(1);
  } else {
    console.error('usage: node scripts/brain.mjs build|check|health');
    process.exit(2);
  }
}
