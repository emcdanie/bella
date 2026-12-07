import React, { useEffect, useRef, useState, type AnchorHTMLAttributes, type ReactNode } from 'react';
import { addons } from 'storybook/preview-api';
import pkg from '../../package.json';
import componentIndex from '../components/index.ts?raw';
import bellaTokens from '../../tokens/bella.json';
import BrandMark from '../components/BrandMark/BrandMark';
import Button from '../components/Button/Button';
import ActionChip from '../components/ActionChip/ActionChip';
import Avatar from '../components/Avatar/Avatar';
import Card from '../components/Card/Card';
import Eyebrow from '../components/Eyebrow/Eyebrow';
import Pin from '../components/Pin/Pin';
import PinLabel from '../components/PinLabel/PinLabel';
import ScaledFrame from '../components/ScaledFrame/ScaledFrame';
import SegmentedControl from '../components/SegmentedControl/SegmentedControl';
import Kbd from '../components/Kbd/Kbd';
import ProgressRing from '../components/ProgressRing/ProgressRing';
import SearchField from '../components/SearchField/SearchField';
import Slider from '../components/Slider/Slider';
import Toast from '../components/Toast/Toast';
import ListRow from '../components/ListRow/ListRow';
import Tag from '../components/Tag/Tag';
import Trailing from '../components/Trailing/Trailing';
import chipWordmarkSvg from '../assets/brand/marks/chip-wordmark.svg?raw';
import Matter from 'matter-js';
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
const docsHref = (id: string) => `./?path=/docs/${id}`;

/* ---------- one theme: Chip ---------- */

/* Storybook Welcome lock (2 Dec 2026): one theme, and the toolbar and the page
 * both say it. These pages open in Chip light when the toolbar is on a site
 * theme, by setting the toolbar's own theme global, so the two never differ;
 * Chip dark stays a choice on the toolbar or the Playground's Flip. */

const themeNow = () => (typeof document !== 'undefined' ? document.documentElement.getAttribute('data-theme') ?? '' : '');
const setTheme = (theme: string) => addons.getChannel().emit('updateGlobals', { globals: { theme } });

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

const useDark = () => useTheme().endsWith('-dark');

export function ChipPage({ children }: { children: ReactNode }) {
  useEffect(() => {
    /* after the docs container has written the toolbar's theme onto <html>
     * (its effect runs after this one), so a chosen Chip dark is kept */
    const t = window.setTimeout(() => {
      if (!themeNow().startsWith('chip')) setTheme('chip-light');
    }, 0);
    return () => window.clearTimeout(t);
  }, []);
  return <div className={styles.page}>{children}</div>;
}

const REDUCE = '(prefers-reduced-motion: reduce)';

