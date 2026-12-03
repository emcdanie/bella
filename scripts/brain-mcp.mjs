#!/usr/bin/env node
// BELLA brain helper: a local MCP server (stdio, no dependencies) that answers from brain/*.json.
// Shape of the tools borrows eddie-brain, MIT License, Copyright (c) 2025 Brad Frost Web. No code copied.
// Add to a client:  { "command": "node", "args": ["scripts/brain-mcp.mjs"] }
// Test without a client:  node scripts/brain-mcp.mjs --call get_part '{"name":"Button"}'
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { ROOT } from './brain.mjs';

const load = (n) => JSON.parse(readFileSync(resolve(ROOT, `brain/${n}.json`), 'utf8'));
const brain = { parts: load('parts'), tokens: load('tokens'), a11y: load('accessibility'), brand: load('brand') };
const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
const NOT = (what, near) => ({ found: false, message: `"${what}" is not in the BELLA brain. Do not answer from memory; say it is not in the brain.`, nearest: near });

const partByName = (n) => brain.parts.parts.find((p) => norm(p.name) === norm(n));
const tokenByName = (n) => {
  const q = String(n).replace(/^var\(|\)$/g, '').replace(/^--/, '');
  return brain.tokens.tokens.find((t) => t.name === q || t.css === `--${q}` || t.name.replace(/\./g, '-') === q);
};
const STOP = new Set('a an the for to of and or in on with is are what which that this it something anything need want show me my'.split(' '));
const stem = (w) => w.replace(/(ing|ed|es|s)$/, '');
const words = (q) => String(q).toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 1 && !STOP.has(w)).map(stem);

function near(list, key, q, n = 5) {
  const ws = words(q);
  return list.map((x) => ({ x, s: ws.filter((w) => key(x).toLowerCase().includes(w)).length })).filter((r) => r.s).sort((a, b) => b.s - a.s).slice(0, n).map((r) => key(r.x));
}

// ---------- check_file rules: every value is read from brain/tokens.json, never typed here ----------
const tok = brain.tokens.tokens;
const px = (v) => { const m = String(v).match(/^(-?\d*\.?\d+)(px|rem|em|pt)?$/); if (!m) return null; const n = parseFloat(m[1]); return m[2] === 'rem' || m[2] === 'em' ? n * 16 : m[2] === 'pt' ? n * 4 / 3 : n; };
const scale = (re, prefer) => tok.filter((t) => re.test(t.css)).map((t) => ({ css: t.css, px: px(Object.values(t.values)[0]), tier: t.tier }))
  .filter((t) => t.px !== null).sort((a, b) => a.px - b.px || (a.tier === prefer ? -1 : 1));
