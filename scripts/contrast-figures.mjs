#!/usr/bin/env node
// BELLA writes its own contrast figures (17 Dec 2026). A contract in
// tokens/contracts.json names its colour pairs: `contrast: [{ part, pair, themes? }]`,
// where `pair` is a label from scripts/contrast-pairs-core.mjs. This step, part of
// `npm run build`, writes the measured ratio for each theme and the bar beside each
// name, then copies the note and the figures into the part's spec
// (specs/components/<Name>.spec.yaml: a11y.contract and contrast.pairs).
// bella.dsds.yaml takes them from the contract.
//
// It stops the build when a contract types a ratio anywhere else, names a pair that
// does not exist, or names a theme that does not exist. Why: typed figures in 20
// parts went out of date when the colours changed, and agents read them as fact.
// `--check` only reads and reports.

import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import yaml from 'js-yaml';
import { contrastPairs, measuredPair, specPair } from './contrast-pairs-core.mjs';

const CONTRACTS = 'tokens/contracts.json';
const check = process.argv.includes('--check');
const { pairs, themes } = contrastPairs(readFileSync('tokens/bella.css', 'utf8'));
const raw = readFileSync(CONTRACTS, 'utf8');
const file = JSON.parse(raw);
const problems = [];

// the bars themselves, which a note may name; every other "n:1" is a figure
const BARS = new Set(['7:1', '4.5:1', '3:1']);
/* An "n:1" that is not a contrast ratio. Each says what it is. */
const NOT_CONTRAST = { 'columns.description': { '2:1': 'a layout split, two columns' } };
function typed(value, at) {
  if (typeof value === 'string') {
    for (const [figure] of value.matchAll(/\d+(?:\.\d+)?:1(?!\d)/g)) {
      if (BARS.has(figure) || NOT_CONTRAST[at]?.[figure]) continue;
      problems.push(`${at} types ${figure}: name the colour pair in "contrast" and the build writes the figure`);
    }
  } else if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) typed(v, `${at}.${k}`);
  }
}

const pascal = (s) => s.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join('');
const specs = [];
let figures = 0;
for (const [key, entry] of Object.entries(file.component)) {
  const bella = entry.$extensions?.bella;
  if (!bella) continue;
  const { contrast, ...rest } = bella;
  typed(rest, key);
  if (contrast) {
    bella.contrast = contrast.map(({ part, pair, themes: only }) => {
      typed(part, `${key}.contrast`);
      if (!pairs[pair]) {
        problems.push(`${key}.contrast, "${part}": no pair is named "${pair}" in scripts/contrast-pairs-core.mjs`);
        return { part, pair };
      }
      const unknown = (only ?? []).filter((t) => !themes.includes(t));
      if (unknown.length) problems.push(`${key}.contrast, "${part}": no theme is named ${unknown.join(', ')}`);
      figures += 1;
      return measuredPair({ part, pair, themes: only }, pairs);
    });
  }
  const spec = `specs/components/${pascal(key)}.spec.yaml`;
  if (existsSync(spec)) specs.push([spec, bella]);
}

if (problems.length) {
  console.error(`contrast figures: ${problems.length} to mend\n  - ${problems.join('\n  - ')}`);
  process.exit(1);
}

const stale = [];
const put = (path, before, after) => {
  if (before === after) return;
  stale.push(path);
  if (!check) writeFileSync(path, after);
};
put(CONTRACTS, raw, `${JSON.stringify(file, null, 2)}\n`);

// only the two blocks this step owns are replaced; the rest of a spec stays as spec-build.mjs wrote it
const dump = (o, indent = 0) => yaml.dump(o, { lineWidth: 140 - indent, noRefs: true }).replace(/^(?=.)/gm, ' '.repeat(indent));
for (const [path, bella] of specs) {
  const text = readFileSync(path, 'utf8');
  const spec = yaml.load(text);
  let next = text;
  if (spec.a11y && typeof bella.a11y === 'string' && spec.a11y.contract !== bella.a11y) {
    next = next.replace(/(^a11y:\n(?: .*\n|\n)*?)  contract:.*\n(?: {4,}.*\n|\n(?= {4}))*/m, (_, head) => head + dump({ contract: bella.a11y }, 2));
  }
  if (bella.contrast && spec.contrast) {
    const rows = bella.contrast.map((c) => specPair(c, pairs));
    if (JSON.stringify(spec.contrast.pairs) !== JSON.stringify(rows)) {
      next = next.replace(/^contrast:\n(?: .*\n|\n(?= ))*/m, () => dump({ contrast: { pairs: rows, derived: spec.contrast.derived ?? [] } }));
    }
  }
  put(path, text, next);
}
if (check && stale.length) {
  console.error(`contrast figures: out of date in ${stale.join(', ')}: run npm run build`);
  process.exit(1);
}
console.log(`contrast figures: ${figures} written from ${Object.keys(pairs).length} named pairs in ${themes.length} themes, none typed${stale.length ? `; ${check ? '' : `updated ${stale.length} files`}` : ''}`);
