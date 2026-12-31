import React, { useEffect, useRef, useState } from 'react';
import Matter from 'matter-js';
import Button from '../components/Button/Button';
import Card from '../components/Card/Card';
import Tag from '../components/Tag/Tag';
import Kbd from '../components/Kbd/Kbd';
import Avatar from '../components/Avatar/Avatar';
import ProgressRing from '../components/ProgressRing/ProgressRing';
import SegmentedControl from '../components/SegmentedControl/SegmentedControl';
import { docsHref, setTheme, useChipTheme, useDark } from './WelcomeBlocks';
import styles from './WelcomeCover.module.css';
import SystemMap, { type SystemMapProps } from '../components/SystemMap/SystemMap';

/* The Welcome, B2 · one diagonal (approved mock 8 Dec 2026:
 * chip/docs/reference/screens/2026-12-08-welcome-llyll/b2-diag.html, with the
 * glossy objects of the 7 Dec cover pick). One sheet in a frame, cut by one line
 * from low left to high right; every panel on the 12 columns is clipped by it
 * with the gap kept. Real BELLA parts and her colour marks fall onto the floor
 * and can be thrown with a mouse; reduced motion lays them in rows. The rocker
 * in the bar is the theme switch: ON is Chip dark, OFF is Chip light. Colours
 * are tokens, the cover look's own in the gloss group. */

const DOCS = 'start-here-getting-started--docs';
const TOKENS = 'foundations-tokens--docs';
const PARTS = 'components-actions-button--docs';

/* ---------- the BELLA stacked tile as a glossy keycap ---------- */
const KEYCAP = (
  <svg viewBox="0 0 100 100" role="img" aria-label="BELLA" data-bella-brand>
    <defs>
      <radialGradient id="bella-kc" cx=".5" cy=".15" r=".9">
        <stop offset="0" style={{ stopColor: 'var(--color-gloss-key-top)' }} />
        <stop offset=".6" style={{ stopColor: 'var(--color-gloss-key-mid)' }} />
        <stop offset="1" style={{ stopColor: 'var(--color-gloss-key-low)' }} />
      </radialGradient>
      <linearGradient id="bella-hl" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" style={{ stopColor: 'var(--color-neutral-white)', stopOpacity: 0.55 }} />
        <stop offset="1" style={{ stopColor: 'var(--color-neutral-white)', stopOpacity: 0 }} />
      </linearGradient>
    </defs>
    <rect className={styles.mt} x="2" y="2" width="96" height="96" rx="22" fill="url(#bella-kc)" />
    <rect x="8" y="6" width="84" height="30" rx="16" fill="url(#bella-hl)" opacity=".35" />
    <g className={styles.ms}>
      <path d="M17.5 14V86M17.5 17.5H26.5A8 8 0 0 1 34.5 25.5V42A8 8 0 0 1 26.5 50H17.5M26.5 50A8 8 0 0 1 34.5 58V74.5A8 8 0 0 1 26.5 82.5H17.5" />
      <path d="M45.5 14V48M45.5 17.5H62M45.5 31H62M45.5 44.5H62" />
      <path d="M69.5 14V44.5H86" />
      <path d="M45.5 52V82.5H58" />
      <path d="M65.5 86V64A8.5 8.5 0 0 1 82.5 64V86M65.5 73H82.5" />
    </g>
  </svg>
);