function useReducedMotion() {
  const [reduce, setReduce] = useState(() => typeof window !== 'undefined' && window.matchMedia(REDUCE).matches);
  useEffect(() => {
    const mq = window.matchMedia(REDUCE);
    const on = () => setReduce(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return reduce;
}

/* ---------- CHIP wordmark A, from BELLA's own file ---------- */

/* src/assets/brand/marks/chip-wordmark.svg is option A (C, H, I, P and the
 * pink full stop, no chip drawing; picked 24 Nov). Its ink and pink are
 * swapped for the theme's tokens, so it reads in light and dark. */
const chipWordmarkA = chipWordmarkSvg
  .replace(/<metadata>[\s\S]*<\/metadata>/, '')
  .replace(/stroke="#1d2030"/g, 'stroke="var(--color-content-default)"')
  .replace(/fill="#e58bbb"/g, 'fill="var(--color-background-accent-1)"');

function ChipWordmark({ className }: { className?: string }) {
  return <span className={className} role="img" aria-label="CHIP wordmark" dangerouslySetInnerHTML={{ __html: chipWordmarkA.replace(/role="img" aria-label="CHIP" /, 'aria-hidden="true" data-bella-brand ') }} />;
}

/* ---------- small helpers ---------- */

/* numbers count up once, 900 ms ease-out; reduced motion shows the number */
function CountUp({ to }: { to: number }) {
  const reduce = useReducedMotion();
  const [n, setN] = useState(to);
  useEffect(() => {
    if (reduce) return;
    const dur = 900;
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / dur);
      setN(Math.round(to * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    setN(0);
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to, reduce]);
  return <>{n}</>;
}

/* a real part, tilted a little; straightens and lifts on hover, gives on press */
function Tilt({ r, id, children, className }: { r: string; id?: string; children: ReactNode; className?: string }) {
  return (
    <span className={[styles.part, className].filter(Boolean).join(' ')} data-welcome-part={id} style={{ '--r': r } as React.CSSProperties}>
      {children}
    </span>
  );
}

/* ---------- hero ---------- */

/* Storybook Welcome lock (2 Dec 2026), on the layout of CHIP's
 * 2026-12-02-storybook-directions/C-welcome-mix-1440.png: "By rule." with a
 * pink full stop, two lines and the mono version line on the left; her
 * Playground on the right (her-reference-playground.png), real parts tilted a
 * little with pink callouts beside each part on dashed leaders, numbered 1 to
 * 3 in reading order; under it the stacked CHIP tile with wordmark A, the
 * colour strip and the Tokens card, side by side, nothing overlapping.
 * Pick sets the button's tier; Flip sets the toolbar's theme (Chip light or
 * Chip dark). BELLA has no Switch in code yet (Figma has one), so Flip is a
 * two-way SegmentedControl. */

const FLIP = [
  { value: 'off', label: 'Off' },
  { value: 'on', label: 'On' },
];

const chipLight = themes['chip-light'] as Record<string, { $value: string; css: string }>;
const TOKEN_ROWS = [
  { n: 1, name: 'radius.lg', key: 'border.radius.lg' },
  { n: 2, name: 'radius.round', key: 'border.radius.round' },
  { n: 3, name: 'spacing.4', key: 'spacing.4' },
].map((r) => ({ ...r, value: parseFloat(chipLight[r.key].$value) }));

/* The fall-in (6 Dec 2026, from the approved mock 2026-12-04-fall-in): real
 * BELLA parts drop onto the Playground one after another, land, tip and
 * settle, and can be dragged and thrown with a mouse. Matter.js does the
 * physics. With reduced motion on, or before the script runs, they sit in a
 * plain wrapped row. On a phone only the parts marked narrow fall, so the pile
 * fits; touch scrolls the page, it does not drag. CHIP blue is the one accent. */
const PILE: { id: string; narrow?: boolean; el?: ReactNode }[] = [
  { id: 'press', narrow: true, el: <Button variant="primary" onClick={() => {}}>Press me</Button> },
  { id: 'search', el: <SearchField placeholder="Search parts" showShortcut label="Search parts" /> },
  {
    id: 'card',
    narrow: true,
    el: (
      <span className={styles.pCard}>
        <Card>
          <p className={styles.cardTitle}>Publish the button</p>
          <p className={styles.pCardSub}>Needs you · one part changed</p>
          <span className={styles.pActs}>
            <Button variant="secondary" onClick={() => {}}>Skip</Button>
            <Button variant="primary" onClick={() => {}}>Yes</Button>
          </span>
        </Card>
      </span>
    ),
  },
  { id: 'tile', narrow: true, el: <span className={styles.tile}><BrandMark product="bella" size={80} /></span> },
  { id: 'check', narrow: true, el: <Tag tone="success" showDot>Auto-layout on</Tag> },
  { id: 'flip' },
  { id: 'toast', narrow: true, el: <span className={styles.pToast}><Toast tone="success">Changes saved</Toast></span> },
  { id: 'aaa', el: <Tag tone="info" variant="solid">Passes AAA</Tag> },
  { id: 'slider' },
  { id: 'five', el: <Tag>5 of 8</Tag> },
  { id: 'kbd', el: <Kbd keys={['⌘', 'K']} /> },
  { id: 'avatar', el: <Avatar name="Elleta McDaniel" size="md" /> },
  { id: 'ring', el: <ProgressRing value={5} total={8} showCount={false} size="md" label="5 of 8 checks pass" /> },
  { id: 'review', el: <Tag>In review</Tag> },
  { id: 'tokens', el: <ActionChip onClick={() => {}}>Tokens</ActionChip> },
  { id: 'fix', el: <Tag>1 to fix</Tag> },
];

/* one body per visible part, dropped 120ms apart from above the stage at a
 * spread of x positions; walls and a floor keep them in; replays when the
 * stage width changes */
function useFallIn(ref: React.RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const st = ref.current;
    if (!st) return;
    const { Engine, Runner, Bodies, Composite, Mouse, MouseConstraint } = Matter;
    let stop = () => {};
    const run = () => {
      stop();
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
        st.dataset.phys = 'off';
        return;
      }
      st.dataset.phys = 'on';
      const W = st.clientWidth;
      const H = st.clientHeight;
      const T = 60;
      const engine = Engine.create({ gravity: { x: 0, y: 1.1, scale: 0.001 } });
      Composite.add(engine.world, [
        Bodies.rectangle(W / 2, H + T / 2, W * 2, T, { isStatic: true }),
        Bodies.rectangle(-T / 2, H / 2, T, H * 4, { isStatic: true }),
        Bodies.rectangle(W + T / 2, H / 2, T, H * 4, { isStatic: true }),
      ]);
      const parts = [...st.querySelectorAll<HTMLElement>('[data-pile]')].filter((p) => getComputedStyle(p).display !== 'none');
      const pairs: [HTMLElement, Matter.Body, number, number][] = [];
      const timers = parts.map((el, i) => {
        el.removeAttribute('data-in');
        el.style.transform = '';
        const w = el.offsetWidth;
        const h = el.offsetHeight;
        const spread = (i * 0.618) % 1;
        const x = Math.min(W - w / 2 - 8, Math.max(w / 2 + 8, w / 2 + 8 + spread * (W - w - 16)));
        return window.setTimeout(() => {
          const b = Bodies.rectangle(x, -h, w, h, {
            chamfer: { radius: Math.min(16, h / 2) },
            restitution: 0.15,
            friction: 0.6,
            frictionAir: 0.012,
            angle: (Math.random() - 0.5) * 0.5,
            density: 0.002,
          });
          Composite.add(engine.world, b);
          pairs.push([el, b, w, h]);
          el.setAttribute('data-in', '');
        }, 120 * i);
      });
      const mouse = Mouse.create(st);
      const m = mouse as unknown as Record<string, EventListener>;
      /* the page keeps its wheel and touch scrolling */
      st.removeEventListener('wheel', m.mousewheel);
      st.removeEventListener('mousewheel', m.mousewheel);
      st.removeEventListener('DOMMouseScroll', m.mousewheel);
      st.removeEventListener('touchstart', m.mousedown);
      st.removeEventListener('touchmove', m.mousemove);
      st.removeEventListener('touchend', m.mouseup);
      Composite.add(engine.world, MouseConstraint.create(engine, { mouse, constraint: { stiffness: 0.2, render: { visible: false } } as Matter.IConstraintDefinition }));
      const runner = Runner.create();
      Runner.run(runner, engine);
      let raf = 0;
      const tick = () => {
        for (const [el, b, w, h] of pairs) el.style.transform = `translate(${b.position.x - w / 2}px, ${b.position.y - h / 2}px) rotate(${b.angle}rad)`;
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
      stop = () => {
        timers.forEach(clearTimeout);
        cancelAnimationFrame(raf);
        Runner.stop(runner);
        st.removeEventListener('mousemove', m.mousemove);
        st.removeEventListener('mousedown', m.mousedown);
        st.removeEventListener('mouseup', m.mouseup);
        Composite.clear(engine.world, false);
        Engine.clear(engine);
        stop = () => {};
      };
    };
    run();
    let lastW = st.clientWidth;
    let t = 0;
    const onResize = () => {
      if (st.clientWidth === lastW) return;
      lastW = st.clientWidth;
      clearTimeout(t);
      t = window.setTimeout(run, 300);
    };
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      clearTimeout(t);
      stop();
    };
  }, [ref]);
}

export function WelcomeHero() {
  const dark = useDark();
  const [space, setSpace] = useState(62);
  const pile = useRef<HTMLDivElement>(null);
  useFallIn(pile);
  return (
    <section className={styles.wrap} aria-labelledby="welcome-title">
      <div className={styles.blend}>
        <header className={styles.words}>
          <Eyebrow tone="ink">BELLA design system</Eyebrow>
          <h1 id="welcome-title" className={styles.title}>
            By rule<span className={styles.stop} aria-hidden="true">.</span>
          </h1>
          <p className={styles.lede}>
            The design system behind CHIP.
            <br />
            <Mark>Every token named.</Mark>
          </p>
          <p className={styles.mono}>BELLA v{version} · elleta.design</p>
        </header>

        <div className={styles.stageCol}>
          <div className={`${styles.playground} ${styles.pile}`} ref={pile}>
            {PILE.map((part) => (
              <div key={part.id} className={styles.p} data-pile={part.id} data-hide={part.narrow ? undefined : 'narrow'}>
                {part.id === 'flip' ? (
                  <span className={styles.flip}>
                    <SegmentedControl label="Dark mode" options={FLIP} value={dark ? 'on' : 'off'} onChange={(v) => setTheme(v === 'on' ? 'chip-dark' : 'chip-light')} />
                    <span className={styles.flipLabel} aria-hidden="true">Dark mode</span>
                  </span>
                ) : part.id === 'slider' ? (
                  <span className={styles.pSlider}>
                    <Slider label="Spacing" value={space} min={0} max={100} onChange={setSpace} />
                  </span>
                ) : (
                  part.el
                )}
              </div>
            ))}
          </div>

          <div className={styles.tiles}>
            <div className={styles.brandCard}>
              <BrandMark product="chip" size={48} />
              <ChipWordmark className={styles.wmChip} />
            </div>
            <div className={styles.strip} role="img" aria-label="The colours: ink, blue, yellow, pink, red">
              <span className={styles.swInk} />
              <span className={styles.swBlue} />
              <span className={styles.swYellow} />
              <span className={styles.swPink} />
              <span className={styles.swRed} />
            </div>
            <div className={styles.tokens}>
              <Card>
                <p className={styles.cardTitle}>Tokens</p>
                <ul className={styles.tokenRows}>
                  {TOKEN_ROWS.map((r) => (
                    <li key={r.n}>
                      <Pin number={r.n} tone="pink" variant="solid" />
                      <span className={styles.tokenName}>{r.name}</span>
                      <span className={styles.tokenValue}>
                        <CountUp to={r.value} />
                      </span>
                    </li>
                  ))}
                </ul>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- the one row of links that ends the Welcome ---------- */

/* Docs links leave the preview frame for the Storybook page itself. */
function TopLink(props: AnchorHTMLAttributes<HTMLAnchorElement>) {
  return <a {...props} target="_top" />;
}

const WAYS_IN = [
  { title: 'Getting started', line: 'Install and use BELLA', id: 'start-here-getting-started--docs' },
  { title: 'Tokens', line: `${tokensPerTheme} per theme`, id: 'foundations-tokens--docs' },
  { title: 'Components', line: `${componentNames.length} parts`, id: 'components-actions-button--docs' },
  { title: 'Brand', line: 'Voice, colour, type, motion', id: 'start-here-brand--docs' },
];

export function WelcomeLinks() {
  return (
    <nav className={styles.wrap} aria-label="Where to go next">
      <ul className={styles.links}>
        {WAYS_IN.map((w) => (
          <li key={w.id}>
            <Card href={docsHref(w.id)} linkComponent={TopLink} ariaLabel={w.title}>
              <span className={styles.linkRow}>
                <span className={styles.linkText}>
                  <span className={styles.linkTitle}>{w.title}</span>
                  <span className={styles.linkLine}>{w.line}</span>
                </span>
                <Trailing />
              </span>
            </Card>
          </li>
        ))}
      </ul>
    </nav>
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
  { name: 'Storybook', job: 'Every story tested', id: 'governance-the-gate--docs', to: 'indexed in' },
  { name: 'Manifest', job: 'Props and docs as data', id: 'getting-started--docs', to: 'served by' },
  { name: 'MCP', job: 'Agents read the docs', id: 'getting-started--docs', to: 'read by' },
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
