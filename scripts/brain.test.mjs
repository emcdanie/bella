// Unit tests for the BELLA brain: check_file and suggest_fix on fixture files, and role and keyboard
// facts read from the code for five parts. Run: npm run brain:test (also part of npm run gate).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { tools } from './brain-mcp.mjs';
import { ROOT } from './brain.mjs';

const fx = (f) => resolve(ROOT, 'scripts/brain-fixtures', f);
const check = (f) => tools.check_file.run({ path: fx(f) });
const part = (n) => tools.get_part.run({ name: n });

test('check_file flags off-grid padding and names the nearest spacing token', () => {
  const r = check('off-grid-padding.css');
  assert.equal(r.onSystem, false);
  assert.equal(r.findings.length, 1);
  const [f] = r.findings;
  assert.equal(f.line, 3);
  assert.match(f.problem, /off-grid spacing 13px/);
  assert.match(f.use, /var\(--spacing-12\)/);
});

test('check_file flags an rgb() colour and names a token with that value', () => {
  const r = check('rgb-colour.css');
  assert.equal(r.findings.length, 1);
  assert.equal(r.findings[0].line, 3);
  assert.match(r.findings[0].problem, /rgb\(\) colour/);
  assert.match(r.findings[0].use, /^var\(--color-/);
});

test('check_file flags a raw <button> and names Button', () => {
  const r = check('raw-button.tsx');
  assert.equal(r.findings.length, 1);
  assert.equal(r.findings[0].line, 3);
  assert.equal(r.findings[0].use, 'Button');
});

test('check_file flags a raw heading and names Heading', () => {
  const r = check('raw-heading.tsx');
  assert.equal(r.findings.length, 1);
  assert.equal(r.findings[0].line, 3);
  assert.equal(r.findings[0].use, 'Heading');
});

test('check_file flags a font named directly, so it follows the theme', () => {
  const r = check('fixed-font.tsx');
  assert.equal(r.findings.length, 1);
  assert.match(r.findings[0].use, /body-default-font-family/);
});

test('check_file passes a clean file', () => {
  const r = check('clean.tsx');
  assert.deepEqual(r.findings, []);
  assert.equal(r.onSystem, true);
});

test('suggest_fix rewrites the line with the token, each value at its own place', () => {
  const r = tools.suggest_fix.run({ path: fx('off-grid-padding.css') });
  assert.equal(r.fixes[0].after, 'padding: var(--spacing-12);');
  const two = tools.suggest_fix.run({ text: '.a { gap: 8px; border-radius: 8px; }' });
  assert.match(two.fixes[0].after, /gap: var\(--spacing-8\); border-radius: var\(--border-radius-/);
  const js = tools.suggest_fix.run({ text: '<div style={{ padding: 16 }} />' });
  assert.equal(js.fixes[0].after, "<div style={{ padding: 'var(--spacing-16)' }} />");
});

test('roles and keys come from the code: five parts', () => {
  const b = part('Button');
  assert.equal(b.role, 'button');
  assert.equal(b.roleFacts.also[0].role, 'link');
  assert.ok(b.keyboard.some((k) => k.startsWith('Enter activates')) && b.keyboard.some((k) => k.startsWith('Space activates')));
  const s = part('Select');
  assert.equal(s.role, 'combobox');
  assert.equal(s.roleFacts.liveRegions[0].role, 'alert');
  assert.equal(part('Input').role, 'textbox');
  const d = part('Drawer');
  assert.equal(d.role, 'dialog');
  assert.ok(d.keyboard.some((k) => k.startsWith('Esc')));
  const t = part('Tabs');
  assert.equal(t.role, 'tablist');
  assert.ok(['ArrowLeft', 'ArrowRight', 'Home', 'End'].every((k) => t.keyboard.some((x) => x.startsWith(k))));
});

test('get_part gives token names, use-instead rows, anatomy and slots; gaps say "not recorded"', () => {
  const b = part('Button');
  assert.ok(Array.isArray(b.tokensUsed) && b.tokensUsed.every((t) => t.startsWith('--')));
  assert.ok(b.useInstead.some((r) => r.use === 'FilterChip'));
  assert.deepEqual(b.anatomy, ['Button', 'Label', 'Icon']);
  assert.ok(b.slots.includes('children'));
  const empty = tools.get_part.run({ name: 'Toast' });
  for (const f of ['use', 'dont', 'useInstead', 'anatomy', 'slots', 'tokensUsed']) assert.ok(Array.isArray(empty[f]) ? empty[f].length > 0 : empty[f] === 'not recorded', f);
});