/* ---------- the rocker: her Creative Mode print, a true 45 degree box ---------- */
const PINK = 'var(--color-brand-pink-300)';
const LN = { fill: 'none', stroke: 'var(--color-brand-stone-900)', strokeWidth: 1.5, strokeLinejoin: 'round', strokeLinecap: 'round' } as const;
const ROCKER = (
  <svg viewBox="0 0 122 133" aria-hidden="true">
    <path d="M3 19 19 3H119L103 19Z" style={{ fill: 'var(--color-gloss-lemon)' }} />
    <path d="M103 19 119 3V113L103 129Z" style={{ fill: 'var(--color-utility-red-400)' }} />
    <path d="M3 19H103V129H3Z" style={{ fill: PINK }} />
    <path {...LN} d="M3 19H103M103 19 119 3M103 19V129" />
    <path {...LN} style={{ stroke: 'var(--rk-edge)' }} d="M3 19 19 3H119V113L103 129H3Z" />
    <g className={styles.rkOn}>
      <path d="M31 76H75V106H31Z" style={{ fill: PINK }} />
      <path d="M31 76 19 56H63L75 76Z" style={{ fill: PINK }} />
      <path d="M19 56 31 44H75L63 56Z" style={{ fill: 'var(--color-brand-pink-100)' }} />
      <path d="M63 56 75 44V76Z" style={{ fill: 'var(--color-brand-pink-500)' }} />
      <path {...LN} d="M31 76 19 56 31 44H75V106H31ZM19 56H63M63 56 75 44M63 56 75 76M31 76H75" />
    </g>
    <g className={styles.rkOff}>
      <path d="M31 76H75V46H31Z" style={{ fill: PINK }} />
      <path d="M31 76 19 96H63L75 76Z" style={{ fill: PINK }} />
      <path d="M19 96 31 108H75L63 96Z" style={{ fill: 'var(--color-brand-pink-100)' }} />
      <path d="M63 96 75 108V76Z" style={{ fill: 'var(--color-brand-pink-500)' }} />
      <path {...LN} d="M31 76 19 96 31 108H75V46H31ZM19 96H63M63 96 75 108M63 96 75 76M31 76H75" />
    </g>
    <g className={styles.rkText}>
      <text x="53" y="34">ON</text>
      <text x="53" y="123.5">OFF</text>
    </g>
  </svg>
);

/* ---------- her colour marks: chips, leaders and a measure ---------- */
type Tone = 'pink' | 'green' | 'blue' | 'yellow';
const tone = (c: Tone) => styles[`n${c[0].toUpperCase()}${c.slice(1)}`];
const chip = (c: Tone, t: string) => (
  <span className={`${styles.an} ${tone(c)}`}>
    <b><i /><em>{t}</em></b>
  </span>
);
const lead = (c: Tone, t: string) => (
  <span className={`${styles.an} ${styles.lead} ${tone(c)}`}>
    <i /><s /><b><i /><em>{t}</em></b>
  </span>
);
const dim = (c: Tone, t: string) => (
  <span className={`${styles.an} ${styles.dim} ${tone(c)}`}>
    <s /><b><i /><em>{t}</em></b><s />
  </span>
);
/* the measure mark comes early so every width keeps it */
const MARKS = [chip('pink', 'corner 22'), dim('blue', '10'), lead('green', '44px'), chip('yellow', 'AAA'), lead('pink', 'radius 16'), chip('green', 'Lexend'), chip('blue', 'gap 10'), chip('yellow', 'corner 4')];

/* which parts fall at which width (the sheet's own width) */
const SETS: Record<string, string[]> = {
  w: ['card', 'btn', 'aaa', 'kbd', 'toggle', 'avatar', 'ring'],
  m: ['btn', 'aaa', 'kbd', 'toggle', 'avatar'],
  n: ['btn', 'kbd', 'ring'],
};
const MARK_COUNT: Record<string, number> = { w: 8, m: 6, n: 3 };
const dropOrder = (size: string) => {
  if (size === 'xs') return ['aaa', 'm1'];
  const keys = SETS[size];
  const marks = MARKS.slice(0, MARK_COUNT[size]).map((_, i) => `m${i}`);
  const out: string[] = [];
  for (let i = 0; i < Math.max(keys.length, marks.length); i++) {
    if (keys[i]) out.push(keys[i]);
    if (marks[i]) out.push(marks[i]);
  }
  return out;
};

/* ---------- the cut: one line, panels clipped to their side of it ---------- */
type Pt = [number, number];
function roundPoly(P: Pt[], r: number) {
  P = P.filter((p, i) => {
    const q = P[(i + 1) % P.length];
    return Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.5;
  });
  let d = '';
  const n = P.length;
  for (let i = 0; i < n; i++) {
    const p = P[i], a = P[(i - 1 + n) % n], b = P[(i + 1) % n];
    const la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
    const ra = Math.min(r, la / 2), rb = Math.min(r, lb / 2);
    const s = [p[0] + ((a[0] - p[0]) / la) * ra, p[1] + ((a[1] - p[1]) / la) * ra];
    const e = [p[0] + ((b[0] - p[0]) / lb) * rb, p[1] + ((b[1] - p[1]) / lb) * rb];
    d += `${i ? 'L' : 'M'}${s[0].toFixed(1)} ${s[1].toFixed(1)}Q${p[0].toFixed(1)} ${p[1].toFixed(1)} ${e[0].toFixed(1)} ${e[1].toFixed(1)}`;
  }
  return d + 'Z';
}
function clipHalf(P: Pt[], f: (p: Pt) => number) {
  const out: Pt[] = [];
  for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length], fa = f(a), fb = f(b);
    if (fa >= 0) out.push(a);
    if (fa >= 0 !== fb >= 0) {
      const t = fa / (fa - fb);
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
  }
  return out;
}

