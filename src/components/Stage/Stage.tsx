import React, { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode, type RefObject } from 'react';
import SegmentedControl from '../SegmentedControl/SegmentedControl';
import Pin from '../Pin/Pin';
import PinLabel from '../PinLabel/PinLabel';
import Leader from '../Leader/Leader';
import SizeTag from '../SizeTag/SizeTag';
import AnatomyHighlight from '../AnatomyHighlight/AnatomyHighlight';
import styles from './Stage.module.css';

export interface StageMarker {
  id: string;
  /** The point on the part the annotation explains, on the part's nearest edge (the leader's dot
   * lands here). With frameWidth: frame pixels (design size). Without: the specimen's own pixels
   * from the stage's centre, multiplied by `scale`, so the marks stay on a centred specimen. */
  x: number;
  y: number;
  /** The number, in her light red pin (Pin tone red, solid, ink number). */
  label?: ReactNode;
  /** "part · value" in the Pin label chip ("Plate · #63b4e8"). With it, a neutral solid Leader runs
   * from the chip to x / y: straight when level, else one curved bend. Missing = a numbered pin at
   * x / y (Mark up). */
  part?: ReactNode;
  /** The chip's edge nearest the part (its middle for chipY). With frameWidth: frame pixels. Without:
   * stage pixels from the centre, not scaled (chips stay at reading size).
   * Left of the point, the chip ends there; right of it, it starts there. */
  chipX?: number;
  chipY?: number;
  /** The part whose card is open: a 2px ink edge on its chip and a 2px ink leader. */
  selected?: boolean;
  /** With chipX / chipY: the chip is the numbered pin alone, standing off the part with its leader to x / y, and the name
   * (part) goes to its accessible name and the leader's (a phone stage with its names in a legend under it: CHIP
   * Components, her pick A, 25 Nov 2026). */
  pinOnly?: boolean;
  /** A plain dot on the point itself, no number and no chip (CHIP Components, the layout she picked 18 Dec 2026): it pulses
   * until one is selected, and the open bubble joins the selected dot with its line. */
  dot?: boolean;
}

/** The piece picked beside a plain stage, outlined on the part with its tag (CHIP Components right panel, her yes 26 Nov
 * 2026: the picked row outlines its piece, with its name, value and token). Its box is in the same pixels as a marker:
 * the specimen's own, from the stage's centre (x / y its centre), multiplied by `scale` on the stage. */
export interface StageOutline {
  x: number;
  y: number;
  width: number;
  height: number;
  /** No tag drawn: the open bubble says it (the label stays for a screen reader). */
  hideTag?: boolean;
  /** The tag on the outline's top edge: "Focus ring · 4px · border/focus · 5.8:1". */
  label: ReactNode;
  shape?: 'square' | 'round';
  /** Where the tag sits: on the top edge (default) or under the bottom edge, when a label chip stands above the piece. */
  tag?: 'top' | 'bottom';
  /** selection (default), or pink for a touch target (AnatomyHighlight's tone; CHIP's touch target view, 1 Dec 2026). */
  tone?: 'selection' | 'pink';
  /** A dashed square of this size centred inside (the 44 by 44 minimum of a touch target), in the part's own pixels. */
  minimum?: { width: number; height: number };
  /** The tag no wider than the piece, wrapping on a narrow stage. */
  fitTag?: boolean;
}

/** The help behind one number: a small white card with the piece's name and its measured value, joined to its number by a
 * thin pink line (CHIP Components, her 22 Nov studio mock, built 17 Dec 2026). */
export interface StageBubble {
  /** The marker it belongs to. */
  id: string;
  /** "4 · Label". */
  title: ReactNode;
  /** "16px · contrast 7.1:1, measured". */
  children: ReactNode;
  /** The value beside the title, in the number face ("5.80:1", "44 tall"). */
  value?: ReactNode;
  /** What the piece is, drawn as a small round picture before the title: a focus ring, a touch target, words, or a fill. With
   * it the card is the wider one of the 18 Dec 2026 board. */
  kind?: 'ring' | 'target' | 'text' | 'fill';
}

/** A touch target drawn on the part as the Docs Kit draws it: a pink bracket at its left as tall as the target with the height
 * beside it, and the whole size in a pink tag under it. In the same pixels as a marker (x / y its centre). */
