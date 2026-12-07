import { create } from 'storybook/theming/create';
import values from './theme-values.json';
import pkg from '../package.json';

/* Storybook's own look, "A, Calm" (approved 4 Dec 2026; mock:
 * chip/docs/reference/screens/2026-12-04-storybook-mocks). The manager themes
 * below set Storybook's base colours; the parts the mock draws (brand block,
 * side menu rows, toolbar, sign-off) are styled with BELLA tokens in
 * manager-head.html and docs.css. Every colour, font and radius here comes
 * from .storybook/theme-values.json, which tokens/build.mjs generates from the
 * Chip modes. Never write a hex in this file. */

const version = pkg.version.split('.').slice(0, 2).join('.');

/* Side menu brand block: the stacked BELLA tile, the name, and the version in
 * Geist Mono. Styled by class in manager-head.html (no inline values). */
const brandTitle =
  `<span class="bella-brand">` +
  `<img class="bella-brand-tile" src="./brand/bella-icon-stacked.svg" alt="" width="40" height="40" />` +
  `<span class="bella-brand-name"><b>BELLA</b><span>Design system · <span class="bella-num">v${version}</span></span></span>` +
  `</span>`;

/* The elleta.design sign-off, one line: the dot is a small heart in the pink
 * border token (color/border/accent-1), the ™ sits in a circle whose top is on
 * the x-height and whose foot is on the baseline. Read as "elleta.design";
 * the heart and circle are decoration (data-bella-brand: brand art, aria-hidden,
 * the audit:quality named exception). Used at the side menu foot (manager.ts)
 * and the docs page foot (preview.tsx). */
export const SIGNOFF_HTML =
  `<span class="bella-signoff" role="img" aria-label="elleta.design">elleta` +
  `<svg class="bella-signoff-heart" data-bella-brand viewBox="0 0 12 11" aria-hidden="true" focusable="false"><path d="M6 10.6 1.15 5.85A2.95 2.95 0 0 1 6 2.15a2.95 2.95 0 0 1 4.85 3.7Z"/></svg>` +
  `design` +
  `<svg class="bella-signoff-tm" data-bella-brand viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="11" stroke-width="2"/><path d="M5 8.5h6.5M8.25 8.5v8M13.5 16.5v-8l3 4.25 3-4.25v8" stroke-width="1.75" stroke-linejoin="round"/></svg>` +
  `</span>`;

const shared = {
  brandTitle,
  brandUrl: './?path=/docs/start-here-welcome--docs',
  brandTarget: '_self',
  fontBase: values.fontBody,
  fontCode: values.fontMono,
  appBorderRadius: parseInt(values.radiusLg, 10),
  inputBorderRadius: parseInt(values.radiusMd, 10),
} as const;

export const bellaTheme = create({
  base: 'light',
  ...shared,

  colorPrimary: values.ink,
  colorSecondary: values.ink,

  appBg: values.bg,
  appContentBg: values.bg,
  appPreviewBg: values.bg,
  appBorderColor: values.line,

  textColor: values.ink,
  textInverseColor: values.bg,
  textMutedColor: values.muted,

  barTextColor: values.muted,
  barSelectedColor: values.ink,
  barHoverColor: values.ink,
  barBg: values.bg,

  buttonBg: values.bg,
  buttonBorder: values.control,
  booleanBg: values.bg,
  booleanSelectedBg: values.panel,

  inputBg: values.bg,
  inputBorder: values.control,
  inputTextColor: values.ink,
});

/* Dark: Chip dark, the same flip the semantic tier makes. The side menu and
 * toolbar follow it (manager.ts swaps the theme when the toolbar theme flips). */
export const bellaThemeDark = create({
  base: 'dark',
  ...shared,

  colorPrimary: values.darkInk,
  colorSecondary: values.darkInk,

  appBg: values.darkBg,
  appContentBg: values.darkBg,
  appPreviewBg: values.darkBg,
  appBorderColor: values.darkLine,

  textColor: values.darkInk,
  textInverseColor: values.darkBg,
  textMutedColor: values.darkMuted,

  barTextColor: values.darkMuted,
  barSelectedColor: values.darkInk,
  barHoverColor: values.darkInk,
  barBg: values.darkBg,

  buttonBg: values.darkBg,
  buttonBorder: values.darkControl,
  booleanBg: values.darkBg,
  booleanSelectedBg: values.darkSurface,

  inputBg: values.darkBg,
  inputBorder: values.darkControl,
  inputTextColor: values.darkInk,
});