/* panel: [wide column, narrow grid area, side of the line when wide, when narrow (-1 above, 1 below, 0 not cut)] */
const PANELS: Record<string, [string, string, number, number]> = {
  t: ['1/13', '1/1/3/4', -1, -1],
  mp: ['1/4', '4/1/5/4', 1, 0],
  s1: ['4/6', '5/1/6/2', 1, 0],
  s2: ['6/8', '5/2/6/3', 1, 0],
  s3: ['8/10', '5/3/6/4', 1, 0],
  blue: ['10/13', '2/1/4/4', 1, 1],
};

function layout(mk: HTMLElement) {
  const hero = mk.querySelector<HTMLElement>('[data-hero]');
  if (!hero) return;
  const wide = mk.clientWidth >= 900;
  const cz = hero.querySelector<HTMLElement>('[data-cz]')!;
  const pl = hero.querySelector<HTMLElement>('[data-pl]')!;
  const pans = [...hero.querySelectorAll<HTMLElement>('[data-k]')];
  pans.forEach((el) => {
    const [col, area] = PANELS[el.dataset.k!];
    el.style.gridArea = '';
    el.style.gridColumn = '';
    el.style.gridRow = '';
    if (wide) {
      el.style.gridRow = '1';
      el.style.gridColumn = col;
    } else el.style.gridArea = area;
  });
  cz.style.gridArea = wide ? '1/1/2/13' : '2/1/3/4';
  pl.style.gridArea = wide ? '1/4/2/13' : '1/1/4/4';
  const g = parseFloat(getComputedStyle(hero).columnGap) || 10;
  const cx = cz.offsetLeft, cy = cz.offsetTop, cw = cz.offsetWidth, ch = cz.offsetHeight;
  const L = wide ? [0, 0.62, 1, 0.4] : [0, 1, 1, 0];
  const p0: Pt = [cx + L[0] * cw, cy + L[1] * ch];
  const p1: Pt = [cx + L[2] * cw, cy + L[3] * ch];
  const dx = p1[0] - p0[0], dy = p1[1] - p0[1], len = Math.hypot(dx, dy);
  pans.forEach((el) => {
    ['--ct', '--g0', '--g1', '--g2'].forEach((p) => el.style.removeProperty(p));
    el.style.clipPath = '';
    const s = PANELS[el.dataset.k!][wide ? 2 : 3];
    if (!s) return;
    const x = el.offsetLeft, y = el.offsetTop, w = el.offsetWidth, h = el.offsetHeight;
    const P = clipHalf(
      [[0, 0], [w, 0], [w, h], [0, h]],
      (p) => s * ((dx * (p[1] + y - p0[1]) - dy * (p[0] + x - p0[0])) / len) - g / 2,
    );
    el.style.clipPath = `path("${roundPoly(P, 16)}")`;
    /* the line's height across the panel, with half the gap off it */
    const off = ((g / 2) * len) / Math.abs(dx);
    const lineY = (X: number) => p0[1] + ((X + x - p0[0]) * dy) / dx - y;
    let ct = 0, g0 = h, g2 = 0;
    for (let i = 0; i <= 14; i++) {
      const X = (w * i) / 14;
      if (s === 1) {
        const top = Math.min(h, Math.max(0, lineY(X) + off));
        ct = Math.max(ct, X <= 420 ? top : 0);
        g0 = Math.min(g0, top);
        g2 = h;
      } else {
        g0 = 0;
        g2 = Math.max(g2, Math.max(0, lineY(X) - off));
      }
    }
    if (s === 1) el.style.setProperty('--ct', `${ct}px`);
    /* the blue sheen spans the block's own visible shape, top to foot */
    el.style.setProperty('--g0', `${g0}px`);
    el.style.setProperty('--g1', `${g0 + 0.45 * (g2 - g0)}px`);
    el.style.setProperty('--g2', `${g2}px`);
  });
  /* the keycap fits the room left in its panel */
  const mp = hero.querySelector<HTMLElement>('[data-k="mp"]');
  if (mp && wide) {
    const top = parseFloat(mp.style.getPropertyValue('--ct')) || 0;
    const pad = parseFloat(getComputedStyle(mp).paddingBottom);
    mp.style.setProperty('--mw', `${Math.max(72, Math.min(170, mp.offsetHeight - top - 2 * pad, mp.offsetWidth - 2 * pad))}px`);
  } else mp?.style.removeProperty('--mw');
}