export interface StageMeasure {
  x: number;
  y: number;
  width: number;
  height: number;
  /** The target reaches past what is drawn: the whole target shows as a pink plate behind the part. */
  plate?: boolean;
  /** Off where the part leaves no room at its left (a wide part on a phone); the tag still says both sizes. */
  bracket?: boolean;
}

const KIND_GLYPH = {
  ring: <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="2" />,
  target: <path d="M2 5V2h3M11 2h3v3M14 11v3h-3M5 14H2v-3" fill="none" stroke="currentColor" strokeWidth="2" />,
  text: <path d="M3 13 8 3l5 10M5 9.5h6" fill="none" stroke="currentColor" strokeWidth="2" />,
  fill: <rect x="2" y="2" width="12" height="12" rx="3" fill="currentColor" />,
};

export interface StageProps {
  /** Figma "grid". dots: a 2px dot every 24, centred 16 in from the corner. none: the plain tinted surface. */
  grid?: 'dots' | 'none';
  /** Figma "Content" (slot): what stands on the stage, centred, 16 apart. With frameWidth, it is the page drawn inside the frame. */
  children?: ReactNode;
  /** Names the stage when its content needs a group name ("Button on the stage"). */
  label?: string;
  /** Plain stage: a one-line caption in its top-left corner, 16 in, saying what is shown ("Primary · md · rest"; CHIP
   * Components, the right-panel mock her yes 26 Nov 2026). Text only; it stays at reading size whatever the scale. */
  caption?: ReactNode;
  /** Plain stage: one picked piece outlined in the selection blue with its tag (AnatomyHighlight tone=selection). */
  outline?: StageOutline | null;
  /** Plain stage: a touch target measured on the part (the Docs Kit's annotation). */
  measure?: StageMeasure | null;
  /** Plain stage: a short readout in its bottom-right corner, 16 in, in the number face ("200%", the zoom shown). */
  readout?: ReactNode;
  /** Plain stage: a few small tools in its top-right corner, 16 in (a phone's light or dark and Fit on the stage itself:
   * CHIP Components, her pick A, 25 Nov 2026). */
  tools?: ReactNode;
  /** Where the tools sit: the top-right corner (default), or start: a column at the left edge, centred on the stage's height (the board of 18 Dec 2026). */
  toolsAt?: 'corner' | 'start';
  /** Plain stage: tint (default) is the tinted ground; card is the white card, its edge, corner and resting shadow as Card's
   * (CHIP Components, the right-panel mock her yes 26 Nov 2026: the part on a white card). plain is the same white with no
   * edge and no shadow, for a stage inside a soft Card (the board of 18 Dec 2026). */
  surface?: 'tint' | 'card' | 'plain';
  /** Plain stage: a pinch (two fingers on a touch screen, or a trackpad pinch, which the browser sends as Ctrl + scroll)
   * reports how much it zoomed since the last report (1.1 = 10% bigger), so the page can set the stage's scale. A plain
   * scroll and one finger still scroll the page (CHIP Components on a phone, her pick A: zoom by pinch and trackpad). */
  onZoomBy?: (factor: number) => void;
  /** Plain stage: shows the content at this size (2 = her "Shown at 2x"). The content takes its
   * scaled room, pins follow it; chips stay at reading size. */
  scale?: number;

  /* ---- Playground frame (beyond published Figma; waits on her decision card, 19 Nov) ---- */
  /** Design width of a page shown on the stage (1440, 1024, 768, 375). Turns on the frame, its size row and zoom. */
  frameWidth?: number;
  /** Design height of the frame. Missing = the content's own height. */
  frameHeight?: number;
  /** fit: scale the frame down to the stage width (never up). actual: 100%; a wider frame scrolls sideways inside the stage. */
  zoom?: 'fit' | 'actual';
  /** Shows the Fit / 100% control floating in the stage's top-right corner. */
  onZoomChange?: (zoom: 'fit' | 'actual') => void;
  /** Mark up: numbered Pins on the frame, in frame pixels; they scale with the frame. */
  markers?: StageMarker[];
  /** Scrolls the frame's content up by this many frame pixels. */
  offsetY?: number;
  /** Mark up: a crosshair over the frame; a click reports where, in frame pixels. */
  picking?: boolean;
  /** Called with the picked point, in frame pixels. */
  onPick?: (x: number, y: number) => void;

