#!/usr/bin/env node
// Contrast pairs, computed from the built tokens/bella.css in all four themes
// (BELLA light, BELLA dark, Chip light, Chip dark). Part of `npm run gate`.
// The bar (Elleta, 17 Nov 2026): all text 7:1, status words, labels, code and
// disabled text included; non-text marks 3:1. No pair has a lower bar.
// `--verbose` prints every ratio.

// The pairs and ratio maths live in contrast-pairs-core.mjs (shared with the
// Storybook Welcome page); this file adds the inset rule, which reads the source.

import { readFileSync, readdirSync } from 'node:fs';
import { contrastPairs } from './contrast-pairs-core.mjs';

const { checked, failures, lines, themes } = contrastPairs(readFileSync('tokens/bella.css', 'utf8'));

/* The inset rule (Elleta, 2026-10-04): the subtle fill is decorative and the
 * edge carries the boundary. A field you type or choose in on the subtle fill
 * carries border-strong in the same rule; every other consumer is listed. */
const INSET_FIELDS = /^src\/components\/(Input|Select|Combobox|Textarea)\//;
const INSET_EXEMPT = {
  'src/components/Card/Card.module.css :: .innerSoft': 'a calm ground behind a group (Card variant=soft, 21 Dec 2026), not a control: its title names it',
  'src/components/ColumnChart/ColumnChart.module.css :: .column': 'a chart track, not a field: the value is in the pill, the label and the table read by assistive tech (19 Dec 2026)',
  'src/components/SystemHealth/SystemHealth.module.css :: .thinOn': 'a gauge tick drawing: the score and status are in words beside it (19 Dec 2026)',
  'src/components/SystemHealth/SystemHealth.module.css :: .thinOff': 'an unlit gauge tick, by design not a mark: the score is in words (19 Dec 2026)',
  'src/components/SegmentedControl/SegmentedControl.module.css :: .control': 'the track behind the segments, not a field: each segment is the 44 target, the selected one lifts (her rule, 19 Nov: "no border or dividers, selected lifted by a shadow")',
  'src/patterns/BeforeAfterFrame/BeforeAfterFrame.module.css :: .stage': 'decorative container around a screen, not a control',
  'src/components/StatusPill/StatusPill.module.css :: .neutral': 'identified by its text, not the fill',
  'src/components/ScoreTile/ScoreTile.module.css :: .neutral': 'a score tile identified by its label, number and word, not the fill (as StatusPill .neutral); not a field',
  'src/components/Avatar/Avatar.module.css :: .avatar': 'identified by its initials or image, not the fill',
  'src/components/Input/Input.module.css :: .field:disabled': 'disabled state fill: the disabled styling carries it',
  'src/components/Button/Button.module.css :: .button:disabled': 'disabled state fill: the disabled styling carries it',
  'src/components/Slider/Slider.module.css :: .slider[data-disabled] .value': 'disabled state fill of the value field (25 Nov 2026): the disabled styling carries it, and its border-strong edge stays',
  'src/components/ActionChip/ActionChip.module.css :: .quiet:hover, .quiet:focus-visible': 'hover and focus state fill: the focus ring and icon carry it',
  'src/components/AvatarStack/AvatarStack.module.css :: .overflow': 'identified by its +N count text, not the fill',
  'src/components/TypingDots/TypingDots.module.css :: .root': 'a typing indicator, identified by its dots, not a control',
  'src/components/ChatBubble/ChatBubble.module.css :: .received': 'a message bubble, identified by its text and tail, not a control (as TypingDots beside it)',
  'src/components/Stat/Stat.module.css :: .iconWell': 'an icon well, identified by its icon, not the fill',
  'src/components/RadiusTile/RadiusTile.module.css :: .shape': 'a corner specimen, not a control: its border-strong edge (inset shadow) shows the corner',
  'src/components/EasingCurve/EasingCurve.module.css :: .well': 'the backdrop of a curve specimen, identified by its ink curve, not a control',
  'src/components/EasingCurve/EasingCurve.module.css :: .track': 'a to-scale duration track, read by its ink fill and the ms value beside it, not a control',
  'src/components/PageHeader/PageHeader.module.css :: .iconWell': 'an icon well, identified by its icon, not the fill',
  'src/components/Button/Button.module.css :: .secondary:hover:not(:disabled), .secondary:focus-visible': 'hover and focus state fill: transient, the label and focus ring carry it',
  'src/components/Button/Button.module.css :: .secondary:active:not(:disabled)': 'pressed state fill: transient, the label carries it',
  'src/components/Button/Button.module.css :: .tertiary:hover:not(:disabled), .tertiary:active:not(:disabled), .tertiary[aria-pressed=\'true\']:not(:disabled), .tertiary:focus-visible': 'tertiary hover, pressed, toggled-on and focus fill (Figma Button 26:320): transient or a state the icon and aria-pressed carry, with the focus ring',
  'src/components/BarChart/BarChart.module.css :: .callout': 'a hover callout tint (her approved mock: grey tint), identified by its small-caps label and value text, not by the fill; it appears only while a bar is picked',
  'src/components/NavItem/NavItem.module.css :: .item:hover': 'hover state fill (light blue in Chip): transient, the item label and icon carry it',
  'src/components/TreeItem/TreeItem.module.css :: .row:hover': 'hover state fill (light blue in Chip): transient, the row label carries it',
  'src/components/Disclosure/Disclosure.module.css :: .summary:hover': 'hover state fill, the side menu\'s own (TreeItem .row:hover, 2 Dec 2026): transient, the title and chevron carry it',
  'src/components/ClientSwitcher/ClientSwitcher.module.css :: .switcher:hover': 'hover state fill (light blue in Chip): transient, the name and logo carry it',
  'src/components/ListRow/ListRow.module.css :: .interactive:active': 'pressed state fill: transient, the row text carries it',
};
{
  // part tokens that point at the subtle fill or the strong edge count as those tokens
  const all = JSON.parse(readFileSync('tokens/bella.json', 'utf8')).themes;
  const pointsAt = (target) => [`--${target.replaceAll('.', '-')}`, ...new Set(Object.values(all).flatMap((t) =>
    Object.values(t).filter((e) => e.tier === 'component' && e.alias === `{${target}}`).map((e) => e.css)))];
  const alt = (names) => names.map((n) => n.replace(/[-]/g, '\\-')).join('|');
  const insetVars = alt(pointsAt('color.background.subtle'));
  const strongVars = alt(pointsAt('color.border.strong'));
  const insetBg = new RegExp(`background(-color)?\\s*:[^;]*var\\((${insetVars})\\)`);
  const insetInline = new RegExp(`background(Color)?\\s*:\\s*['"\`][^'"\`]*var\\((${insetVars})\\)`);
  const strongEdge = new RegExp(`(border|box-shadow|outline)[a-z-]*\\s*:[^;]*var\\((${strongVars})\\)`);
  const cssRules = (src) => {
    src = src.replace(/\/\*[\s\S]*?\*\//g, '');
    const out = [];
    const stack = [];
    let buf = '';
    for (const ch of src) {
      if (ch === '{') { stack.push(buf.trim()); buf = ''; }
      else if (ch === '}') { const sel = stack.pop(); if (buf.trim()) out.push([sel.replace(/\s+/g, ' '), buf]); buf = ''; }
      else buf += ch;
    }
    return out;
  };
  const seen = new Set();
  for (const root of ['src/components', 'src/patterns']) {
    for (const rel of readdirSync(root, { recursive: true })) {
      const file = `${root}/${rel}`;
      if (file.endsWith('.css')) {
        for (const [sel, body] of cssRules(readFileSync(file, 'utf8'))) {
          if (!insetBg.test(body)) continue;
          const key = `${file} :: ${sel}`;
          seen.add(key);
          if (INSET_EXEMPT[key]) { lines.push(`inset  exempt  ${key} (${INSET_EXEMPT[key]})`); continue; }
          if (INSET_FIELDS.test(file)) {
            if (strongEdge.test(body)) lines.push(`inset  field   ${key} carries border-strong`);
            else failures.push(`inset: ${key} is a field on the subtle fill without border-strong in the same rule (the edge carries the boundary)`);
            continue;
          }
          failures.push(`inset: ${key} paints the subtle fill and is unclassified: add border-strong as a field, or list it in INSET_EXEMPT with a reason`);
        }
      } else if (file.endsWith('.tsx') && !file.endsWith('.stories.tsx') && insetInline.test(readFileSync(file, 'utf8'))) {
        failures.push(`inset: ${file} paints the subtle fill in an inline style; move it to CSS and classify it`);
      }
    }
  }
  for (const key of Object.keys(INSET_EXEMPT)) {
    if (!seen.has(key)) failures.push(`inset: INSET_EXEMPT lists ${key}, which no longer paints the subtle fill; remove the entry`);
  }
}

if (process.argv.includes('--verbose')) console.log(lines.join('\n'));
if (failures.length) {
  console.error(`contrast pairs: ${failures.length} failing\n  - ${failures.join('\n  - ')}`);
  process.exit(1);
}
console.log(`contrast pairs: ${checked} checked across ${themes.length} themes (text 7:1, marks 3:1), OK; inset rule: ${Object.keys(INSET_EXEMPT).length} exempt, every consumer classified`);