/* ---------- the fall (Matter.js), after the 4 Dec mock ---------- */
function useCover(ref: React.RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const mk = ref.current;
    if (!mk) return;
    const hero = mk.querySelector<HTMLElement>('[data-hero]')!;
    const st = mk.querySelector<HTMLElement>('[data-pl]')!;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    const fine = matchMedia('(pointer: fine)');
    /* the falling parts are pictures of parts: out of the tab order and hidden from readers (the stage is aria-hidden) */
    st.querySelectorAll<HTMLElement>('a, button, input, select, textarea, [tabindex]').forEach((el) => (el.tabIndex = -1));
    let stop = () => {};
    let gone = false;
    const play = () => {
      stop();
      /* taken off the page, or hidden: every size reads 0, and Matter throws on a body with no size */
      if (gone || !mk.clientWidth) return;
      layout(mk);
      hero.removeAttribute('data-play');
      void hero.offsetWidth;
      if (!reduce.matches) hero.setAttribute('data-play', '');
      const cw = mk.clientWidth;
      const size = cw >= 1200 ? 'w' : cw >= 900 ? 'm' : cw > 400 ? 'n' : 'xs';
      const order = dropOrder(size);
      const all = [...st.querySelectorAll<HTMLElement>('[data-part]')];
      all.forEach((el) => {
        el.removeAttribute('data-in');
        el.style.transform = '';
        el.style.display = order.includes(el.dataset.part!) ? '' : 'none';
      });
      const els = order.map((k) => all.find((el) => el.dataset.part === k)!).filter(Boolean);
      const W = st.clientWidth, H = st.clientHeight, pad = 12;
      const rows: HTMLElement[][] = [[]];
      let used = 0;
      els.forEach((el) => {
        const ew = el.offsetWidth;
        if (used + ew + 10 > W - 2 * pad && rows[rows.length - 1].length) {
          rows.push([]);
          used = 0;
        }
        rows[rows.length - 1].push(el);
        used += ew + 10;
      });
      const slot = new Map<HTMLElement, { x: number; row: number }>();
      rows.forEach((r, ri) => {
        const sum = r.reduce((a, e) => a + e.offsetWidth, 0);
        const gap = Math.max(8, (W - 2 * pad - sum) / (r.length + 1));
        let x = pad + gap;
        r.forEach((el) => {
          slot.set(el, { x, row: ri });
          x += el.offsetWidth + gap;
        });
      });
      if (reduce.matches) {
        /* everything in place, no motion */
        let y = H - pad;
        rows.forEach((r) => {
          const rh = Math.max(...r.map((e) => e.offsetHeight));
          r.forEach((el) => {
            el.style.transform = `translate(${slot.get(el)!.x}px, ${y - el.offsetHeight}px)`;
            el.setAttribute('data-in', '');
          });
          y -= rh + 8;
        });
        stop = () => {};
        return;
      }
      const { Engine, Runner, Bodies, Composite, Mouse, MouseConstraint, Body } = Matter;
      const T = 80;
      const engine = Engine.create({ gravity: { x: 0, y: 1.1, scale: 0.001 } });
      Composite.add(engine.world, [
        Bodies.rectangle(W / 2, H + T / 2, W * 3, T, { isStatic: true }),
        Bodies.rectangle(-T / 2, 0, T, H * 4, { isStatic: true }),
        Bodies.rectangle(W + T / 2, 0, T, H * 4, { isStatic: true }),
      ]);
      const pairs: [HTMLElement, Matter.Body, number, number][] = [];
      const timers = els.map((el, i) => {
        const ew = el.offsetWidth, eh = el.offsetHeight, s = slot.get(el)!;
        return window.setTimeout(() => {
          const b = Bodies.rectangle(s.x + ew / 2, -eh - 20 - s.row * 60, ew, eh, {
            chamfer: { radius: Math.min(16, eh / 2) },
            restitution: 0.12,
            friction: 0.7,
            frictionAir: 0.014,
            angle: (((i * 0.37) % 1) - 0.5) * 0.5,
            density: 0.002,
          });
          Composite.add(engine.world, b);
          pairs.push([el, b, ew, eh]);
          el.setAttribute('data-in', '');
        }, 1000 + 130 * i);
      });
      let mouse: Matter.Mouse | null = null;
      if (fine.matches) {
        mouse = Mouse.create(st);
        const m = mouse as unknown as Record<string, EventListener>;
        /* the page keeps its wheel and touch scrolling */
        ['wheel', 'mousewheel', 'DOMMouseScroll'].forEach((t) => st.removeEventListener(t, m.mousewheel));
        st.removeEventListener('touchstart', m.mousedown);
        st.removeEventListener('touchmove', m.mousemove);
        st.removeEventListener('touchend', m.mouseup);
        Composite.add(engine.world, MouseConstraint.create(engine, { mouse, constraint: { stiffness: 0.2, render: { visible: false } } as Matter.IConstraintDefinition }));
      }
      const runner = Runner.create();
      Runner.run(runner, engine);
      let raf = 0;
      const tick = () => {
        for (const [el, b, ew, eh] of pairs) {
          if (b.position.y > H + 400 || b.position.x < -200 || b.position.x > W + 200) {
            Body.setPosition(b, { x: W / 2, y: -eh });
            Body.setVelocity(b, { x: 0, y: 0 });
          }
          el.style.transform = `translate(${b.position.x - ew / 2}px, ${b.position.y - eh / 2}px) rotate(${b.angle}rad)`;
        }
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
      stop = () => {
        timers.forEach(clearTimeout);
        cancelAnimationFrame(raf);
        Runner.stop(runner);
        if (mouse) {
          const m = mouse as unknown as Record<string, EventListener>;
          st.removeEventListener('mousemove', m.mousemove);
          st.removeEventListener('mousedown', m.mousedown);
          st.removeEventListener('mouseup', m.mouseup);
        }
        Composite.clear(engine.world, false);
        Engine.clear(engine);
        stop = () => {};
      };
    };
    /* plays when the sheet comes into view, again each time it comes back */
    let seen = false;
    const io = new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          if (e.isIntersecting && !seen) {
            seen = true;
            play();
          } else if (!e.isIntersecting) {
            seen = false;
            stop();
          }
        }),
      { threshold: 0.05 },
    );
    io.observe(mk);
    let lastW = mk.clientWidth, t = 0;
    const ro = new ResizeObserver(() => {
      clearTimeout(t);
      t = window.setTimeout(() => {
        const big = Math.abs(mk.clientWidth - lastW) > 40;
        lastW = mk.clientWidth;
        if (big && seen) play();
        else layout(mk);
      }, 250);
    });
    ro.observe(mk);
    /* the fonts can land after this copy is gone: Storybook draws the page twice on its plain address */
    document.fonts?.ready.then(() => {
      if (gone) return;
      if (seen) play();
      else layout(mk);
    });
    return () => {
      gone = true;
      io.disconnect();
      ro.disconnect();
      clearTimeout(t);
      stop();
    };
  }, [ref]);
}