  /** The leaders' colour. neutral (default) as published; red for CHIP's anatomy (23 Nov: leaders are red). */
  leaderVariant?: 'neutral' | 'red';
  /** Draw-in of the leaders (23 Nov: they animate when you select something). none (default) draws them at once; map draws every leader in over 900ms, for a stage's first show; pick draws the selected marker's leader in over 250ms each time another part is selected. Reduced motion always draws at once. */
  leaderDraw?: 'none' | 'map' | 'pick';
  /** A click on a marker's pin or chip: opens that part (its card). Makes pins and chips buttons. */
  onSelect?: (id: string) => void;
  /** Plain stage: the open speech bubble, beside its marker's number, where it covers the least of the part and the other
   * numbers. Missing or null: none open. */
  bubble?: StageBubble | null;
  /** Escape was pressed while the bubble is open: close it. */
  onBubbleClose?: () => void;
  /** The marker lit from outside (its row in the anatomy list is hovered or focused). */
  activeId?: string | null;
  /** Hover or focus on a pin or chip starts (its id) or ends (null): light its row in the list. */
  onActiveChange?: (id: string | null) => void;

  className?: string;
  style?: CSSProperties;
}

const ZOOM_OPTIONS = [
  { value: 'fit', label: 'Fit' },
  { value: 'actual', label: '100%' },
];

/**
 * A stage for specimens: a tinted surface with an optional dot grid and a
 * content slot. Doc stages and diagrams. With frameWidth it also holds a
 * page at its design width, scaled to fit or at 100%, for the Playground.
 */
/* Annotations on the stage (decided 20 Nov; CHIP
   Components, read 21 Nov): each part gets a Pin label chip in her light red with its numbered
   pin ("part · value"), right-aligned in a column beside the part, and a neutral solid Leader
   from the chip to a dot on the part's nearest edge, straight when level, else one curved bend.
   Never status-coloured dots: pass or finding lives in the part card. */
/* Plain stage: tall enough that every pin and chip, measured from the centre, sits inside with
   a 32 margin (the chip column often runs taller than the part). */
function markerRoom(markers: StageMarker[], scale: number, corners: 'none' | 'text' | 'tools' = 'none', outline?: StageOutline | null, bubbles = false, above = false) {
  // the outline's tag (32 tall, on its top edge or under its bottom one) is kept clear of the corners like a mark (1 Dec
  // 2026: at 320 it covered the caption)
  const tag = outline && !outline.hideTag ? (outline.tag === 'bottom' ? (outline.y + outline.height / 2) * scale : -(outline.y - outline.height / 2) * scale) + 34 : 0;
  const reach = Math.max(tag, ...markers.map((m) => Math.max(Math.abs(m.y * scale), m.chipY != null ? Math.abs(m.chipY) : 0)));
  // a caption or readout in a corner (24 tall, 16 in) keeps the marks clear of it, 32 more above and below the centre
  // alike; tools in a corner (44 tall) 24 more again
  const extra = corners === 'tools' ? ' + var(--spacing-32) * 2 + var(--spacing-24) * 2' : corners === 'text' ? ' + var(--spacing-32) * 2' : '';
  // numbers with a bubble to open: room above and below them for their bubble, so it covers neither the part nor a corner
  // a dot's card always stands above it, and the content is centred, so the same room opens below
  // on the plain surface the room opens above only (the scroller's), so the stage stays short
  const help = !bubbles || above ? '' : markers.some((m) => m.dot) ? ' + var(--spacing-64) * 5' : ' + var(--spacing-48) * 3';
  return `calc(${2 * reach}px + var(--spacing-32) * 2${extra}${help})`;
}

/* An SVG with no size draws nothing, so leaders live on the full stage (or frame), not the centre origin. */
interface MarkerEvents {
  onSelect?: (id: string) => void;
  activeId?: string | null;
  onActiveChange?: (id: string | null) => void;
}

function Leaders({ markers, variant = 'neutral', draw = 'none' }: { markers: StageMarker[]; variant?: 'neutral' | 'red'; draw?: 'none' | 'map' | 'pick' }) {
  return (
    <>
      {markers.filter(hasChip).map((m) => (
        <Leader
          key={m.id}
          from={`[data-stage-chip="${m.id}"]`}
          to={`[data-stage-pin="${m.id}"]`}
          label={`${m.label != null ? `Pin ${m.label}` : 'The label'} points to ${typeof m.part === 'string' ? m.part : 'the part'}`}
          variant={variant}
          lineStyle="solid"
          end="dot"
          selected={m.selected}
          draw={draw === 'pick' && !m.selected ? 'none' : draw}
        />
      ))}
    </>
  );
}

