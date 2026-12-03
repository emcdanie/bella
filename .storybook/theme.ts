import { create } from 'storybook/theming/create';
import values from './theme-values.json';
import pkg from '../package.json';

/* Sidebar lockup: the stacked BELLA mark (approved 24 Nov 2026) beside the
 * version, read from package.json so it never goes stale. */
const lockup = (_ink: string, muted: string) =>
  `<span style="display:flex;align-items:center;gap:12px">` +
  `<img src="./brand/bella-icon-stacked.svg" alt="BELLA" width="40" height="40" style="display:block" />` +
  `<span style="display:block;font-family:${values.fontMono};font-size:11px;color:${muted}">design system · v${pkg.version.split('.').slice(0, 2).join('.')}</span></span>`;

/* The branded manager theme. Every colour, font, and radius here comes from
 * .storybook/theme-values.json, which tokens/build.mjs generates from the
 * token sources and the gate diff-checks. Never write a hex in this file. */

export const bellaTheme = create({
  base: 'light',

  brandTitle: lockup(values.ink, values.muted),
  brandUrl: './?path=/docs/welcome--docs',
  brandTarget: '_self',

  colorPrimary: values.ink,
  colorSecondary: values.ink,

  appBg: values.bg,
  appContentBg: values.bg,
  appPreviewBg: values.bg,
  appBorderColor: values.line,
  appBorderRadius: parseInt(values.radiusLg, 10),

  fontBase: values.fontBody,
  fontCode: values.fontMono,

  textColor: values.ink,
  textInverseColor: values.bg,
  textMutedColor: values.muted,

  barTextColor: values.muted,
  barSelectedColor: values.ink,
  barHoverColor: values.inkHover,
  barBg: values.panel,

  buttonBg: values.panel,
  buttonBorder: values.control,
  booleanBg: values.panel,
  booleanSelectedBg: values.bg,

  inputBg: values.bg,
  inputBorder: values.control,
  inputTextColor: values.ink,
  inputBorderRadius: parseInt(values.radiusMd, 10),
});

/* Dark counterpart for the themed docs container: the neutral dark ground
 * (color.dark.*, style unify 2026-09-22), dark inks, ink selection (ochre is a fill, never text);
 * the same flip the semantic tier makes. */
export const bellaThemeDark = create({
  base: 'dark',

  brandTitle: 'BELLA',
  brandUrl: './?path=/docs/welcome--docs',
  brandTarget: '_self',

  colorPrimary: values.darkInk,
  colorSecondary: values.darkInk,

  appBg: values.darkBg,
  appContentBg: values.darkBg,
  appPreviewBg: values.darkBg,
  appBorderColor: values.darkLine,
  appBorderRadius: parseInt(values.radiusLg, 10),

  fontBase: values.fontBody,
  fontCode: values.fontMono,

  textColor: values.darkInk,
  textInverseColor: values.darkBg,
  textMutedColor: values.darkMuted,

  barTextColor: values.darkMuted,
  barSelectedColor: values.darkInk,
  barHoverColor: values.darkMuted,
  barBg: values.darkSurface,

  buttonBg: values.darkSurface,
  buttonBorder: values.darkControl,
  booleanBg: values.darkSurface,
  booleanSelectedBg: values.darkBg,

  inputBg: values.darkSurface,
  inputBorder: values.darkControl,
  inputTextColor: values.darkInk,
  inputBorderRadius: parseInt(values.radiusMd, 10),
});
