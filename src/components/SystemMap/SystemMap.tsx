import React, { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import BrandMark, { type BrandMarkProduct } from '../BrandMark/BrandMark';
import StatusDot, { type StatusDotProps } from '../StatusDot/StatusDot';
import Tag from '../Tag/Tag';
import styles from './SystemMap.module.css';

/** What kind of thing moves along a line; each has its colour and its row in the legend. */
export type SystemMapKind = 'facts' | 'given' | 'work' | 'checks';

export interface SystemMapStep {
  id: string;
  name: string;
  /** What it is in two or three words, under the name. Missing = the name or mark says it alone (CHIP's own card, 19 Dec 2026). */
  tag?: string;
  /** Its state, as the status dot and its word. Missing = no state shown (a map of how things connect, not how they are). */
  status?: string;
  tone?: NonNullable<StatusDotProps['tone']>;
  /** Its product mark, shown in place of the name (the name stays for screen readers). Missing = the name as words. */
  mark?: BrandMarkProduct;
  /** Its place in its panel, from 1. The three foot panels have one column, the top panel has three. */
  row: number;
  col?: 1 | 2 | 3;
}

export interface SystemMapPanel {
  id: string;
  label: string;
  steps: SystemMapStep[];
}

export interface SystemMapLink {
  from: string;
  to: string;
  /** What moves along it, on the line ("tokens"). */
  label: string;
  /** A shorter label for where the panels are narrow (under 1200 of the map's own width). A new line breaks it in two. */
  short?: string;
  kind: SystemMapKind;
  /** Where it leaves and arrives: the side (l, r, t, b) and how far along it, 0 to 1 ("r.5"). */
  leave: string;
  arrive: string;
  /**
   * Its square bends, in order. turn: how far across to the arrival (0 to 1). lane: along the lane under the top panel's
   * last row. beside: down the margin just right of a step, or of a panel's right edge when `inside`.
   */
  bends?: ({ turn: number } | { lane: true } | { beside: string } | { inside: string })[];
  /** Its label sits halfway along its first stretch. inside: halfway between the step and its own panel's edge, for a line that leaves the panel, so the label never sits in a gap. */
  labelAt?: 'inside';
}

export interface SystemMapDetail {
  title: string;
  status?: string;
  tone?: NonNullable<StatusDotProps['tone']>;
  /** Short blocks, each with its own small heading. */
  blocks: { label?: string; text: ReactNode }[];
  /** Buttons at the foot of the panel ("Read aloud"). */
  action?: ReactNode;
}

export interface SystemMapProps {
  /** The map's name, in its title panel. */
  title: string;
  /** The small tag beside the mark ("System map"). */
  tag?: string;
  /** One line under the title: how to read it, when it was checked. */
  line?: ReactNode;
  /** The wide panel on top, in three columns. */
  top: SystemMapPanel;
  /** The three panels under it, left to right.  */
  foot: [SystemMapPanel, SystemMapPanel, SystemMapPanel];
  links: SystemMapLink[];
  /** The legend's words for each kind of line. */
  kinds: Record<SystemMapKind, string>;
  /** The picked step: its edge, its lines drawn strong and moving, the others faded. */
  selected?: string | null;
  onSelect?: (id: string) => void;
  /** The last numbered panel, about the picked step. */
  detailLabel?: string;
  detail: SystemMapDetail;
  className?: string;
}

const KINDS: SystemMapKind[] = ['facts', 'given', 'work', 'checks'];
type Pt = [number, number];
interface Line { link: SystemMapLink; key: string; d: string; head: string; x: number; y: number }
/** The narrow layout's guide line: card to card down each column, forking to reach two cards side by side. */
interface Guide { d: string; dots: Pt[] }

/**
 * Narrow places: within a panel, a step's layer is the longest run of its own panel's lines that reaches it, so the steps
 * that feed the same step sit side by side on one row and each line runs straight down.
 */
function layers(panel: SystemMapPanel, links: SystemMapLink[]) {
  const ids = new Set(panel.steps.map((s) => s.id));
  const inside = links.filter((l) => ids.has(l.from) && ids.has(l.to));
  const depth: Record<string, number> = {};
  const of = (id: string, seen: string[] = []): number => {
    if (depth[id] !== undefined) return depth[id];
    const ins = inside.filter((l) => l.to === id && !seen.includes(l.from));
    depth[id] = ins.length ? Math.max(...ins.map((l) => of(l.from, [...seen, id]) + 1)) : 0;
    return depth[id];
  };
  panel.steps.forEach((s) => of(s.id));
  const rows: string[][] = [];
  panel.steps.forEach((s) => (rows[depth[s.id]] ??= []).push(s.id));
  const cols = Math.max(1, ...rows.map((r) => r?.length ?? 0));
  const place: Record<string, React.CSSProperties> = {};
  rows.forEach((r, i) =>
    r.forEach((id, j) => {
      place[id] = { ['--nrow' as string]: i + 1, ['--ncol' as string]: r.length === 1 ? '1 / -1' : `${j + 1}` };
    })
  );
  return { cols, place };
}

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/* A panel cut from one sheet: a polygon whose corners are rounded by `r`. */
/** True when the page theme is a dark one (the theme sits on <html>). */
function useDark() {
  const now = () => typeof document !== 'undefined' && (document.documentElement.getAttribute('data-theme') ?? '').endsWith('-dark');
  const [dark, setDark] = useState(now);
  useEffect(() => {
    const mo = new MutationObserver(() => setDark(now()));
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => mo.disconnect();
  }, []);
  return dark;
}

function cutPath(points: Pt[], r: number): string {
  const near = (p: Pt, q: Pt): Pt => {
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const by = Math.min(r, len / 2);
    return [p[0] + ((q[0] - p[0]) / len) * by, p[1] + ((q[1] - p[1]) / len) * by];
  };
  const at = (p: Pt) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
  return `${points
    .map((p, i) => `${i ? 'L' : 'M'}${at(near(p, points[(i + points.length - 1) % points.length]))}Q${at(p)} ${at(near(p, points[(i + 1) % points.length]))}`)
    .join('')}Z`;
}

/**
 * How a setup fits together, in numbered group boxes, light or dark, with cut corners: the wide panel on top, three under it, and the picked
 * step's own panel beside them. Every line names what moves along it, stays inside the panels, and crosses a gap only
 * straight across (the retro system map, picked 8 Dec 2026, confirmed 17 Dec). The colours come from the states it is
 * given. Narrow, the lines become words in each step.
 */
export default function SystemMap({ title, tag, line, top, foot, links, kinds, selected = null, onSelect, detailLabel = 'The panel', detail, className }: SystemMapProps) {
  const sheet = useRef<HTMLDivElement>(null);
  const uid = useId();
  const [lines, setLines] = useState<Line[]>([]);
  const dark = useDark();
  const inkTheme = dark ? 'chip-light' : undefined; // dark keeps the blue block with navy on it
  const [cuts, setCuts] = useState<Record<string, string>>({});
  const [narrow, setNarrow] = useState(false);
  const [guide, setGuide] = useState<Guide | null>(null);
  const reveal = `${uid.replace(/:/g, '')}-reveal`;
  const panelOf = Object.fromEntries([top, ...foot].flatMap((p) => p.steps.map((s) => [s.id, p.id])));
  const names = Object.fromEntries([top, ...foot].flatMap((p) => p.steps.map((s) => [s.id, s.name])));

  const measure = () => {
    const root = sheet.current;
    if (!root) return;
    const o = root.getBoundingClientRect();
    const rel = (el: Element | null) => {
      const r = el?.getBoundingClientRect();
      return r ? { x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height, r: r.right - o.left, b: r.bottom - o.top } : null;
    };
    const px = (name: string) => parseFloat(getComputedStyle(root).getPropertyValue(name)) || 0;
    const margin = px('--margin');
    // the cut corners, from each panel's own size
    const slant = px('--slant');
    const corner = px('--corner');
    const size = (id: string): Pt => {
      const el = root.querySelector<HTMLElement>(`[data-panel="${id}"]`);
      return [el?.offsetWidth ?? 0, el?.offsetHeight ?? 0];
    };
    const path = (points: Pt[]) => `path("${cutPath(points, corner)}")`;
    const [tw, th] = size('title');
    const [dw, dh] = size('detail');
    const next = {
      title: path([[0, 0], [tw, 0], [tw, th - slant], [0, th]]),
      detail: path([[0, slant], [dw, 0], [dw, dh], [0, dh]]),
    };
    setCuts((was) => (JSON.stringify(was) === JSON.stringify(next) ? was : next));
    const step = (id: string) => rel(root.querySelector(`[data-step="${id}"]`));
    const panel = (id: string) => rel(root.querySelector(`[data-panel="${id}"]`));
    const [al, aw] = [12, 7];
    const tip = (q: Pt, ux: number, uy: number) =>
      `M${q[0]} ${q[1]}L${q[0] - ux * al - uy * aw} ${q[1] - uy * al + ux * aw}L${q[0] - ux * al + uy * aw} ${q[1] - uy * al - ux * aw}Z`;
    const isNarrow = getComputedStyle(root).getPropertyValue('--narrow').trim() === '1';
    setNarrow(isNarrow);
    if (isNarrow) {
      // narrow: every line runs straight down from the middle of its step, to the step under it or to the top of the
      // next panel's heading, its label halfway along (picked A, Flow down, 18 Dec 2026)
      setLines(
        links.flatMap((link) => {
          const a = step(link.from);
          const b = step(link.to);
          if (!a || !b) return [];
          const sameGroup = panelOf[link.from] === panelOf[link.to];
          const head = rel(root.querySelector(`[data-panel="${panelOf[link.to]}"] h3`));
          const x = a.x + a.w / 2;
          const y0 = a.b;
          const y1 = sameGroup ? b.y : head?.y ?? b.y;
          if (y1 - y0 < al) return [];
          return [{ link, key: `${link.from}-${link.to}`, d: `M${x.toFixed(1)} ${y0.toFixed(1)}L${x.toFixed(1)} ${(y1 - al + 2).toFixed(1)}`, head: tip([x, y1], 0, 1), x, y: (y0 + y1 - al) / 2 }];
        })
      );
      // the guide: like the line on her portfolio, it goes card to card down each column, from a dot under the title. It
      // drops from the middle of one row of cards to the next; where a row holds two cards it forks in the space above
      // them so it reaches each in turn (18 Dec 2026, her review), and it breaks round a heading's words it would cross
      const title = rel(root.querySelector('[data-panel="title"]'));
      const groups = [...root.querySelectorAll<HTMLElement>('[data-panel]')].filter((p) => !['title', 'detail'].includes(p.dataset.panel ?? ''));
      if (!title || !groups.length) return setGuide(null);
      const words = [...root.querySelectorAll('[data-panel] h3')].map((h) => {
        const range = document.createRange();
        range.selectNodeContents(h);
        const r = range.getBoundingClientRect();
        return { l: r.left - o.left, r: r.right - o.left, t: r.top - o.top, b: r.bottom - o.top, box: h.getBoundingClientRect().bottom - o.top };
      });
      const f = (v: number) => v.toFixed(1);
      let d = '';
      const down = (x: number, ya: number, yb: number) => {
        let y = ya;
        for (const w of words.filter((w) => w.l - margin / 2 <= x && w.r + margin / 2 >= x && w.b > ya && w.t < yb).sort((p, q) => p.t - q.t)) {
          if (w.t - margin / 2 > y) d += `M${f(x)} ${f(y)}V${f(w.t - margin / 2)}`;
          y = Math.max(y, w.b + margin / 2);
        }
        if (yb > y) d += `M${f(x)} ${f(y)}V${f(yb)}`;
      };
      const columns = new Map<number, typeof groups>();
      groups.forEach((g) => {
        const k = Math.round(rel(g)!.x);
        columns.set(k, [...(columns.get(k) ?? []), g]);
      });
      const dots: Pt[] = [];
      const start = title.b + margin;
      [...columns.keys()].sort((a, b) => a - b).forEach((k) => {
        const cards = columns.get(k)!.flatMap((g) => [...g.querySelectorAll('[data-step]')].map((e) => rel(e)!));
        const rows = new Map<number, typeof cards>();
        cards.forEach((c) => rows.set(Math.round(c.y), [...(rows.get(Math.round(c.y)) ?? []), c]));
        let from: number[] | null = null;
        let y0 = start;
        [...rows.keys()].sort((a, b) => a - b).forEach((top) => {
          const row = rows.get(top)!;
          const xs = row.map((c) => c.x + c.w / 2).sort((a, b) => a - b);
          const y1 = Math.min(...row.map((c) => c.y));
          if (!from) {
            from = [xs.length === 1 ? xs[0] : (xs[0] + xs[xs.length - 1]) / 2];
            dots.push([from[0], start]);
          }
          if (from.length === 1 && xs.length > 1) {
            // fork halfway between the heading over the row (or the row above) and the row's top
            const over = words.filter((w) => w.b <= y1 && w.t >= y0 && w.l <= xs[xs.length - 1] && w.r >= xs[0]);
            const fork = (Math.max(y0, ...over.map((w) => w.box)) + y1) / 2;
            down(from[0], y0, fork);
            d += `M${f(Math.min(from[0], xs[0]))} ${f(fork)}H${f(Math.max(from[0], xs[xs.length - 1]))}`;
            xs.forEach((x) => down(x, fork, y1));
          } else if (from.length === 1 && xs.length === 1 && Math.abs(from[0] - xs[0]) > 0.5) {
            // one card to one card off its line: step across halfway
            const mid = (y0 + y1) / 2;
            down(from[0], y0, mid);
            d += `M${f(from[0])} ${f(mid)}H${f(xs[0])}`;
            down(xs[0], mid, y1);
          } else {
            // straight down from each card into the row under it (two cards into one land side by side on it)
            from.forEach((x) => down(x, y0, y1));
          }
          from = xs;
          y0 = Math.max(...row.map((c) => c.b));
        });
      });
      const next = { d, dots };
      setGuide((was) => (JSON.stringify(was) === JSON.stringify(next) ? was : next));
      return undefined;
    }
    setGuide(null);
    const port = (b: NonNullable<ReturnType<typeof rel>>, spec: string): Pt => {
      const f = parseFloat(spec.slice(1)) || 0.5;
      return spec[0] === 'l' ? [b.x, b.y + b.h * f] : spec[0] === 'r' ? [b.r, b.y + b.h * f] : spec[0] === 't' ? [b.x + b.w * f, b.y] : [b.x + b.w * f, b.b];
    };
    const last = Math.max(...top.steps.map((s) => step(s.id)?.b ?? 0));
    const lane = (last + (panel(top.id)?.b ?? last)) / 2;
    setLines(
      links.flatMap((link) => {
        const a = step(link.from);
        const b = step(link.to);
        if (!a || !b) return [];
        const end = port(b, link.arrive);
        const pts: Pt[] = [port(a, link.leave)];
        const cur = () => pts[pts.length - 1];
        for (const bend of link.bends ?? []) {
          if ('turn' in bend) pts.push([cur()[0] + (end[0] - cur()[0]) * bend.turn, cur()[1]]);
          else if ('lane' in bend) pts.push([cur()[0], lane]);
          else if ('beside' in bend) pts.push([(step(bend.beside)?.r ?? 0) + margin, cur()[1]]);
          else pts.push([(panel(bend.inside)?.r ?? 0) - margin, cur()[1]]);
        }
        const flat = 'lr'.includes(link.arrive[0]);
        // a step under 2 off (two cards a hair apart in height) runs straight, so the label sits halfway between the cards
        if (flat && Math.abs(cur()[1] - end[1]) <= 2) end[1] = cur()[1];
        if (!flat && Math.abs(cur()[0] - end[0]) <= 2) end[0] = cur()[0];
        if (flat && Math.abs(cur()[1] - end[1]) > 0.5) pts.push([cur()[0], end[1]]);
        if (!flat && Math.abs(cur()[0] - end[0]) > 0.5) pts.push([end[0], cur()[1]]);
        const [p, q] = [cur(), end];
        const len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
        const [ux, uy] = [(q[0] - p[0]) / len, (q[1] - p[1]) / len];
        const neck: Pt = [q[0] - ux * (al - 2), q[1] - uy * (al - 2)];
        const s = pts[0];
        const t: Pt = pts[1] ? [...pts[1]] : [...end];
        const home = panel(panelOf[link.from]);
        if (link.labelAt === 'inside' && home) t[0] = t[0] > s[0] ? home.r : home.x;
        return [
          {
            link,
            key: `${link.from}-${link.to}`,
            d: `M${[...pts, neck].map((v) => `${v[0].toFixed(1)} ${v[1].toFixed(1)}`).join('L')}`,
            head: tip(q, ux, uy),
            x: (s[0] + t[0]) / 2,
            y: (s[1] + t[1]) / 2,
          },
        ];
      })
    );
  };
  const latest = useRef(measure);
  latest.current = measure;
  useLayoutEffect(() => latest.current(), [top, foot, links, detail]);
  useEffect(() => {
    const root = sheet.current;
    if (!root) return undefined;
    const ro = new ResizeObserver(() => latest.current());
    ro.observe(root);
    root.querySelectorAll('[data-panel]').forEach((el) => ro.observe(el));
    document.fonts?.ready.then(() => latest.current());
    return () => ro.disconnect();
  }, []);

  // narrow: the lines draw as the page scrolls, down to three quarters of the screen, and rewind on the way up;
  // with reduced motion they are simply there
  useEffect(() => {
    if (!narrow) return undefined;
    const root = sheet.current;
    if (!root) return undefined;
    const draw = () => {
      const top = root.getBoundingClientRect().top;
      const reach = reducedMotion() ? 1e7 : window.innerHeight * 0.75 - top;
      root.querySelector(`#${reveal} rect`)?.setAttribute('height', String(Math.max(0, reach)));
      root.querySelectorAll<HTMLElement>('[data-chip]').forEach((c) => c.toggleAttribute('data-shown', parseFloat(c.style.top) <= reach));
    };
    draw();
    document.addEventListener('scroll', draw, { capture: true, passive: true });
    window.addEventListener('resize', draw);
    return () => {
      document.removeEventListener('scroll', draw, { capture: true });
      window.removeEventListener('resize', draw);
    };
  }, [narrow, lines, guide, reveal]);

  const touches = (l: SystemMapLink) => l.from === selected || l.to === selected;
  const tone = (l: SystemMapLink) => (selected ? (touches(l) ? 'on' : 'off') : undefined);
  // the picked step's lines are drawn last, so a faded one never crosses over them
  const drawn = selected ? [...lines].sort((a, b) => Number(touches(a.link)) - Number(touches(b.link))) : lines;

  const placeOf = Object.fromEntries([top, ...foot].map((p) => [p.id, layers(p, links)]));
  const renderStep = (s: SystemMapStep) => {
    const words = [
      ...links.filter((l) => l.from === s.id).map((l) => ({ l, text: `to ${names[l.to]}: ${l.label}` })),
      ...links.filter((l) => l.to === s.id).map((l) => ({ l, text: `from ${names[l.from]}: ${l.label}` })),
    ];
    return (
      <li key={s.id} className={styles.cell} style={{ ['--row' as string]: s.row, ['--col' as string]: s.col ?? 1, ...placeOf[panelOf[s.id]].place[s.id] }}>
        <button
          type="button"
          className={styles.step}
          data-step={s.id}
          aria-pressed={s.id === selected}
          aria-label={[s.name, s.tag, s.status].filter(Boolean).join(', ')}
          aria-describedby={`${uid}-${s.id}`}
          onClick={() => onSelect?.(s.id)}
        >
          <span className={styles.name}>
            {s.mark ? (
              <>
                <BrandMark product={s.mark} size={40} className={styles.mark} />
                <span className={styles.hidden}>{s.name}</span>
              </>
            ) : (
              s.name
            )}
          </span>
          {s.tag ? <span className={styles.what}>{s.tag}</span> : null}
          {s.status ? (
            <span className={styles.status}>
              <StatusDot tone={s.tone ?? 'neutral'} label={s.status} />
            </span>
          ) : null}
          <span id={`${uid}-${s.id}`} className={styles.words}>
            {words.map(({ l, text }) => (
              <span key={text} className={styles.word} data-kind={l.kind}>
                {text}
              </span>
            ))}
          </span>
        </button>
      </li>
    );
  };
  const head = (n: number, label: string) => (
    <h3 className={styles.head}>
      <span className={styles.number} aria-hidden="true">{`0${n}`}</span>
      {label}
    </h3>
  );
  const cut = (id: string) => (cuts[id] ? { clipPath: cuts[id] } : undefined);

  return (
    <div className={[styles.map, className].filter(Boolean).join(' ')} data-bella-component="system-map">
      <div ref={sheet} className={styles.sheet}>
        {narrow && guide ? (
          <svg className={styles.guide} width={1} height={1} aria-hidden="true">
            <defs>
              <clipPath id={reveal} clipPathUnits="userSpaceOnUse">
                <rect x={-1e4} y={0} width={2e4} />
              </clipPath>
            </defs>
            <g clipPath={`url(#${reveal})`}>
              {guide.dots.map(([cx, cy]) => (
                <circle key={cx} className={styles.dot} cx={cx} cy={cy} r={4} />
              ))}
              <path d={guide.d} />
            </g>
          </svg>
        ) : null}
        <header className={`${styles.panel} ${styles.title}`} data-panel="title" style={cut('title')}>
          <div className={styles.bar}>
            <BrandMark product="chip" size={44} />
            {tag ? <Tag variant="solid" tone="navy">{tag}</Tag> : null}
          </div>
          <h2 className={styles.big}>{title}</h2>
          {line ? <p className={styles.line}>{line}</p> : null}
          <ul className={styles.legend} aria-label="Lines">
            {KINDS.map((k) => (
              <li key={k} data-kind={k}>
                {kinds[k]}
              </li>
            ))}
          </ul>
        </header>
        <aside className={`${styles.panel} ${styles.detail} ${styles.pickedPanel} ${dark ? styles.blue : ''}`} data-panel="detail" data-open={selected ? '' : undefined} style={cut('detail')} aria-live="polite">
          <div className={styles.ink} data-theme={inkTheme}>
            {head(5, detailLabel)}
            <h4 className={styles.picked}>{detail.title}</h4>
            {detail.status ? <p className={styles.state}>{detail.status}</p> : null}
            {detail.blocks.map((b, i) => (
              <div key={b.label ?? i}>
                {b.label ? <p className={styles.small}>{b.label}</p> : null}
                <p className={styles.text}>{b.text}</p>
              </div>
            ))}
            {detail.action ? <div className={styles.action}>{detail.action}</div> : null}
          </div>
        </aside>
        {[foot[0], foot[1], foot[2], top].map((p, i) => (
          <section
            key={p.id}
            className={[styles.panel, p === top ? styles.top : styles.foot, dark && !narrow && i === 1 ? styles.blue : ''].filter(Boolean).join(' ')}
            data-panel={p.id}
            data-place={p === top ? 'top' : i + 1}
            aria-label={p.label}
            style={cut(p.id)}
          >
            {dark && !narrow && i === 1 ? <div className={styles.ink} data-theme={inkTheme}>{head(i + 1, p.label)}</div> : head(i + 1, p.label)}
            <ul className={styles.steps} style={{ ['--ncols' as string]: placeOf[p.id].cols }}>{p.steps.map(renderStep)}</ul>
          </section>
        ))}
        {lines.length ? (
          <div className={styles.lines} aria-hidden="true">
            <svg width={1} height={1} data-bella-diagram="" role="img" aria-label="Lines between the shapes; each shape says its own in words">
              {drawn.map(({ key, link, d, head: h }) => (
                <g key={key} data-kind={link.kind} data-line={key} data-tone={tone(link)} clipPath={narrow && guide ? `url(#${reveal})` : undefined}>
                  <path className={styles.casing} d={d} />
                  <path className={styles.stroke} d={d} />
                  <path className={styles.arrow} d={h} />
                </g>
              ))}
            </svg>
            {lines.map(({ key, link, x, y }) => (
              <span key={key} className={styles.chip} data-kind={link.kind} data-chip={key} data-tone={tone(link)} style={{ left: x, top: y }}>
                <span data-theme="chip-light" className={styles.chipText} data-short={link.short}>
                  <span>{link.label}</span>
                </span>
              </span>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}