function hasChip(m: StageMarker) {
  return m.part != null && m.chipX != null && m.chipY != null;
}

function Markers({ markers, offsetY = 0, scale = 1, onSelect, activeId, onActiveChange }: { markers: StageMarker[]; offsetY?: number; scale?: number } & MarkerEvents) {
  return (
    <>
      {markers.map((m) => {
        const chip = hasChip(m);
        const picked = markers.some((x) => x.dot && x.selected);
        const active = activeId === m.id;
        const name = typeof m.part === 'string' ? m.part : m.label != null ? `part ${m.label}` : 'the part';
        const hover = onActiveChange
          ? {
              onPointerEnter: () => onActiveChange(m.id),
              onPointerLeave: () => onActiveChange(null),
              onFocus: () => onActiveChange(m.id),
              onBlur: () => onActiveChange(null),
            }
          : {};
        return (
          <React.Fragment key={m.id}>
            {/* with a chip, the point is where the leader's dot lands; without, the numbered pin */}
            <span data-stage-pin={m.id} className={styles.marker} style={{ insetInlineStart: m.x * scale, insetBlockStart: m.y * scale - offsetY }}>
              {chip ? null : m.dot ? (
                <button
                  type="button"
                  className={[styles.dot, m.selected ? styles.dotPicked : '', picked ? '' : styles.dotPulse].filter(Boolean).join(' ')}
                  aria-label={name}
                  aria-pressed={Boolean(m.selected)}
                  onClick={onSelect ? () => onSelect(m.id) : undefined}
                  {...hover}
                />
              ) : (
                <span className={styles.pinHover} {...hover}>
                  <Pin
                    number={m.label}
                    tone="red"
                    variant="solid"
                    active={active}
                    onClick={onSelect ? () => onSelect(m.id) : undefined}
                    ariaLabel={onSelect ? `Open ${name}` : undefined}
                  />
                </span>
              )}
            </span>
            {chip ? (
              <span
                data-stage-chip={m.id}
                className={[styles.chip, m.chipX! < m.x * scale ? styles.chipBefore : ''].filter(Boolean).join(' ')}
                style={{ insetInlineStart: m.chipX, insetBlockStart: m.chipY! - offsetY }}
              >
                {m.pinOnly ? (
                  <span className={[styles.pinHover, m.selected ? styles.pinPicked : ''].filter(Boolean).join(' ')} data-selected={m.selected || undefined} {...hover}>
                    <Pin
                      number={m.label}
                      tone="red"
                      variant="solid"
                      active={active}
                      onClick={onSelect ? () => onSelect(m.id) : undefined}
                      ariaLabel={onSelect ? `Open ${name}` : undefined}
                    />
                  </span>
                ) : (
                <PinLabel
                  tone="red"
                  number={m.label}
                  selected={m.selected}
                  active={active}
                  onClick={onSelect ? () => onSelect(m.id) : undefined}
                  onActiveChange={onActiveChange ? (on) => onActiveChange(on ? m.id : null) : undefined}
                >
                  {m.part}
                </PinLabel>
                )}
              </span>
            ) : null}
          </React.Fragment>
        );
      })}
    </>
  );
}

interface BubblePlace {
  x: number;
  y: number;
  line: { x: number; y: number; width: number; height: number };
}
type Edges = { left: number; right: number; top: number; bottom: number };
const shared = (a: Edges, b: Edges) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));

/* Where the bubble goes: above, below, right or left of its number, sliding along and stepping out until it covers nothing;
   where every place covers something, the one that covers least. Never past the stage's edge, never on its own number. */