const SPACING = scale(/^--spacing-\d+$/, 'primitive');
const RADII = scale(/^--border-radius-/, 'semantic');
const FONT = scale(/^--typography-.*font-size/, 'semantic');
const nearest = (list, n) => {
  const exact = list.filter((t) => Math.abs(t.px) === Math.abs(n));
  if (exact.length) return { exact: true, tokens: exact.map((t) => t.css) };
  const lo = [...list].reverse().find((t) => t.px < Math.abs(n)), hi = list.find((t) => t.px > Math.abs(n));
  return { exact: false, tokens: [lo, hi].filter(Boolean).map((t) => t.css) };
};
const asVar = (css, neg) => (neg ? `calc(-1 * var(${css}))` : `var(${css})`);
const NAMED = new Set('aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen lightskyblue lightslategray lightslategrey lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue slateblue slategray slategrey snow springgreen steelblue tan teal thistle tomato turquoise violet wheat white whitesmoke yellow yellowgreen'.split(' '));
const COLOUR_PROPS = /^(color|background|background-color|border|border-(top|right|bottom|left)(-color)?|border-color|outline|outline-color|fill|stroke|box-shadow|text-decoration-color|caret-color|accent-color|backgroundColor|borderColor|outlineColor|textDecorationColor|caretColor|accentColor|boxShadow)$/;
const SPACE_PROPS = /^(padding|margin|gap|row-gap|column-gap|padding-(top|right|bottom|left|inline|block)(-start|-end)?|margin-(top|right|bottom|left|inline|block)(-start|-end)?|inset|paddingTop|paddingRight|paddingBottom|paddingLeft|paddingInline|paddingBlock|marginTop|marginRight|marginBottom|marginLeft|marginInline|marginBlock|rowGap|columnGap)$/;
const RADIUS_PROPS = /^(border-radius|border-(top|bottom)-(left|right)-radius|borderRadius|border(Top|Bottom)(Left|Right)Radius)$/;
const FONT_PROPS = /^(font-size|fontSize)$/;
// a raw HTML element where a BELLA part exists; the part is named only if it is in the brain
const RAW = [
  [/<button\b/, 'Button', 'raw <button>: use Button (small inline action: ActionChip; filter or toggle: FilterChip)'],
  [/<a\s[^>]*\bhref\b|<a>/, 'Link', 'raw <a>: use Link (an action that looks like a button: Button with href)'],
  [/<input\b[^>]*type=["']range["']/, 'Slider', 'raw range <input>: use Slider'],
  [/<input\b[^>]*type=["']search["']/, 'SearchField', 'raw search <input>: use SearchField'],
  [/<input\b(?![^>]*type=["'](range|search|hidden|checkbox|radio)["'])/, 'Input', 'raw <input>: use Input'],
  [/<input\b[^>]*type=["'](checkbox|radio)["']/, null, 'raw checkbox or radio: BELLA has no part for it yet; stop and say which part is missing (AGENTS.md rule 3)'],
  [/<h[1-6]\b/, 'Heading', 'raw heading: use Heading (it carries BELLA\'s display type and sizes; tier and as set the level)'],
  [/<select\b/, 'Select', 'raw <select>: use Select'],
  [/<textarea\b/, 'Input', 'raw <textarea>: use Input with multiline'],
  [/<details\b|<summary\b/, 'Disclosure', 'raw <details>: use Disclosure'],
  [/<dialog\b/, 'Drawer', 'raw <dialog>: use Drawer'],
  [/<table\b/, 'DataTable', 'raw <table>: use DataTable (a table built from parts: TableRow, TableCell)'],
  [/<progress\b/, 'Progress', 'raw <progress>: use Progress'],
];
const isBellaPartFile = (path) => !!path && /\/src\/components\/[^/]+\/[^/]+\.(tsx|jsx)$/.test(resolve(path)) && resolve(path).startsWith(resolve(ROOT, 'src/components'));

const hex6 = (h) => { h = h.toLowerCase().replace('#', ''); if (h.length === 3 || h.length === 4) h = [...h].map((c) => c + c).join(''); return '#' + h.slice(0, 6) + (h.length === 8 && h.slice(6) !== 'ff' ? h.slice(6) : ''); };
const rgbHex = (s) => { const n = s.match(/[\d.]+%?/g)?.map(Number); if (!/^rgba?/.test(s) || !n || n.length < 3 || (n[3] !== undefined && n[3] !== 1)) return null; return '#' + n.slice(0, 3).map((x) => Math.round(x).toString(16).padStart(2, '0')).join(''); };
// colour tokens whose value (in any theme) is this exact colour, semantic first
// colour tokens whose value (in any theme) is this exact colour: the ones named for the property first
// (background, content for text, border), then semantic before primitive
const ROLE_OF = (prop) => (/background/i.test(prop) ? '--color-background-' : /^color$/i.test(prop) ? '--color-content-' : /border|outline/i.test(prop) ? '--color-border-' : null);
const colourTokens = (h, prop) => { const pre = ROLE_OF(prop || ''); const rank = (t) => (pre && t.css.startsWith(pre) ? 0 : 2) + (t.tier === 'semantic' ? 0 : 1);
  return tok.filter((t) => t.type === 'color' && Object.values(t.values).some((v) => typeof v === 'string' && v.startsWith('#') && hex6(v) === h)).sort((x, y) => rank(x) - rank(y)).map((t) => t.css); };
const closest = (n, list) => [...list].sort((x, y) => Math.abs(x.px - n) - Math.abs(y.px - n) || y.px - x.px)[0];

export function checkSource(src, { path } = {}) {
  const out = [];
  const known = new Set(tok.map((t) => t.css));
  const inPart = isBellaPartFile(path);
  // custom properties the file sets itself (--x: in CSS, '--x' as a style key) are local, not BELLA tokens
  const local = new Set([...src.matchAll(/(--[a-zA-Z0-9-]+)\s*:|['"](--[a-zA-Z0-9-]+)['"]/g)].map((m) => m[1] || m[2]));
  src.split('\n').forEach((ln, i) => {
    if (/^\s*(\/\/|\/\*|\*)/.test(ln)) return;
    const at = (found, problem, use, replace, col) => out.push({ line: i + 1, ...(col !== undefined ? { col: col + 1 } : {}), found, problem, use, ...(replace ? { replace } : {}) });
    const inline = /style=\{\{/.test(ln);
    const where = inline ? ' (inline style)' : '';
    const propAt = (idx) => [...ln.slice(0, idx).matchAll(/([a-zA-Z-]+)\s*:/g)].pop()?.[1];
    const colour = (found, kind, h, idx) => {
      const ts = h ? colourTokens(h, propAt(idx)) : [];
      if (ts.length) at(found, `${kind}${where}: use a colour token`, `var(${ts[0]})${ts.length > 1 ? ` (same value, pick by meaning: ${ts.slice(1, 4).join(', ')})` : ''}`, `var(${ts[0]})`, idx);
      else at(found, `${kind}${where}: not a BELLA colour; use a colour token`, 'a --color-* token for its meaning: find "colour" or get_token', undefined, idx);
    };
    // property: value pairs, in CSS (padding: 13px) and in style objects (padding: 13 or '13px')
    for (const m of ln.matchAll(/([a-zA-Z-]+)\s*:\s*(['"]?)([^;,'"}{]+)\2/g)) {
      const [pair0, prop, q, raw] = m; const val = raw.trim(); const pair = pair0.trimEnd();
      const valAt = m.index + pair0.indexOf(raw, prop.length + 1) + (raw.length - raw.trimStart().length);
      if (/var\(/.test(val)) continue;
      // a unitless number is a style-object value (padding: 13); it is replaced as the whole pair
      const bareJs = !q && !/-/.test(prop) && /^-?\d*\.?\d+$/.test(val);
      const kind = SPACE_PROPS.test(prop) ? ['spacing', SPACING] : RADIUS_PROPS.test(prop) ? ['radius', RADII] : FONT_PROPS.test(prop) ? ['font size', FONT] : null;
      if (kind) {
        const nums = [...val.matchAll(/(-?\d*\.?\d+)(px|rem|em|pt|%)?(?![\w.])/g)].filter((n) => Number(n[1]) !== 0 && n[2] !== '%');
        for (const n of nums) {
          if (!n[2] && !bareJs) continue;
          const v = px(n[1] + (n[2] || 'px')); const neg = v < 0; const near = nearest(kind[1], v);
          const pick = near.exact ? near.tokens[0] : closest(Math.abs(v), kind[1])?.css;
          if (!pick) { at(n[0], `raw ${kind[0]} ${n[0]}${where}: no BELLA token near it`, 'ask before adding a token', undefined, valAt + n.index); continue; }
          const use = near.exact ? `${asVar(pick, neg)}${near.tokens.length > 1 ? ` (same value, pick by meaning: ${near.tokens.slice(1).join(', ')})` : ''}` : `${asVar(pick, neg)} (nearest; the steps either side are ${near.tokens.join(' and ')})`;
          const problem = near.exact ? `raw ${kind[0]} ${n[0]}${where}: on the scale but not a token`
            : `${kind[0] === 'spacing' ? 'off-grid spacing' : `off-scale ${kind[0]}`} ${n[0]}${where}: BELLA has no ${+Math.abs(v).toFixed(2)}px step`;
          // a bare JS number is replaced with the whole pair so other numbers on the line are left alone
          if (bareJs) at(pair, problem, use, `${prop}: '${asVar(pick, neg)}'`, m.index);
          else at(n[0], problem, use, asVar(pick, neg), valAt + n.index);
        }
      }
      if (COLOUR_PROPS.test(prop)) for (const w of val.split(/[\s,()]+/)) if (NAMED.has(w.toLowerCase())) colour(w, `named colour "${w}"`, null, ln.indexOf(w, valAt));
      if (inline && !kind && !COLOUR_PROPS.test(prop) && /^(width|height|minWidth|minHeight|maxWidth|maxHeight|top|left|right|bottom|lineHeight|fontWeight|letterSpacing|border|opacity|zIndex)$/.test(prop) && /[1-9]/.test(val))
        at(pair, 'inline style with a raw value: put it in the CSS on a token, or use the part that sets it', 'a BELLA token (get_token) or a BELLA part (find)', undefined, m.index);
    }
    for (const m of ln.matchAll(/(?<![&\w])#([0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b/g)) colour(m[0], 'hex colour', hex6(m[0]), m.index);
    for (const m of ln.matchAll(/\b(rgba?|hsla?)\([^)]*\)/g)) if (!/var\(/.test(m[0])) colour(m[0], `${m[1]}() colour`, rgbHex(m[0]), m.index);
    for (const m of ln.matchAll(/var\((--[a-z0-9-]+)(?!\$)/gi)) if (!known.has(m[1]) && !local.has(m[1]) && !m[1].endsWith('-')) at(m[1], 'not a BELLA token (not in the brain)', `get_token "${m[1]}" for the real name`, undefined, m.index + 4);
    for (const m of ln.matchAll(/var\((--typography-font-family-(?!geist-mono)[a-z-]+)\)/g)) at(m[1], 'a font named directly: it will not follow the theme', 'var(--typography-body-default-font-family) for text, var(--typography-title-default-font-family) for titles, var(--typography-number-font-family) for numbers', undefined, m.index + 4);
    for (const m of ln.matchAll(/@bella\/components\/([A-Za-z0-9]+)\//g)) if (!partByName(m[1])) at(m[1], 'not a BELLA part (not in the brain)', 'find, to name the part that does this job');
    if (!inPart) for (const [re, part, problem] of RAW) {
      const m = ln.match(re);
      if (m && (!part || partByName(part))) { at(m[0].trim(), problem, part || 'none yet: say which part is missing', undefined, m.index); break; }
    }
  });
  return out;
}

const tools = {
  get_part: {
    description: 'Facts about one BELLA part: what it is, props, states, use and do-not-use, which part to use instead for other jobs, anatomy, slots, keys, role, the token names it uses, linked WCAG criteria, Storybook page. A fact the sources do not hold says "not recorded" (never read that as "none needed"). Answers only from the brain.',
    input: { name: { type: 'string', description: 'Part name, e.g. Button' } }, required: ['name'],
    run({ name }) {
      const p = partByName(name);
      if (!p) return NOT(name, near(brain.parts.parts, (x) => x.name, name));
      return { found: true, ...p, props: p.props.map((x) => `${x.name}: ${x.values ? x.values.join(' | ') : x.type}${x.default !== undefined ? ` (default ${x.default})` : ''}`) };
    },
  },
  get_token: {
    description: 'One token: its tier (primitive, semantic, component, breakpoint), value in every theme, what it aliases, and its description. Pass a name, a CSS variable, or nothing for the tier summary.',
    input: { name: { type: 'string', description: 'e.g. color.border.focus or --color-border-focus' } },
    run({ name }) {
      if (!name) return { found: true, tiers: brain.tokens.tiers, counts: Object.fromEntries(Object.entries(brain.tokens.counts).map(([k, v]) => [k, v.count])), themes: brain.tokens.themes };
      const t = tokenByName(name);
      if (!t) return NOT(name, near(brain.tokens.tokens, (x) => x.name, name));
      return { found: true, ...t };
    },
  },
  find: {
    description: 'Search parts and tokens by words, e.g. "something for filtering". Returns the best names with why each matched.',
    input: { query: { type: 'string' } }, required: ['query'],
    run({ query }) {
      const ws = words(query);
      const score = (txt, w) => (txt.toLowerCase().includes(w) ? 1 : 0);
      const parts = brain.parts.parts.map((p) => {
        const fields = { name: p.name, summary: p.summary, use: [].concat(p.use).join(' '), keyWords: p.keyWords.join(' '), category: p.category || '' };
        let s = 0; const why = [];
        for (const w of ws) for (const [f, t] of Object.entries(fields)) { const k = score(t, w) * (f === 'name' ? 3 : f === 'keyWords' ? 2 : 1); if (k) { s += k; why.push(`${f}: ${w}`); } }
        return { name: p.name, summary: p.summary, s, why: [...new Set(why)].slice(0, 3) };
      }).filter((p) => p.s).sort((a, b) => b.s - a.s).slice(0, 8);
      const tokens = brain.tokens.tokens.map((t) => ({ name: t.name, tier: t.tier, s: ws.filter((w) => `${t.name} ${t.description}`.toLowerCase().includes(w)).length })).filter((t) => t.s).sort((a, b) => b.s - a.s).slice(0, 5);
      const tiers = ws.some((w) => ['tier', 'primitive', 'semantic', 'component', 'breakpoint'].includes(w)) ? tools.get_token.run({}) : undefined;
      return { tiers, parts: parts.map(({ s, ...r }) => r), tokens: tokens.map(({ s, ...r }) => r), note: parts.length || tokens.length || tiers ? undefined : 'Nothing matched. It is not in the brain. (Token tiers and counts: call get_token with no name.)' };
    },
  },
  check_file: {
    description: 'Is this file on system? Flags, per line: raw or off-grid spacing (padding, margin, gap), raw radii, raw font sizes in any unit, hex, rgb(), hsl() and named colours, inline style objects with raw values, CSS variables that are not BELLA tokens, imports of parts that do not exist, and a raw <button>, <h1> to <h6>, <a>, <input>, <select>, <textarea>, <details>, <dialog>, <table> or <progress> where a BELLA part exists. Each finding gives the line, what is wrong and the token or part to use. Pass a path or the text. Run it before calling anything done.',
    input: { path: { type: 'string' }, text: { type: 'string' } },
    run({ path, text }) {
      const src = text ?? readFileSync(resolve(path), 'utf8');
      const findings = checkSource(src, { path });
      return { onSystem: findings.length === 0, checked: src.split('\n').length + ' lines', findings };
    },
  },
  suggest_fix: {
    description: 'For each check_file finding, the exact BELLA token or part to use and the line rewritten with it. Pass the same path or text as check_file; pass line to get only that line.',
    input: { path: { type: 'string' }, text: { type: 'string' }, line: { type: 'number' } },
    run({ path, text, line }) {
      const src = text ?? readFileSync(resolve(path), 'utf8');
      const lines = src.split('\n');
      const fs = checkSource(src, { path }).filter((f) => line === undefined || f.line === line);
      const byLine = new Map();
      for (const f of fs) { const l = byLine.get(f.line) || []; l.push(f); byLine.set(f.line, l); }
      const fixes = [...byLine].map(([ln, list]) => {
        let after = lines[ln - 1];
        for (const f of [...list].filter((x) => x.replace && x.col).sort((a, b) => b.col - a.col))
          if (after.slice(f.col - 1, f.col - 1 + f.found.length) === f.found) after = after.slice(0, f.col - 1) + f.replace + after.slice(f.col - 1 + f.found.length);
        return { line: ln, before: lines[ln - 1].trim(), after: after.trim(), use: list.map((f) => f.use), manual: list.filter((f) => !f.replace).map((f) => f.problem) };
      });
      return { fixes, note: fixes.length ? undefined : 'Nothing to fix: check_file found nothing on these lines.' };
    },
  },
  check_accessibility: {
    description: 'What a part must meet: the WCAG 2.2 criteria linked to its accessibility spec (level, link, and which spec field is the evidence), plus its keys, role and name source.',
    input: { name: { type: 'string' } }, required: ['name'],
    run({ name }) {
      const p = partByName(name);
      if (!p) return NOT(name, near(brain.parts.parts, (x) => x.name, name));
      if (!p.accessibility.length) return { found: true, part: p.name, keyboard: p.keyboard, role: p.role, criteria: 'not recorded', message: p.status === 'figma-only' ? 'Not recorded: this part is Figma-only, so it has no code to read yet.' : 'Not recorded: the spec links no WCAG criteria. This does not mean none apply.' };
      // the code's facts go with the criteria (roleFacts says which element and line each comes from)

      const by = new Map(brain.a11y.criteria.map((c) => [c.id, c]));
      return {
        found: true, part: p.name, keyboard: p.keyboard, role: p.role, roleFacts: p.roleFacts, nameSource: p.nameSource,
        criteria: p.accessibility.map((l) => { const c = by.get(l.criterion); return { id: c.id, name: c.name, level: c.level, evidence: l.because, url: c.url }; }),
      };
    },
  },
  check_health: {
    description: 'Health of BELLA\'s Storybook from the last results file: how many docs pages were checked, how many are Ready, Need work or are Broken, and per check how many failed. Says "Not measured" when no results file exists.',
    input: {},
    run() {
      try {
        const h = JSON.parse(readFileSync(resolve(ROOT, 'brain/health/storybook.json'), 'utf8'));
        return { found: true, date: h.date, notOn: h.notOn, summary: h.summary, checks: h.checks, worst: h.pages.filter((p) => p.state === 'Broken').map((p) => ({ page: p.title, reasons: p.reasons })) };
      } catch { return { found: false, message: 'Not measured: no Storybook results file yet. Run "npm run brain:health".' }; }
    },
  },
};

const text = (o) => ({ content: [{ type: 'text', text: JSON.stringify(o, null, 1) }] });
function handle(msg) {
  const { id, method, params } = msg;
  if (method === 'initialize') return { id, result: { protocolVersion: params?.protocolVersion || '2024-11-05', capabilities: { tools: {} }, serverInfo: { name: 'bella-brain', version: '0.1.0' } } };
  if (method === 'tools/list') return { id, result: { tools: Object.entries(tools).map(([name, t]) => ({ name, description: t.description, inputSchema: { type: 'object', properties: t.input, required: t.required || [] } })) } };
  if (method === 'tools/call') {
    const t = tools[params?.name];
    if (!t) return { id, error: { code: -32602, message: `unknown tool ${params?.name}` } };
    try { return { id, result: text(t.run(params.arguments || {})) }; } catch (e) { return { id, result: { ...text({ error: e.message }), isError: true } }; }
  }
  if (id === undefined) return null; // notification
  return { id, error: { code: -32601, message: `no method ${method}` } };
}

if (process.argv[2] === '--call') {
  console.log(JSON.stringify(tools[process.argv[3]].run(JSON.parse(process.argv[4] || '{}')), null, 1));
} else if (process.argv[1] === fileURLToPath(import.meta.url)) {
  createInterface({ input: process.stdin }).on('line', (l) => {
    if (!l.trim()) return;
    let m; try { m = JSON.parse(l); } catch { return; }
    const r = handle(m);
    if (r) process.stdout.write(JSON.stringify({ jsonrpc: '2.0', ...r }) + '\n');
  });
}
export { tools, checkSource as _checkSource };
