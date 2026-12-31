// Contrast pairs: the pairs, the bars and the ratio maths, as one pure function
// of the built tokens/bella.css text. scripts/contrast-pairs.mjs (the gate) and
// the Welcome page in Storybook both call it, so the number the page shows is the
// number the gate checks. No file access here: callers pass the CSS in.

export function contrastPairs(css) {
  function block(selectorRe) {
    const m = css.match(selectorRe);
    if (!m) throw new Error(`contrast-pairs: block ${selectorRe} not found in bella.css`);
    const start = m.index + m[0].length;
    let depth = 1;
    let i = start;
    while (depth && i < css.length) {
      if (css[i] === '{') depth++;
      else if (css[i] === '}') depth--;
      i++;
    }
    const vars = {};
    for (const d of css.slice(start, i - 1).matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) vars[d[1]] = d[2].trim();
    return vars;
  }

  const base = block(/:root,\s*\[data-theme="bella-light"\]\s*\{/);
  const THEMES = {
    'bella-light': base,
    'bella-dark': { ...base, ...block(/\[data-theme="bella-dark"\]\s*\{/) },
    'chip-light': { ...base, ...block(/\[data-theme="chip-light"\]\s*\{/) },
    'chip-dark': { ...base, ...block(/\[data-theme="chip-dark"\]\s*\{/) },
  };

  function resolve(vars, name, seen = new Set()) {
    if (seen.has(name)) throw new Error(`cycle at ${name}`);
    seen.add(name);
    const v = vars[name];
    if (v === undefined) throw new Error(`contrast-pairs: ${name} is not defined`);
    const ref = v.match(/^var\((--[\w-]+)\)$/);
    return ref ? resolve(vars, ref[1], seen) : v;
  }

  function lum(hex) {
    const h = hex.replace('#', '').slice(0, 6);
    const c = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
    const l = c.map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
    return 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2];
  }
  const ratio = (a, b) => {
    const [x, y] = [lum(a), lum(b)];
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
  };

  /* A translucent fill is composited over what it sits on: '<fill> over <surface>'.
   * Fills that are a tint in some themes (Chip dark: subtle and lane are white at 10%,
   * decided 18 Nov) sit where the parts put them: subtle on a
   * card (the lighter, so the harder case for light text), lane on the page. */
  const SITS_ON = { '--color-background-brand-subtle-hover': '--color-background-surface', '--color-background-brand-subtle': '--color-background-surface', '--color-background-subtle': '--color-background-surface', '--color-background-lane': '--color-background-default' };
  function colour(vars, spec) {
    let [top, under] = spec.split(' over ');
    // '<token> 10% over <surface>' is the CSS color-mix(in srgb, token 10%, transparent) laid on the surface
    const mix = top.match(/^(--[\w-]+) (\d+)%$/);
    if (mix) {
      const ink = colour(vars, mix[1]).replace('#', '');
      const on = colour(vars, under).replace('#', '');
      const share = Number(mix[2]) / 100;
      return '#' + [0, 2, 4].map((i) => Math.round(parseInt(ink.slice(i, i + 2), 16) * share + parseInt(on.slice(i, i + 2), 16) * (1 - share)).toString(16).padStart(2, '0')).join('');
    }
    if (!under && SITS_ON[top] && resolve(vars, top).replace('#', '').length === 8) under = SITS_ON[top];
    const t = resolve(vars, top).replace('#', '');
    if (!under) {
      if (t.length === 8 && t.slice(6) !== 'ff') throw new Error(`contrast-pairs: ${top} is translucent; say what it sits over`);
      return '#' + t.slice(0, 6);
    }
    const b = colour(vars, under).replace('#', '');
    const a = t.length === 8 ? parseInt(t.slice(6, 8), 16) / 255 : 1;
    return '#' + [0, 2, 4].map((i) => Math.round(parseInt(t.slice(i, i + 2), 16) * a + parseInt(b.slice(i, i + 2), 16) * (1 - a)).toString(16).padStart(2, '0')).join('');
  }

  const TEXT = 7;
  const MARK = 3;
  const c = (n) => `--color-${n}`;
  const PAGES = ['background-default', 'background-surface', 'background-subtle'];

  /* [label, foreground, background, bar] */
  const PAIRS = [
    // reading and UI text on every surface it may sit on
    ...['content-default', 'content-body', 'content-subtle', 'content-accent', 'content-link', 'content-brand', 'content-highlight'].flatMap((fg) =>
      PAGES.map((bg) => [`${fg} on ${bg}`, c(fg), c(bg), TEXT])),
    ['content-default on background-default-hover', c('content-default'), c('background-default-hover'), TEXT],
    ['content-body on background-default-hover', c('content-body'), c('background-default-hover'), TEXT],
    ['content-default on the highlight over background-default', c('content-default'), `${c('background-highlight')} over ${c('background-default')}`, TEXT],
    ['content-default on the highlight over background-surface (Menu item and its note, hover)', c('content-default'), `${c('background-highlight')} over ${c('background-surface')}`, TEXT],
    ['content-highlight on the highlight over background-surface', c('content-highlight'), `${c('background-highlight')} over ${c('background-surface')}`, TEXT],
    ['content-disabled on background-disabled', c('content-disabled'), c('background-disabled'), TEXT],
    ['content-disabled on background-surface', c('content-disabled'), c('background-surface'), TEXT],
    ['content-lane-subtle on background-lane', c('content-lane-subtle'), c('background-lane'), TEXT],
    // EmptyState (19 Nov 2026): its line on the card and the title on each wash's
    // strongest stop. The line (content/lane-subtle, as Figma) on a wash is 5.3 to
    // 5.5:1 in BELLA dark: reported to the library, not patched in code.
    ['content-lane-subtle on background-surface', c('content-lane-subtle'), c('background-surface'), TEXT],
    ['content-default on the pink wash over background-surface', c('content-default'), `${c('background-wash-pink-strong')} over ${c('background-surface')}`, TEXT],
    ['content-default on the blue wash over background-surface', c('content-default'), `${c('background-wash-blue-strong')} over ${c('background-surface')}`, TEXT],
    ['content-default on the ochre wash over background-surface', c('content-default'), `${c('background-wash-ochre-strong')} over ${c('background-surface')}`, TEXT],
    ['content-default on the navy wash over background-surface', c('content-default'), `${c('background-wash-navy-strong')} over ${c('background-surface')}`, TEXT],
    // History kinds (21 Nov): ink glyphs on the grey and yellow washes; decisions knockout on ink
    ['content-default on the red wash over background-surface (History kind fix)', c('content-default'), `${c('background-wash-red-strong')} over ${c('background-surface')}`, MARK],
    ['content-default on the grey wash over background-surface', c('content-default'), `${c('background-wash-grey-strong')} over ${c('background-surface')}`, MARK],
    ['content-default on the yellow wash over background-surface', c('content-default'), `${c('background-wash-yellow-strong')} over ${c('background-surface')}`, MARK],
    ['content-knockout on content-default', c('content-knockout'), c('content-default'), MARK],
    ['content-default on background-lane', c('content-default'), c('background-lane'), TEXT],
    // BoardLane needs-you (19 Nov 2026): name and order on the warm wash, its edge off the page
    ['content-default on the needs-you wash over background-default', c('content-default'), `${c('background-utility-warning')} over ${c('background-default')}`, TEXT],
    ['content-lane-subtle on the needs-you wash over background-default', c('content-lane-subtle'), `${c('background-utility-warning')} over ${c('background-default')}`, TEXT],
    ['border-utility-warning on background-default', c('border-utility-warning'), c('background-default'), MARK],
    // BoardLane ideas (23 Nov 2026): name, order and empty text on the ochre wash over the page; the count plate ink on the strong wash
    ['content-default on the ideas wash over background-default', c('content-default'), `${c('background-wash-ochre')} over ${c('background-default')}`, TEXT],
    ['content-lane-subtle on the ideas wash over background-default', c('content-lane-subtle'), `${c('background-wash-ochre')} over ${c('background-default')}`, TEXT],
    ['content-default on the ideas count plate (strong wash over background-surface)', c('content-default'), `${c('background-wash-ochre-strong')} over ${c('background-surface')}`, TEXT],
    // BoardLane next (23 Nov 2026): name, order and empty text on the navy wash over the page; the count plate ink on the strong wash
    ['content-default on the next wash over background-default', c('content-default'), `${c('background-wash-navy')} over ${c('background-default')}`, TEXT],
    ['content-lane-subtle on the next wash over background-default', c('content-lane-subtle'), `${c('background-wash-navy')} over ${c('background-default')}`, TEXT],
    ['content-default on the next count plate (strong wash over background-surface)', c('content-default'), `${c('background-wash-navy-strong')} over ${c('background-surface')}`, TEXT],
    // BoardLane not-doing (23 Nov 2026): name, order and empty text on the pink wash over the page; the count plate ink on the strong wash
    ['content-default on the not-doing wash over background-default', c('content-default'), `${c('background-wash-pink')} over ${c('background-default')}`, TEXT],
    ['content-lane-subtle on the not-doing wash over background-default', c('content-lane-subtle'), `${c('background-wash-pink')} over ${c('background-default')}`, TEXT],
    ['content-default on the not-doing count plate (strong wash over background-surface)', c('content-default'), `${c('background-wash-pink-strong')} over ${c('background-surface')}`, TEXT],
    // Tertiary Button in Chip (22 Nov 2026, picked E): the blue label at rest on the page is in the list above; here, on the pale blue wash it takes on hover and focus
    ['content-brand on the blue wash over background-default', c('content-brand'), `${c('background-wash-blue')} over ${c('background-default')}`, TEXT],
    // BoardLane drop space (19 Nov 2026): label and dashed edge on the lane
    ['content-brand on background-lane', c('content-brand'), c('background-lane'), TEXT],
    // text on filled parts
    ['content-knockout on background-knockout', c('content-knockout'), c('background-knockout'), TEXT],
    ['content-brand-knockout on background-brand', c('content-brand-knockout'), c('background-brand'), TEXT],
    ['content-brand-knockout on background-brand-hover', c('content-brand-knockout'), c('background-brand-hover'), TEXT],
    ['content-brand on background-brand-subtle', c('content-brand'), c('background-brand-subtle'), TEXT],
    ['content-brand on background-brand-subtle-hover', c('content-brand'), c('background-brand-subtle-hover'), TEXT],
    ['content-on-accent-1 on background-accent-1', c('content-on-accent-1'), c('background-accent-1'), TEXT],
    ['content-on-accent-1 on background-accent-1-hover', c('content-on-accent-1'), c('background-accent-1-hover'), TEXT],
    ['content-default on background-accent-subtle', c('content-default'), c('background-accent-subtle'), TEXT],
    // FilterChip selected (25 Nov 2026, BELLA's selected rule): the bold ink label on the shared selected light blue, on the page and on a card;
    // the brand edge around it. Disabled chips and fields: the grey word on the page, on a card and on the subtle fill.
    ...['background-default', 'background-surface'].flatMap((g) => [
      [`content-default on background-brand-subtle-hover over ${g} (FilterChip selected)`, c('content-default'), `${c('background-brand-subtle-hover')} over ${c(g)}`, TEXT],
      [`border-brand on background-brand-subtle-hover over ${g} (FilterChip selected edge)`, c('border-brand'), `${c('background-brand-subtle-hover')} over ${c(g)}`, MARK],
      [`content-subtle on ${g} (disabled chip word)`, c('content-subtle'), c(g), TEXT],
    ]),
    ['content-subtle on background-subtle over background-surface (disabled field word)', c('content-subtle'), `${c('background-subtle')} over ${c('background-surface')}`, TEXT],
    // status words on their washes, on the page and on cards; ink on the strong fills
    ...['error', 'success', 'info', 'warning', 'neutral'].flatMap((s) => [
      ...['background-surface', 'background-default'].map((g) =>
        [`content-utility-${s} on its wash over ${g}`, c(`content-utility-${s}`), `${c(`background-utility-${s}`)} over ${c(g)}`, TEXT]),
      ...(s === 'neutral' ? [] : [[`content-utility-${s} on background-surface`, c(`content-utility-${s}`), c('background-surface'), TEXT]]),
    ]),
    ...['error', 'success', 'info', 'warning'].map((s) =>
      [`content-utility-on-status on background-utility-${s}-knockout`, c('content-utility-on-status'), c(`background-utility-${s}-knockout`), TEXT]),
    // code
    ...['foreground', 'keyword', 'string', 'number', 'comment', 'function', 'tag', 'attr', 'punct', 'line-number'].map((s) =>
      [`syntax ${s} on the code ground`, c(`content-syntax-${s}`), c('background-syntax-background'), TEXT]),
    ['code on an added line', c('content-syntax-foreground'), c('background-syntax-add'), TEXT],
    ['code on a removed line', c('content-syntax-foreground'), c('background-syntax-del'), TEXT],
    // marks: control edges, focus ring, status edges, icons, filled plates
    ...['border-strong', 'border-focus', 'border-ink', 'border-brand', 'content-icon-subtle'].flatMap((fg) =>
      PAGES.map((bg) => [`${fg} on ${bg}`, c(fg), c(bg), MARK])),
    ['border-focus on background-lane', c('border-focus'), c('background-lane'), MARK],
    ['border-strong on background-lane', c('border-strong'), c('background-lane'), MARK],
    ...['error', 'success', 'info', 'warning', 'neutral'].map((s) =>
      [`border-utility-${s} on background-surface`, c(`border-utility-${s}`), c('background-surface'), MARK]),
    // the primary button's boundary is its border-brand edge (checked above with the marks), not the fill
    ['primary edge on background-lane', c('border-brand'), c('background-lane'), MARK],
    ['secondary button edge on background-surface', '--button-color-border-default', c('background-surface'), MARK],
    ['secondary button edge on background-default', '--button-color-border-default', c('background-default'), MARK],
    // what the contracts name (17 Dec 2026): hover and selected washes, active lines, map lines, edges on their own fills
    ...['content-default', 'content-subtle'].flatMap((fg) => ['background-surface', 'background-default'].map((g) =>
      [`${fg} on background-brand-subtle over ${g}`, c(fg), `${c('background-brand-subtle')} over ${c(g)}`, TEXT])),
    ['content-body on the highlight over background-surface', c('content-body'), `${c('background-highlight')} over ${c('background-surface')}`, TEXT],
    ['content-subtle on the highlight over background-surface (search icon)', c('content-subtle'), `${c('background-highlight')} over ${c('background-surface')}`, MARK],
    ['content-body on the success mark at 10% over background-surface (StatusPill)', c('content-body'), `${c('border-utility-success')} 10% over ${c('background-surface')}`, TEXT],
    ['content-body on the error mark at 10% over background-surface (StatusPill)', c('content-body'), `${c('border-utility-error')} 10% over ${c('background-surface')}`, TEXT],
    ['content-body on the info wash over background-surface (StatusPill)', c('content-body'), `${c('background-utility-info')} over ${c('background-surface')}`, TEXT],
    ['content-on-accent-1 on background-utility-error-knockout (red Pin number)', c('content-on-accent-1'), c('background-utility-error-knockout'), TEXT],
    ['content-utility-error on background-default', c('content-utility-error'), c('background-default'), TEXT],
    ...['foreground', 'keyword', 'string', 'number', 'comment', 'function', 'tag', 'attr', 'punct', 'line-number'].map((s) =>
      [`syntax ${s} on the line being read (blue wash over the code ground)`, c(`content-syntax-${s}`), `${c('background-wash-blue')} over ${c('background-syntax-background')}`, TEXT]),
    ['border-accent-1 on background-surface', c('border-accent-1'), c('background-surface'), MARK],
    ['border-accent-1 on background-default', c('border-accent-1'), c('background-default'), MARK],
    ...['error', 'success', 'info', 'neutral'].map((s) =>
      [`border-utility-${s} on background-default`, c(`border-utility-${s}`), c('background-default'), MARK]),
    ...['error', 'success', 'info', 'warning'].map((s) =>
      [`border-utility-${s} on its own wash over background-surface`, c(`border-utility-${s}`), `${c(`background-utility-${s}`)} over ${c('background-surface')}`, MARK]),
    ['border-brand on background-brand-subtle over background-surface (selected map shape)', c('border-brand'), `${c('background-brand-subtle')} over ${c('background-surface')}`, MARK],
    ['the success fill on the empty track', c('border-utility-success'), `${c('border-subtle')} over ${c('background-surface')}`, MARK],
    ['the target dash on the empty track', c('border-brand'), `${c('border-subtle')} over ${c('background-surface')}`, MARK],
    ['the Claude mark on its orange tile', c('neutral-white'), c('background-logo-claude'), MARK],
  ];

  /* Measured and written down, never judged: hairlines and fills that carry no meaning alone (the words or an edge
   * beside them do). Each says why. A pair that has to pass a bar belongs in PAIRS. */
  const NOT_JUDGED = [
    ['the empty track on background-surface', `${c('border-subtle')} over ${c('background-surface')}`, c('background-surface'), 'by design not a mark (21 Nov 2026): the amount is always in words'],
    ['border-default on background-surface', `${c('border-default')} over ${c('background-surface')}`, c('background-surface'), 'a divider'],
    ['border-default on background-default', `${c('border-default')} over ${c('background-default')}`, c('background-default'), 'a divider'],
    ['the attention yellow on background-surface', c('background-utility-warning-mark'), c('background-surface'), 'it carries a warning edge, which is judged'],
    ['the pink pop ring on background-surface', c('background-accent-1'), c('background-surface'), 'decoration: the number or label says it'],
    ['the yellow pop ring on background-surface', c('background-accent-2'), c('background-surface'), 'decoration: the number or label says it'],
    ['the red Pin disc on background-surface', c('background-utility-error-knockout'), c('background-surface'), 'a known gap in Pin: the number on it carries the meaning'],
    ['the search field fill on background-surface', `${c('background-highlight')} over ${c('background-surface')}`, c('background-surface'), 'a known gap in Search field: it has no edge, the icon and the words name it'],
  ];

  /* Fills that must stay visibly apart (lanes off the page, selection off the card). */
  const APART = 1.08;
  const DISTINCT = [
    ['lane vs the page', c('background-lane'), c('background-default')],
    ['selected wash vs the card', c('background-accent-subtle'), c('background-surface')],
  ];

  /* Pairs that must stay BELOW a bar in BELLA light: proof the rule is still needed. */
  const FORBIDDEN_LIGHT = [
    ['ochre as text on white (forbidden)', '--color-brand-ochre-300', '--color-neutral-white', 4.5],
  ];
  const failures = [];
  const lines = [];
  let checked = 0;
  /* Every pair by its label, with its ratio in each theme: what scripts/contrast-figures.mjs writes into the contracts. */
  const pairs = {};
  for (const [label, fg, bg, bar] of [...PAIRS, ...NOT_JUDGED.map(([l, f, b]) => [l, f, b, null])]) {
    if (pairs[label]) failures.push(`"${label}" names two pairs: a contract picks a pair by its name, so each name is used once`);
    pairs[label] = { foreground: fg, background: bg, bar, ratios: {} };
  }
  for (const [theme, vars] of Object.entries(THEMES)) {
    for (const [label, fg, bg, bar] of PAIRS) {
      const r = ratio(colour(vars, fg), colour(vars, bg));
      checked++;
      pairs[label].ratios[theme] = Number(r.toFixed(2));
      lines.push(`${theme.padEnd(12)} ${r.toFixed(2).padStart(6)}:1  >= ${bar}  ${label}`);
      if (r < bar) failures.push(`${theme}: ${label} is ${r.toFixed(2)}:1, needs ${bar}:1 (${fg} on ${bg})`);
    }
    for (const [label, fg, bg, why] of NOT_JUDGED) {
      const r = ratio(colour(vars, fg), colour(vars, bg));
      pairs[label].ratios[theme] = Number(r.toFixed(2));
      lines.push(`${theme.padEnd(12)} ${r.toFixed(2).padStart(6)}:1  not judged  ${label} (${why})`);
    }
    for (const [label, a, b] of DISTINCT) {
      const r = ratio(colour(vars, a), colour(vars, b));
      checked++;
      lines.push(`${theme.padEnd(12)} ${r.toFixed(2).padStart(6)}:1  >= ${APART}  ${label}`);
      if (r < APART) failures.push(`${theme}: ${label} is ${r.toFixed(2)}:1, the eye cannot find it (needs ${APART}:1)`);
    }
  }
  for (const [label, fg, bg, under] of FORBIDDEN_LIGHT) {
    const r = ratio(colour(base, fg), colour(base, bg));
    checked++;
    lines.push(`bella-light  ${r.toFixed(2).padStart(6)}:1  <  ${under}  ${label}`);
    if (r >= under) failures.push(`bella-light: ${label} now passes (${r.toFixed(2)}:1); the rule forbidding it needs review`);
  }
  return { checked, failures, lines, pairs, themes: Object.keys(THEMES) };
}

/** One contract row with its figures: { part, pair, themes?, bar, ratios }. `bar` is null for a pair that is measured
 *  and never judged. */
export function measuredPair({ part, pair, themes }, pairs) {
  const { bar, ratios } = pairs[pair];
  const shown = themes ? Object.fromEntries(Object.entries(ratios).filter(([t]) => themes.includes(t))) : ratios;
  return { part, pair, ...(themes ? { themes } : {}), bar, ratios: shown };
}

/** The same row in a part's spec: the figure an older reader expects (ratio, the lowest) beside every theme's. */
export function specPair({ part, pair, bar, themes, ratios }, pairs) {
  const ratio = Math.min(...Object.values(ratios));
  const { foreground, background } = pairs[pair];
  return { label: part, pair, foreground, background, ratio, bar, pass: bar === null ? null : ratio >= bar, ...(themes ? { themes } : {}), ratios };
}