function placeBubble(stage: HTMLElement, card: HTMLElement, id: string): BubblePlace | null {
  // a dot has no chip: the bubble joins the point itself, a little further off so its line shows
  const named = stage.querySelector(`[data-stage-chip="${CSS.escape(id)}"]`);
  const chip = named ?? stage.querySelector(`[data-stage-pin="${CSS.escape(id)}"] button`);
  if (!chip) return null;
  const own = chip.getBoundingClientRect();
  const pin = (chip.querySelector('[data-bella-component="pin"]') ?? chip).getBoundingClientRect();
  const room = stage.getBoundingClientRect();
  const w = card.offsetWidth;
  const h = card.offsetHeight;
  const px = pin.left + pin.width / 2;
  const py = pin.top + pin.height / 2;
  const box = (q: string) => [...stage.querySelectorAll(q)].map((e) => e.getBoundingClientRect());
  // what it keeps off, and how much each matters, for the card and for its thin line: the card covers the part, another
  // number or a corner only when the stage has no room at all; the line may pass behind a number
  const busy: [Edges, number, number][] = [
    ...box('[data-stage-part] [data-bella-component]').slice(0, 1).map((b): [Edges, number, number] => [b, 20, 40]),
    ...box('[data-stage-chip]').filter((b) => b.left !== own.left || b.top !== own.top).map((b): [Edges, number, number] => [b, 120, 30]),
    ...box('[data-stage-corner]').map((b): [Edges, number, number] => [b, 20, 40]),
    // the other dots: the card steps up until none is under it (Input's Label dot, 21 Dec 2026)
    ...box('[data-stage-pin] button').filter((b) => b.left !== own.left || b.top !== own.top).map((b): [Edges, number, number] => [b, 120, 0]),
  ];
  // the other numbers' leaders, as the upright line from each dot to its number's height
  for (const dot of stage.querySelectorAll<HTMLElement>('[data-stage-pin]')) {
    const of = dot.dataset.stagePin ?? '';
    const to = of === id ? null : stage.querySelector(`[data-stage-chip="${CSS.escape(of)}"]`)?.getBoundingClientRect();
    if (!to) continue;
    const d = dot.getBoundingClientRect();
    const x = d.left + d.width / 2;
    const ends = [d.top + d.height / 2, to.top + to.height / 2];
    busy.push([{ left: x - 2, right: x + 2, top: Math.min(...ends), bottom: Math.max(...ends) }, 4, 40]);
  }
  const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
  const EDGE = 4;
  let best: { cost: number; at: BubblePlace } | null = null;
  for (const gap of named ? [8, 16, 24, 32, 40, 48, 56, 64, 72, 80, 88, 96, 112, 128, 144, 160] : [24, 32, 40, 48, 56, 64, 72, 80, 96, 112, 128])
    for (const side of named ? (['top', 'bottom', 'right', 'left'] as const) : (['top'] as const))
      for (const slide of [0.5, 0.3, 0.7, 0.15, 0.85, 0.07, 0.93]) {
        const upright = side === 'top' || side === 'bottom';
        const left = upright ? clamp(px - w * slide, room.left + EDGE, room.right - EDGE - w) : side === 'right' ? own.right + gap : own.left - gap - w;
        const top = upright ? (side === 'top' ? own.top - gap - h : own.bottom + gap) : clamp(py - h * slide, room.top + EDGE, room.bottom - EDGE - h);
        const b = { left, right: left + w, top, bottom: top + h };
        const out = Math.max(0, room.left + EDGE - b.left) + Math.max(0, b.right - room.right + EDGE) + Math.max(0, room.top + EDGE - b.top) + Math.max(0, b.bottom - room.bottom + EDGE);
        // the line runs straight, so it must leave the number and land on the card
        const lands = upright ? px > b.left + 8 && px < b.right - 8 : py > b.top + 8 && py < b.bottom - 8;
        const line = upright
          ? { left: px - 1, right: px + 1, top: side === 'top' ? b.bottom : own.bottom, bottom: side === 'top' ? own.top : b.top }
          : { left: side === 'right' ? own.right : b.right, right: side === 'right' ? b.left : own.left, top: py - 1, bottom: py + 1 };
        const cost = out * 1e4 + (lands ? 0 : 1e6) + busy.reduce((t, [q, card, thin]) => t + shared(b, q) * card + shared(line, q) * thin, 0) + Math.abs(gap - (named ? 16 : 24)) + Math.abs(slide - (stage.querySelector('[data-stage-bubble-kind]') ? 0.15 : 0.5)) * 4;
        if (best && best.cost <= cost) continue;
        const at = { x: b.left - room.left, y: b.top - room.top, line: { x: line.left - room.left, y: line.top - room.top, width: line.right - line.left, height: line.bottom - line.top } };
        best = { cost, at };
      }
  return best?.at ?? null;
}

