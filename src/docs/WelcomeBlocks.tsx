import React, { useEffect, useRef, useState, type ReactNode } from 'react';
import { addons } from 'storybook/preview-api';
import pkg from '../../package.json';
import componentIndex from '../components/index.ts?raw';
import bellaTokens from '../../tokens/bella.json';
import Card from '../components/Card/Card';
import Pin from '../components/Pin/Pin';
import PinLabel from '../components/PinLabel/PinLabel';
import ScaledFrame from '../components/ScaledFrame/ScaledFrame';
import ListRow from '../components/ListRow/ListRow';
import Tag from '../components/Tag/Tag';
import { DoDont, Mark } from './DocBlocks';
import styles from './WelcomeBlocks.module.css';

/* The Welcome page (2 Dec 2026). Every value here is read from a file when
 * Storybook builds or from the live tokens: the version from package.json, the
 * component count from the component index, tokens per theme and the Tokens
 * card's values from tokens/bella.json, colour hex and motion values from the
 * page's own custom properties. Nothing is typed. */

/* ---------- measured at build time ---------- */

const version: string = pkg.version;
const componentNames = [...componentIndex.matchAll(/^export \{ default as (\w+)/gm)].map((m) => m[1]);

const themes = (bellaTokens as { themes: Record<string, Record<string, unknown>> }).themes;
const tokenCounts = Object.values(themes).map((t) => Object.keys(t).length);
const tokensPerTheme =
  Math.min(...tokenCounts) === Math.max(...tokenCounts)
    ? String(tokenCounts[0])
    : `${Math.min(...tokenCounts)} to ${Math.max(...tokenCounts)}`;

/* ---------- links ---------- */

/* Docs links leave the preview frame for the Storybook page itself; a plain
 * anchor would open the page inside the frame. Relative, so it also works
 * under the published site's sub-path. */
export const docsHref = (id: string) => `./?path=/docs/${id}`;

/* ---------- one theme: Chip ---------- */

/* Storybook Welcome lock (2 Dec 2026): one theme, and the toolbar and the page
 * both say it. These pages open in Chip light when the toolbar is on a site
 * theme, by setting the toolbar's own theme global, so the two never differ;
 * Chip dark stays a choice on the toolbar or the Playground's Flip. */

const themeNow = () => (typeof document !== 'undefined' ? document.documentElement.getAttribute('data-theme') ?? '' : '');
export const setTheme = (theme: string) => addons.getChannel().emit('updateGlobals', { globals: { theme } });

function useTheme() {
  const [theme, setThemeState] = useState(themeNow);
  useEffect(() => {
    const el = document.documentElement;
    const mo = new MutationObserver(() => setThemeState(themeNow()));
    mo.observe(el, { attributes: true, attributeFilter: ['data-theme'] });
    return () => mo.disconnect();
  }, []);
  return theme;
}

export const useDark = () => useTheme().endsWith('-dark');

export function useChipTheme() {
  useEffect(() => {
    /* after the docs container has written the toolbar's theme onto <html>
     * (its effect runs after this one), so a chosen Chip dark is kept */
    const t = window.setTimeout(() => {
      if (!themeNow().startsWith('chip')) setTheme('chip-light');
    }, 0);
    return () => window.clearTimeout(t);
  }, []);
}

export function ChipPage({ children }: { children: ReactNode }) {
  useChipTheme();
  return <div className={styles.page}>{children}</div>;
}

/* a real part, tilted a little; straightens and lifts on hover, gives on press */
function Tilt({ r, id, children, className }: { r: string; id?: string; children: ReactNode; className?: string }) {
  return (
    <span className={[styles.part, className].filter(Boolean).join(' ')} data-welcome-part={id} style={{ '--r': r } as React.CSSProperties}>
      {children}
    </span>
  );
}

/* ---------- the brand, from the brand book ---------- */

/* Sections and words follow CHIP's 2026-12-02-brand-book page: Voice, Colour,
 * Type, Motion and Templates, each a short title with a full stop and a Geist
 * Mono line under it, then cards. */

function BrandSection({ id, title, line, children }: { id: string; title: string; line: ReactNode; children: ReactNode }) {
  return (
    <section className={`${styles.wrap} ${styles.reveal}`} aria-labelledby={`brand-${id}`}>
      <h2 id={`brand-${id}`} className={styles.sectionTitle}>
        {title}
        <span className={styles.stop} aria-hidden="true">.</span>
      </h2>
      <p className={styles.mono}>{line}</p>
      <div className={styles.sectionBody}>{children}</div>
    </section>
  );
}

const SAYINGS = [
  { say: 'Less context, not more.', where: 'Cover headline, LinkedIn' },
  { say: 'Nothing runs without my yes.', where: 'Talk' },
  { say: 'One chart per question. One meaning per colour.', where: 'Talk' },
  { say: 'Put a plus in the chat if this sounds familiar.', where: 'Talk: warm, talks to the room' },
];

export function BrandVoice() {
  return (
    <BrandSection id="voice" title="Voice" line="plain, short, first person, real numbers">
      <div className={styles.grid2}>
        {SAYINGS.map((s) => (
          <Card key={s.say}>
            <p className={styles.say}>{s.say}</p>
            <p className={styles.cap}>{s.where}</p>
          </Card>
        ))}
      </div>
      <DoDont
        doItems={[
          'Short sentences. A full stop on a headline. Verbs people use: see it, check it, fix it.',
          'Numbers read from the source, with words beside them: "607 of 654 pass".',
          'State words: Failing, Needs work, Healthy.',
        ]}
        dontItems={['Hype, praise, emoji (the woman emoji for people is the one exception), branch names, PR numbers.']}
      />
    </BrandSection>
  );
}

const SWATCHES = [
  ['Ground', '--color-background-default', 'page'],
  ['Surface', '--color-background-surface', 'cards'],
  ['Ink', '--color-content-default', 'text'],
  ['Brand blue', '--color-background-brand', 'primary button'],
  ['Blue', '--color-background-accent-3', 'CHIP mark tile'],
  ['Pink', '--color-background-accent-1', 'callouts'],
  ['Yellow', '--color-background-accent-2', 'needs me'],
  ['Red', '--color-background-accent-4', 'fails'],
] as const;

/* hex read from the page as the theme draws it */
function toHex(el: HTMLElement, v: string) {
  const probe = document.createElement('i');
  probe.style.color = `var(${v})`;
  el.appendChild(probe);
  const m = getComputedStyle(probe).color.match(/\d+(\.\d+)?/g);
  probe.remove();
  return m ? '#' + m.slice(0, 3).map((n) => Math.round(+n).toString(16).padStart(2, '0')).join('') : '';
}

export function BrandColour() {
  const theme = useTheme();
  const dark = theme.endsWith('-dark');
  const ref = useRef<HTMLDivElement>(null);
  const [hex, setHex] = useState<Record<string, string>>({});
  useEffect(() => {
    const el = ref.current;
    if (el) setHex(Object.fromEntries(SWATCHES.map((s) => [s[1], toHex(el, s[1])])));
  }, [theme]);
  return (
    <BrandSection id="colour" title="Colour" line={`${dark ? 'Chip dark' : 'Chip light'} · values read live from the tokens`}>
      <div ref={ref}>
        <Card>
          <ul className={styles.swatchList}>
            {SWATCHES.map(([name, v, job]) => (
              <li key={v}>
                <ListRow swatch={`var(${v})`} title={name} meta={job} value={hex[v] ?? ''} />
              </li>
            ))}
          </ul>
        </Card>
      </div>
      <Card>
        <p className={styles.cardTitle}>One meaning per colour</p>
        <ul className={styles.meaning}>
          <li><Tag tone="success" showDot>Green</Tag><span>passes</span></li>
          <li><Tag tone="attention" showDot>Yellow</Tag><span>needs me</span></li>
          <li><Tag tone="danger" showDot>Red</Tag><span>fails</span></li>
          <li><Tag tone="info" showDot>Blue</Tag><span>the target, or what I selected</span></li>
          <li><Pin number={1} tone="pink" variant="solid" /><span>Pink: callouts, leader lines and selection only</span></li>
        </ul>
      </Card>
    </BrandSection>
  );
}

export function BrandType() {
  return (
    <BrandSection id="type" title="Type" line="one family: Lexend for words, Geist Mono for numbers">
      <div className={styles.grid2}>
        <Card>
          <p className={styles.specBig}>
            Less context<span className={styles.stop} aria-hidden="true">.</span>
          </p>
          <p className={styles.cap}>Lexend bold · headlines end with a full stop</p>
          <p className={styles.body}>Lexend regular for reading: line height 1.5, lines of 45 to 75 characters, left aligned.</p>
        </Card>
        <Card>
          <p className={styles.specMono}>{componentNames.length} parts</p>
          <p className={styles.cap}>Geist Mono bold · numbers, subtext, pins, the line under a headline</p>
          <p className={styles.mono}>BELLA v{version} · elleta.design</p>
        </Card>
      </div>
      <p className={styles.cap}>DM Sans and Newsreader belong to the website only (the site theme), never to BELLA or CHIP pages.</p>
    </BrandSection>
  );
}

const MOTION_TOKENS = [
  '--motion-duration-150',
  '--motion-duration-450',
  '--motion-duration-900',
  '--motion-stagger-120',
  '--motion-easing-draw',
  '--motion-easing-pop',
  '--motion-easing-out',
];

export function BrandMotion() {
  const ref = useRef<HTMLDivElement>(null);
  const [vals, setVals] = useState<Record<string, string>>({});
  useEffect(() => {
    if (!ref.current) return;
    const cs = getComputedStyle(ref.current);
    setVals(Object.fromEntries(MOTION_TOKENS.map((t) => [t, cs.getPropertyValue(t).trim()])));
  }, []);
  return (
    <BrandSection id="motion" title="Motion" line="expected, not extra · the finished frame under reduced motion">
      <ul className={styles.doList}>
        <li>
          Marks that <Mark>draw themselves</Mark>, callout lines that draw in, numbers that count up, parts that react on hover and press.
        </li>
        <li>Play once when in view, then hold still. Pop overshoot only for reveals, never hover.</li>
        <li>Reduced motion: an instant change or a short fade, and the finished frame.</li>
      </ul>
      <div ref={ref}>
        <Card>
          <p className={styles.cardTitle}>Motion tokens</p>
          <ul className={styles.tokenList}>
            {MOTION_TOKENS.map((t) => (
              <li key={t}>
                <span>{t.replace('--motion-', '')}</span>
                <span className={styles.tokenValue}>{vals[t] ?? ''}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </BrandSection>
  );
}

/* the two templates, set live from BELLA parts and scaled to fit; sizes from
 * the files: post cover 2160 × 2160, video frame 1920 × 1080 */

function CoverTemplate() {
  return (
    <div className={styles.tplCover}>
      <p className={styles.tplTitle}>
        Less context, not more<span className={styles.stop} aria-hidden="true">.</span>
      </p>
      <p className={styles.mono}>BELLA · elleta.design</p>
      <div className={styles.tplRow}>
        <Tilt r="-3deg">
          <Card>
            <p className={styles.cardTitle}>Parts</p>
            <p className={styles.specMono}>{componentNames.length}</p>
          </Card>
        </Tilt>
        <Tilt r="2.5deg">
          <Card>
            <p className={styles.cardTitle}>Tokens per theme</p>
            <p className={styles.specMono}>{tokensPerTheme}</p>
          </Card>
        </Tilt>
      </div>
      <div className={styles.tplCallouts}>
        <PinLabel kind="label" number="01" tone="pink">See it</PinLabel>
        <PinLabel kind="label" number="02" tone="pink">Check it</PinLabel>
        <PinLabel kind="label" number="03" tone="pink">Fix it</PinLabel>
      </div>
    </div>
  );
}

function VideoTemplate() {
  return (
    <div className={styles.tplVideo}>
      <p className={styles.tplTitle}>
        Figma, the specs and the code <Mark>drift apart</Mark>.
      </p>
      <p className={styles.lede}>Nobody sees it until a screen breaks.</p>
      <div className={styles.tplRow}>
        {[
          ['Figma', '-4deg'],
          ['Spec', '3deg'],
          ['Code', '-2deg'],
        ].map(([name, r]) => (
          <Tilt key={name} r={r}>
            <Card>
              <p className={styles.cardTitle}>{name}</p>
              <Tag tone="attention" showDot>Needs work</Tag>
            </Card>
          </Tilt>
        ))}
      </div>
    </div>
  );
}

export function BrandTemplates() {
  return (
    <BrandSection id="templates" title="Templates" line="sizes measured from the files">
      <div className={styles.grid2}>
        <Card>
          <ScaledFrame title="Post cover template" designWidth={720} designHeight={720}>
            <CoverTemplate />
          </ScaledFrame>
          <p className={styles.cardTitle}>Post cover</p>
          <p className={styles.cap}>2160 × 2160, square.</p>
        </Card>
        <Card>
          <ScaledFrame title="Video frame template" designWidth={1280} designHeight={720}>
            <VideoTemplate />
          </ScaledFrame>
          <p className={styles.cardTitle}>Video frame</p>
          <p className={styles.cap}>1920 × 1080 wide, or 1080 × 1080 for the LinkedIn film.</p>
        </Card>
      </div>
    </BrandSection>
  );
}

/* ---------- section titles in the brand face ---------- */

export function SectionTitle({ children, lede }: { children: React.ReactNode; lede?: React.ReactNode }) {
  return (
    <div className={styles.wrap}>
      <h2 className={styles.sectionTitle}>
        {children}
        <span className={styles.stop} aria-hidden="true">.</span>
      </h2>
      {lede ? <p className={styles.lede}>{lede}</p> : null}
    </div>
  );
}

/* ---------- how BELLA is built ---------- */

const LAYERS = [
  { name: 'Figma', job: 'Foundations and parts', id: 'foundations-tokens--docs', to: 'exports' },
  { name: 'Tokens', job: `${tokensPerTheme} per theme`, id: 'foundations-colors--docs', to: 'style' },
  { name: 'Components', job: `${componentNames.length} parts`, id: 'components-actions-button--docs', to: 'shown in' },
  { name: 'Storybook', job: 'Every story tested', id: 'contributing-the-gate--docs', to: 'indexed in' },
  { name: 'Manifest', job: 'Props and docs as data', id: 'start-here-getting-started--docs', to: 'served by' },
  { name: 'MCP', job: 'Agents read the docs', id: 'start-here-getting-started--docs', to: 'read by' },
  { name: 'CHIP', job: 'The app that reads BELLA', id: 'brand-logo--docs', to: null },
];

export function HowBuilt() {
  return (
    <div className={styles.wrap}>
      <ol className={styles.chain}>
        {LAYERS.map((l) => (
          <li key={l.name} className={styles.link}>
            <a className={styles.node} href={docsHref(l.id)} target="_top">
              <span className={styles.nodeName}>{l.name}</span>
              <span className={styles.nodeJob}>{l.job}</span>
            </a>
            {l.to ? (
              <span className={styles.connector}>
                <svg className={styles.curve} viewBox="0 0 48 32" role="img" aria-label={`${l.to} the next layer`} data-bella-diagram>
                  <path d="M2 6 C 24 6, 22 26, 44 26" />
                  <path d="M38 21 L 44 26 L 38 31" />
                </svg>
                <span className={styles.connectorLabel}>{l.to}</span>
              </span>
            ) : null}
          </li>
        ))}
      </ol>
    </div>
  );
}