const Top = (props: React.AnchorHTMLAttributes<HTMLAnchorElement>) => <a {...props} target="_top" />;

export function WelcomeCover() {
  useChipTheme();
  const dark = useDark();
  const ref = useRef<HTMLDivElement>(null);
  useCover(ref);
  const PARTS_EL: Record<string, React.ReactNode> = {
    btn: <Button variant="primary" onClick={() => {}}>Press me</Button>,
    card: (
      <span className={styles.card}>
        <Card>
          <p className={styles.cardTitle}>Publish the button</p>
          <p className={styles.cardSub}>Needs you · one part changed</p>
          <span className={styles.cardActs}>
            <Button variant="secondary" onClick={() => {}}>Skip</Button>
            <Button variant="primary" onClick={() => {}}>Yes</Button>
          </span>
        </Card>
      </span>
    ),
    toggle: <SegmentedControl label="Dark mode" options={[{ value: 'off', label: 'Light' }, { value: 'on', label: 'Dark' }]} value={dark ? 'on' : 'off'} onChange={(v) => setTheme(v === 'on' ? 'chip-dark' : 'chip-light')} />,
    aaa: <Tag tone="info" variant="solid">Passes AAA</Tag>,
    kbd: <Kbd keys={['⌘', 'K']} />,
    avatar: <Avatar name="Elleta McDaniel" size="md" />,
    ring: <ProgressRing value={5} total={8} size="md" showCount={false} label="5 of 8 checks pass" />,
  };
  return (
    <div className={styles.mk} ref={ref}>
      <div className={styles.bez}>
        <div className={styles.sheet}>
          <div className={`${styles.pn} ${styles.bar}`} style={{ '--i': 0 } as React.CSSProperties}>
            <nav aria-label="BELLA">
              <Top href={docsHref(DOCS)}>Docs</Top>
              <Top href={docsHref(TOKENS)}>Tokens</Top>
              <Top href={docsHref(PARTS)}>Parts</Top>
            </nav>
            <span className={styles.lab}><span>Welcome</span></span>
          </div>
          <div className={styles.hero} data-hero>
            <div className={styles.cz} data-cz />
            <div className={`${styles.pn} ${styles.t}`} data-k="t" style={{ '--i': 1 } as React.CSSProperties}>
              <p className={styles.kick}><span className={styles.num}>01</span><span>Start here</span></p>
              <h1 className={styles.ttl}>
                <span>By rule<i aria-hidden="true">.</i></span>
                <span className={styles.l2}>The design system behind CHIP.</span>
              </h1>
              <p className={styles.lede}>Tokens, parts and the docs that explain them, readable by people and agents.</p>
              <div className={styles.acts}>
                <Top className={styles.gho} href={docsHref(TOKENS)}>Read the tokens</Top>
              </div>
            </div>
            <div className={`${styles.pn} ${styles.mp}`} data-k="mp" style={{ '--i': 2 } as React.CSSProperties}>
              <div className={styles.mark}>{KEYCAP}</div>
            </div>
            {[['Tokens', TOKENS], ['Parts', PARTS], ['Docs', DOCS]].map(([s, id], i) => (
              <Top key={s} className={`${styles.pn} ${styles.sec}`} data-k={`s${i + 1}`} href={docsHref(id)} style={{ '--i': 3 + i } as React.CSSProperties}>
                <span className={styles.num}>0{i + 1}</span>
                <span>{s}</span>
              </Top>
            ))}
            <Top className={`${styles.pn} ${styles.blue}`} data-k="blue" href={docsHref(PARTS)} style={{ '--i': 6 } as React.CSSProperties}>
              <span>Browse the parts</span>
              <span aria-hidden="true">↗</span>
            </Top>
            <div className={styles.pl} data-pl aria-hidden="true">
              {Object.entries(PARTS_EL).map(([k, el]) => (
                <div key={k} className={styles.p} data-part={k}>{el}</div>
              ))}
              {MARKS.map((m, i) => (
                <div key={`m${i}`} className={styles.p} data-part={`m${i}`}>{m}</div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* The system map has its own page under Start here (25 Dec 2026), so the Welcome is only the welcome.
 * The map shows how the pieces connect, not how they are, so no step carries a state. */
const MAP: SystemMapProps = {
  title: 'How it all fits together',
  tag: 'System map',
  line: 'Pick a shape to see what moves to and from it.',
  top: {
    id: 'builder',
    label: 'The builder and its rails',
    steps: [
      { id: 'rules', name: 'Rules', tag: 'CLAUDE.md', row: 1, col: 1 },
      { id: 'hooks', name: 'Hooks', tag: 'Automatic steps', row: 2, col: 1 },
      { id: 'maker', name: 'Builder', tag: 'A session', row: 2, col: 2 },
      { id: 'gate', name: 'Gate', tag: 'Check before saving', row: 2, col: 3 },
    ],
  },
  foot: [
    { id: 'design', label: 'Where you design', steps: [{ id: 'figma', name: 'Figma', tag: 'Variables, parts', row: 1 }] },
    { id: 'system', label: 'Your system', steps: [{ id: 'bella', name: 'BELLA', tag: 'Tokens, parts, docs', mark: 'bella', row: 1 }] },
    { id: 'shows', label: 'Where it shows', steps: [{ id: 'chip', name: 'CHIP', tag: 'Your app', mark: 'chip', row: 1 }] },
  ],
  links: [
    { from: 'rules', to: 'maker', label: 'how to work', kind: 'given', leave: 'r.5', arrive: 'l.2', bends: [{ turn: 0.88 }] },
    { from: 'hooks', to: 'maker', label: 'can’t skip', kind: 'checks', leave: 'r.5', arrive: 'l.5' },
    { from: 'maker', to: 'gate', label: 'before saving', kind: 'work', leave: 'r.5', arrive: 'l.5' },
    { from: 'figma', to: 'bella', label: 'tokens', kind: 'facts', leave: 'r.5', arrive: 'l.5', labelAt: 'inside' },
    { from: 'bella', to: 'chip', label: 'builds', kind: 'facts', leave: 'r.5', arrive: 'l.5', labelAt: 'inside' },
  ],
  kinds: { facts: 'The system’s facts', given: 'What the builder is given', work: 'The builder’s work', checks: 'Checks and proof' },
  detail: { title: 'Pick a shape', blocks: [{ text: 'Each shape is one piece of the setup. The lines are what moves between them.' }] },
};

/* The light switch, with its words, at the top right of the System map page (18 Dec 2026): the first
 * thing on the page, so the two modes are easy to find; one switch, not one per block. */
function LightSwitch() {
  const dark = useDark();
  const flip = () => setTheme(dark ? 'chip-light' : 'chip-dark');
  return (
    <button className={styles.swWrap} type="button" role="switch" aria-checked={dark} aria-label={`${dark ? 'Lights up' : 'Lights down'}: dark mode`} onClick={flip}>
      <span className={styles.swWords} aria-hidden="true">{dark ? 'Lights up' : 'Lights down'}</span>
      <span className={styles.sw} data-on={dark ? 'true' : 'false'}>{ROCKER}</span>
    </button>
  );
}

/* the picked shape's panel, read from the map's own steps and lines so the two never disagree */
const STEPS = [...MAP.top.steps, ...MAP.foot.flatMap((g) => g.steps)];
const nameOf = (id: string) => STEPS.find((s) => s.id === id)?.name ?? id;
function detailFor(id: string | null): SystemMapProps['detail'] {
  const step = STEPS.find((s) => s.id === id);
  if (!step) return MAP.detail;
  const comes = MAP.links.filter((l) => l.to === id).map((l) => `From ${nameOf(l.from)}: ${l.label}`);
  const goes = MAP.links.filter((l) => l.from === id).map((l) => `To ${nameOf(l.to)}: ${l.label}`);
  return {
    title: step.name,
    blocks: [
      ...(step.tag ? [{ label: 'What it is', text: step.tag }] : []),
      ...(comes.length ? [{ label: 'What comes in', text: comes.join('. ') }] : []),
      ...(goes.length ? [{ label: 'What goes out', text: goes.join('. ') }] : []),
    ],
  };
}

export function SystemMapPage() {
  useChipTheme();
  const [id, setId] = useState<string | null>(null);
  return (
    <>
      <div className={styles.tools}>
        <LightSwitch />
      </div>
      <SystemMap {...MAP} detail={detailFor(id)} selected={id} onSelect={setId} />
    </>
  );
}

/* The CHIP file covers from the research (7 Dec, cover pick B), already made: each opens its
 * part of the docs. They sit straight on the page, one level, never boxed (18 Dec 2026). */
const COVERS = [
  { src: 'brand/covers/foundations.png', id: TOKENS, alt: 'Foundations, BELLA design system: colour, type, space, radius, border and elevation' },
  { src: 'brand/covers/components.png', id: PARTS, alt: 'Components, BELLA design system: every BELLA part with specimens, usage, anatomy and accessibility' },
  { src: 'brand/covers/docskit.png', id: DOCS, alt: 'Docs Kit, BELLA design system: covers, headers, page cards and the component page template' },
];

export function WelcomeCovers() {
  return (
    <nav className={styles.covers} aria-label="Where to go next">
      {COVERS.map((c) => (
        <Top key={c.id} className={styles.cover} href={docsHref(c.id)}>
          <img src={c.src} alt={c.alt} width={960} height={540} loading="lazy" />
        </Top>
      ))}
    </nav>
  );
}