function Bubble({ stage, bubble, onClose }: { stage: RefObject<HTMLDivElement | null>; bubble: StageBubble; onClose?: () => void }) {
  const card = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState<BubblePlace | null>(null);
  const close = useRef(onClose);
  close.current = onClose;
  const place = () => {
    if (!stage.current || !card.current) return;
    const r = stage.current;
    const next = placeBubble(r, card.current, bubble.id);
    // the stage's own edge is outside the box these are placed in
    if (next) {
      next.x -= r.clientLeft;
      next.y -= r.clientTop;
      next.line.x -= r.clientLeft;
      next.line.y -= r.clientTop;
    }
    setAt((was) => (JSON.stringify(was) === JSON.stringify(next) ? was : next));
  };
  // read after every draw: the numbers move when the part, its size or its variant changes
  useLayoutEffect(place);
  useEffect(() => {
    const ro = new ResizeObserver(place);
    const el = stage.current;
    if (el) ro.observe(el);
    // a wide part scrolls inside the stage, and its numbers with it: the bubble keeps beside its own
    const moved = () => place();
    el?.addEventListener('scroll', moved, true);
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      // a menu or a drawer open over the stage takes its own Escape first (21 Dec 2026)
      const over = e.target instanceof Element ? e.target.closest('[role="menu"], dialog') : null;
      if (over && !over.contains(stage.current)) return;
      // the bubble is the top thing open: it closes, and nothing under it (a half sheet) does
      e.stopPropagation();
      close.current?.();
    };
    document.addEventListener('keydown', onKey, true);
    return () => {
      ro.disconnect();
      el?.removeEventListener('scroll', moved, true);
      document.removeEventListener('keydown', onKey, true);
    };
  }, [bubble.id]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      {at ? <span className={styles.bubbleLine} style={{ insetInlineStart: at.line.x, insetBlockStart: at.line.y, inlineSize: at.line.width, blockSize: at.line.height }} aria-hidden="true" /> : null}
      <div ref={card} className={[styles.bubble, bubble.kind ? styles.bubbleWide : ''].filter(Boolean).join(' ')} style={at ? { insetInlineStart: at.x, insetBlockStart: at.y } : { visibility: 'hidden' }} data-stage-bubble={bubble.id} data-stage-bubble-kind={bubble.kind}>
        {bubble.kind ? (
          <span className={styles.bubbleHead}>
            <span className={styles.bubbleKind} aria-hidden="true"><svg viewBox="0 0 16 16">{KIND_GLYPH[bubble.kind]}</svg></span>
            <strong>{bubble.title}</strong>
            {bubble.value != null ? <span className={styles.bubbleValue}>{bubble.value}</span> : null}
          </span>
        ) : (
          <strong>{bubble.title}</strong>
        )}
        <span>{bubble.children}</span>
      </div>
    </>
  );
}

/* A part wider than the stage (a phone, or zoomed in by hand) scrolls sideways inside it, from its middle, so the page round
   it never moves. Returns the width its content box needs, or null where the part fits and nothing scrolls. */
function useWide(scroller: RefObject<HTMLDivElement | null>, content: RefObject<HTMLDivElement | null>) {
  const [need, setNeed] = useState<number | null>(null);
  const read = () => {
    const box = content.current;
    const el = scroller.current;
    const room = el?.clientWidth;
    if (!box || !el || !room) return;
    // the part as it is with no extra room given, so it lets go once it fits again; where it was scrolled to is kept
    const left = el.scrollLeft;
    const was = box.style.minInlineSize;
    box.style.minInlineSize = '';
    const cs = getComputedStyle(box);
    const drawn = Math.max(0, ...[...box.children].filter((c) => getComputedStyle(c).position !== 'absolute').map((c) => c.getBoundingClientRect().width));
    box.style.minInlineSize = was;
    if (el.scrollLeft !== left) el.scrollLeft = left;
    setNeed(drawn > room + 1 ? Math.ceil(drawn + parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight)) : null);
  };
  // after every draw: a new size, variant or child changes the part's width
  useLayoutEffect(read);
  useLayoutEffect(() => {
    if (!scroller.current || !content.current) return;
    const ro = new ResizeObserver(read);
    ro.observe(scroller.current);
    for (const c of content.current.children) ro.observe(c);
    return () => ro.disconnect();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    const el = scroller.current;
    if (el && need != null) el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
  }, [need]); // eslint-disable-line react-hooks/exhaustive-deps
  return need;
}

