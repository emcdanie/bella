import React, { useEffect, useId, useLayoutEffect, useRef, useState, type ComponentType, type CSSProperties, type ReactNode } from 'react';
import { Stories, Unstyled } from '@storybook/addon-docs/blocks';
import Disclosure from '../components/Disclosure/Disclosure';
import { docsHref, useChipTheme } from './WelcomeBlocks';
import styles from './PlayPage.module.css';

/* The frame every playable docs page shares (approved drawing 31 Dec 2026:
 * chip/docs/reference/screens/2026-12-31-storybook-pages). The Welcome's grey
 * panels and its one diagonal cut; one thing to play with on the left, a blue
 * panel on the right that answers at once, and the page's longer words folded
 * under it. Real BELLA parts inside; tokens only. */

const NAV = [
  ['Docs', 'start-here-getting-started--docs'],
  ['Tokens', 'foundations-tokens--docs'],
  ['Parts', 'components-actions-button--docs'],
];

type Pt = [number, number];
/* a clip path through the points with every corner rounded by r */
function roundPath(P: Pt[], r: number) {
  let d = '';
  P.forEach((c, i) => {
    const a = P[(i + P.length - 1) % P.length], b = P[(i + 1) % P.length];
    const to = (q: Pt) => {
      const l = Math.hypot(q[0] - c[0], q[1] - c[1]) || 1;
      return `${(c[0] + ((q[0] - c[0]) / l) * r).toFixed(1)} ${(c[1] + ((q[1] - c[1]) / l) * r).toFixed(1)}`;
    };
    d += `${i ? 'L' : 'M'}${to(a)}Q${c[0]} ${c[1]} ${to(b)}`;
  });
  return `path("${d}Z")`;
}

/* One line cuts the title panel from the two under it, low left to high right. */
function useCut(ref: React.RefObject<HTMLDivElement | null>) {
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const cut = () => {
      const hero = el.querySelector<HTMLElement>('[data-hero]')!;
      const low = [...el.querySelectorAll<HTMLElement>('[data-low]')];
      const W = hero.offsetWidth;
      if (!W) return;
      /* closer together when two columns have little room, across or down, so the pick stays beside the choices */
      const compact = el.offsetWidth >= 480 && (el.offsetWidth < 760 || window.innerHeight < 820);
      if (compact) el.dataset.compact = window.innerHeight < 700 && el.offsetWidth < 760 ? 'low' : '';
      else delete el.dataset.compact;
      const H = hero.offsetHeight;
      const s = getComputedStyle(el);
      const C = parseFloat(s.getPropertyValue('--cut')), r = parseFloat(s.getPropertyValue('--r'));
      hero.style.clipPath = roundPath([[0, 0], [W, 0], [W, H - C], [0, H]], r);
      low.forEach((p) => {
        /* stacked on a phone, the second panel is a plain one */
        if (p.offsetTop - low[0].offsetTop > 1) {
          p.style.clipPath = '';
          return;
        }
        const x = p.offsetLeft - hero.offsetLeft, w = p.offsetWidth, h = p.offsetHeight;
        p.style.clipPath = roundPath([[0, C * (1 - x / W)], [w, C * (1 - (x + w) / W)], [w, h], [0, h]], r);
      });
    };
    cut();
    const ro = new ResizeObserver(cut);
    ro.observe(el);
    el.querySelectorAll('[data-low], [data-hero]').forEach((p) => ro.observe(p));
    window.addEventListener('resize', cut);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', cut);
    };
  }, [ref]);
}

const two = (n: number) => String(n).padStart(2, '0');

function Head({ n, children, id }: { n: number; children: ReactNode; id?: string }) {
  return (
    <h2 id={id} className={styles.head}>
      <span className={styles.num}>{two(n)}</span>
      <span>{children}</span>
    </h2>
  );
}

export interface PlayProps {
  title: string;
  lede: string;
  /** The left panel: numbered groups of choices. */
  children: ReactNode;
  /** The number after the left panel's last group. */
  n: number;
  /** The blue panel's own title. */
  pickTitle?: string;
  /** What the choices make: changes at once. */
  pick: ReactNode;
}