export default function Stage({
  grid = 'dots',
  children,
  label,
  caption,
  outline,
  measure,
  readout,
  tools,
  toolsAt = 'corner',
  surface = 'tint',
  onZoomBy,
  scale: contentScale = 1,
  frameWidth,
  frameHeight,
  zoom = 'fit',
  onZoomChange,
  markers,
  offsetY = 0,
  picking = false,
  onPick,
  onSelect,
  activeId,
  onActiveChange,
  bubble,
  onBubbleClose,
  leaderVariant,
  leaderDraw,
  className,
  style,
}: StageProps) {
  const events = { onSelect, activeId, onActiveChange };
  const viewport = useRef<HTMLDivElement>(null);
  const plain = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const wide = useWide(scroller, content);
  const zoomBy = useRef(onZoomBy);
  zoomBy.current = onZoomBy;
  const pinchable = onZoomBy != null && frameWidth == null;

  // pinch to zoom: two fingers, or a trackpad pinch (Ctrl + wheel); the page scrolls as usual otherwise
  useLayoutEffect(() => {
    const el = plain.current;
    if (!el || !pinchable) return;
    let last = 0;
    const gap = (t: TouchList) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      zoomBy.current?.(Math.exp(-e.deltaY / 100));
    };
    const onStart = (e: TouchEvent) => {
      if (e.touches.length === 2) last = gap(e.touches);
    };
    const onMove = (e: TouchEvent) => {
      if (e.touches.length !== 2 || !last) return;
      e.preventDefault();
      const now = gap(e.touches);
      zoomBy.current?.(now / last);
      last = now;
    };
    const onEnd = (e: TouchEvent) => {
      if (e.touches.length < 2) last = 0;
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    el.addEventListener('touchstart', onStart, { passive: true });
    el.addEventListener('touchmove', onMove, { passive: false });
    el.addEventListener('touchend', onEnd);
    el.addEventListener('touchcancel', onEnd);
    return () => {
      el.removeEventListener('wheel', onWheel);
      el.removeEventListener('touchstart', onStart);
      el.removeEventListener('touchmove', onMove);
      el.removeEventListener('touchend', onEnd);
      el.removeEventListener('touchcancel', onEnd);
    };
  }, [pinchable]);
  const [room, setRoom] = useState(0);

  useLayoutEffect(() => {
    const el = viewport.current;
    if (!el || frameWidth == null) return;
    const measure = () => {
      const cs = getComputedStyle(el);
      setRoom(el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [frameWidth]);

  const cls = [styles.stage, grid === 'dots' ? styles.dots : '', surface === 'card' && frameWidth == null ? styles.card : '', surface === 'plain' && frameWidth == null ? styles.plain : '', className].filter(Boolean).join(' ');

  if (frameWidth == null) {
    return (
      <div ref={plain} className={cls} style={style} role={label ? 'group' : undefined} aria-label={label} data-bella-component="stage">
        {caption != null ? <p className={styles.caption} data-stage-corner="">{caption}</p> : null}
        {tools != null ? <div className={[styles.tools, toolsAt === 'start' ? styles.toolsStart : ''].filter(Boolean).join(' ')} data-stage-corner="">{tools}</div> : null}
        <div
          ref={scroller}
          className={[styles.scroller, wide != null ? styles.wide : '', surface === 'plain' && onBubbleClose != null && markers?.some((m) => m.dot) ? styles.bubbleAbove : '', tools != null && toolsAt === 'start' ? styles.besideTools : ''].filter(Boolean).join(' ')}
          {...(wide != null ? { tabIndex: 0, role: 'group', 'aria-label': `${label ?? 'Stage'}, scrolls sideways` } : {})}
          data-stage-scroller=""
        >
          <div ref={content} className={[styles.content, tools != null && toolsAt === 'corner' && !markers?.length ? styles.clear : ''].filter(Boolean).join(' ')} style={{ ...(markers?.length ? { minBlockSize: markerRoom(markers, contentScale, tools != null && toolsAt === 'corner' ? 'tools' : caption != null || readout != null ? 'text' : 'none', outline, onBubbleClose != null, surface === 'plain') } : null), minInlineSize: wide ?? undefined }} data-stage-content="">
            {measure?.plate ? (
              <div className={styles.origin} aria-hidden="true">
                <span className={styles.plate} style={{ insetInlineStart: (measure.x - measure.width / 2) * contentScale, insetBlockStart: (measure.y - measure.height / 2) * contentScale, inlineSize: measure.width * contentScale, blockSize: measure.height * contentScale }} />
              </div>
            ) : null}
            {contentScale !== 1 ? (
              /* zoom (not transform) so the scaled content takes its scaled room */
              <div className={styles.scaled} style={{ zoom: contentScale }}>
                {children}
              </div>
            ) : (
              children
            )}
            {outline ? (
              <div className={styles.origin}>
                <AnatomyHighlight
                  tone={outline.tone ?? 'selection'}
                  shape={outline.shape}
                  tag={outline.tag}
                  label={outline.label}
                  showTag={!outline.hideTag}
                  minimum={outline.minimum ? { width: outline.minimum.width * contentScale, height: outline.minimum.height * contentScale } : undefined}
                  fitTag={outline.fitTag}
                  style={{
                    insetInlineStart: (outline.x - outline.width / 2) * contentScale,
                    insetBlockStart: (outline.y - outline.height / 2) * contentScale,
                    inlineSize: outline.width * contentScale,
                    blockSize: outline.height * contentScale,
                  }}
                />
              </div>
            ) : null}
            {measure ? (
              <div className={styles.origin} role="img" aria-label={`Touch target ${measure.width} by ${measure.height}`} data-stage-measure="">
                {measure.bracket === false ? null : (
                  <span className={styles.bracket} style={{ insetInlineStart: (measure.x - measure.width / 2) * contentScale, insetBlockStart: (measure.y - measure.height / 2) * contentScale, blockSize: measure.height * contentScale }}>
                    <span className={styles.bracketValue}>{measure.height}</span>
                  </span>
                )}
                <span className={styles.measureTag} style={{ insetInlineStart: measure.x * contentScale, insetBlockStart: (measure.y + measure.height / 2) * contentScale }}>
                  <SizeTag tone="pink">{`${measure.width} × ${measure.height}`}</SizeTag>
                </span>
              </div>
            ) : null}
            {markers?.length ? (
              <>
                <div className={styles.origin}>
                  <Markers markers={markers} scale={contentScale} {...events} />
                </div>
                <Leaders markers={markers} variant={leaderVariant} draw={leaderDraw} />
              </>
            ) : null}
          </div>
        </div>
        {readout != null ? <p className={styles.readout} data-stage-corner="">{readout}</p> : null}
        {/* always there, so a screen reader hears the bubble open */}
        {onBubbleClose ? <div role="status">{bubble ? <Bubble stage={plain} bubble={bubble} onClose={onBubbleClose} /> : null}</div> : null}
      </div>
    );
  }

  const scale = zoom === 'fit' && room > 0 ? Math.min(1, room / frameWidth) : 1;
  const shown = Math.round(scale * 100);

  function pick(e: MouseEvent<HTMLDivElement>) {
    if (!onPick) return;
    const r = e.currentTarget.getBoundingClientRect();
    onPick(Math.round((e.clientX - r.left) / scale), Math.round((e.clientY - r.top) / scale + offsetY));
  }

  return (
    <div className={cls} style={style} role="group" aria-label={label ?? `${frameWidth} wide, shown at ${shown}%`} data-bella-component="stage">
      {onZoomChange ? (
        <div className={styles.zoom}>
          <SegmentedControl label="Zoom" options={ZOOM_OPTIONS} value={zoom} onChange={(v) => onZoomChange(v as 'fit' | 'actual')} />
        </div>
      ) : null}
      <div ref={viewport} className={styles.viewport}>
        <p className={styles.size}>
          {frameWidth} wide · shown at {shown}%
        </p>
        {/* zoom (not transform) so the scaled frame takes its scaled room in the layout */}
        <div className={styles.frameBox}>
          <div className={styles.frame} style={{ inlineSize: frameWidth, blockSize: frameHeight, zoom: scale }}>
            <div className={styles.page} style={offsetY ? { transform: `translateY(${-offsetY}px)` } : undefined}>
              {children}
            </div>
            {markers?.length ? (
              <>
                <Markers markers={markers} offsetY={offsetY} {...events} />
                <Leaders markers={markers} variant={leaderVariant} draw={leaderDraw} />
              </>
            ) : null}
            {picking ? <div className={styles.picker} onClick={pick} aria-hidden="true" /> : null}
          </div>
        </div>
      </div>
    </div>
  );
}