export function Play({ title, lede, children, n, pickTitle = 'Your pick', pick }: PlayProps) {
  useChipTheme();
  const ref = useRef<HTMLDivElement>(null);
  useCut(ref);
  return (
    <div className={styles.play} data-play>
      <div className={styles.in} ref={ref}>
        <div className={`${styles.pn} ${styles.bar}`}>
          <nav aria-label="BELLA">
            {NAV.map(([t, id]) => <a key={id} href={docsHref(id)} target="_top">{t}</a>)}
          </nav>
          <span className={styles.lab}>{title}</span>
        </div>
        <header className={`${styles.pn} ${styles.hero}`} data-hero>
          <h1>{title}<Stop /></h1>
          <p>{lede}</p>
        </header>
        <div className={styles.low}>
          <div className={styles.pn} data-low>{children}</div>
          {/* a light surface in both modes, so the parts on it read their light tokens */}
          <section className={`${styles.pn} ${styles.blue}`} data-low data-theme="chip-light" aria-label={pickTitle}>
            <Head n={n}>{pickTitle}</Head>
            <div aria-live="polite">{pick}</div>
          </section>
        </div>
      </div>
    </div>
  );
}

/** The pink full stop. */
export const Stop = () => <i className={styles.stop} aria-hidden="true">.</i>;

/** One numbered question on the left, its choices in a row. */
export function Group({ n, title, cols = 4, list = false, children }: { n: number; title: string; cols?: number; list?: boolean; children: ReactNode }) {
  const id = useId();
  return (
    <div className={styles.group} role="group" aria-labelledby={id}>
      <Head n={n} id={id}>{title}</Head>
      <div className={list ? `${styles.row} ${styles.list}` : styles.row} style={{ '--n': cols } as CSSProperties}>{children}</div>
    </div>
  );
}

export interface ChoiceProps {
  on: boolean;
  onPick: () => void;
  /** tall: a picture over its name. line: a name at the left edge. small: a 44 row. */
  look?: 'tall' | 'line' | 'small';
  /** A colour choice: the token it is painted with. */
  fill?: string;
  /** Light words on a dark fill. */
  knockout?: boolean;
  /** A pale grey tile in both modes, for showing a shadow. */
  shade?: boolean;
  /** A tall choice's height. */
  height?: string;
  label?: string;
  children?: ReactNode;
}

/** One choice: the whole tile is the button, a blue edge says it is picked. */
export function Choice({ on, onPick, look, fill, knockout, shade, height, label, children }: ChoiceProps) {
  return (
    <button
      type="button"
      className={[styles.choice, look ? styles[look] : '', fill ? styles.fill : '', knockout ? styles.knockout : '', shade ? styles.shade : ''].filter(Boolean).join(' ')}
      style={{ ...(fill ? { background: `var(${fill})` } : null), ...(height ? { '--h': height } : null) } as CSSProperties}
      aria-pressed={on}
      aria-label={label}
      onClick={onPick}
    >
      {children}
    </button>
  );
}

/** The picture in the blue panel. */
export const Well = ({ children, height, style }: { children?: ReactNode; height?: string; style?: CSSProperties }) => (
  <div className={styles.well} style={{ ...(height ? { '--h': height } : null), ...style } as CSSProperties} data-bella-specimen>{children}</div>
);
export const Name = ({ children }: { children: ReactNode }) => <p className={styles.name}>{children}</p>;
export const Mono = ({ children }: { children: ReactNode }) => <span className={styles.mono}>{children}</span>;

/** Long names break after a dot, a slash or a colon, never inside a word. */
export const breakable = (code: string) => code.split(/(?<=[/.:])/).map((part, i) => <React.Fragment key={i}>{i ? <wbr /> : null}{part}</React.Fragment>);

/** The code to use, and the whole row copies it. */
export function CopyRow({ code }: { code: string }) {
  const [done, setDone] = useState(false);
  useEffect(() => setDone(false), [code]);
  return (
    <button type="button" className={styles.copy} onClick={() => navigator.clipboard?.writeText(code).then(() => setDone(true), () => {})}>
      <code>{breakable(code)}</code>
      <span>{done ? 'Copied' : 'Copy'}</span>
    </button>
  );
}

/** The page's longer words, one press away. */
export const More = ({ title, children }: { title: string; children: ReactNode }) => (
  <div className={styles.more}>
    <Disclosure title={title}><div className={styles.words}>{children}</div></Disclosure>
  </div>
);

/** A foundation's every value: its stories, drawn once the section is opened. */
export function MoreStories({ title }: { title: string }) {
  const [seen, setSeen] = useState(false);
  return (
    <div className={styles.more}>
      <Disclosure title={title} onToggle={(open) => open && setSeen(true)}>
        {seen ? <Stories title="" includePrimary /> : null}
      </Disclosure>
    </div>
  );
}

/** A foundation's docs page: the page to play with, then its stories folded under it. */
export const foundationPage = (Page: ComponentType, more: string) => () => (
  <>
    <Unstyled><Page /></Unstyled>
    <MoreStories title={more} />
  </>
);

export { styles as play };
