import React, { useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from 'react';
import SegmentedControl from '../SegmentedControl/SegmentedControl';
import Pin from '../Pin/Pin';
import PinLabel from '../PinLabel/PinLabel';
import Leader from '../Leader/Leader';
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
}

/** The piece picked beside a plain stage, outlined on the part with its tag (CHIP Components right panel, her yes 26 Nov
 * 2026: the picked row outlines its piece, with its name, value and token). Its box is in the same pixels as a marker:
 * the specimen's own, from the stage's centre (x / y its centre), multiplied by `scale` on the stage. */
export interface StageOutline {
  x: number;
  y: number;
  width: number;
  height: number;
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
  /** Plain stage: a short readout in its bottom-right corner, 16 in, in the number face ("200%", the zoom shown). */
  readout?: ReactNode;
  /** Plain stage: a few small tools in its top-right corner, 16 in (a phone's light or dark and Fit on the stage itself:
   * CHIP Components, her pick A, 25 Nov 2026). */
  tools?: ReactNode;
  /** Plain stage: tint (default) is the tinted ground; card is the white card, its edge, corner and resting shadow as Card's
   * (CHIP Components, the right-panel mock her yes 26 Nov 2026: the part on a white card). */
  surface?: 'tint' | 'card';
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
function markerRoom(markers: StageMarker[], scale: number, corners: 'none' | 'text' | 'tools' = 'none', outline?: StageOutline | null) {
  // the outline's tag (32 tall, on its top edge or under its bottom one) is kept clear of the corners like a mark (1 Dec
  // 2026: at 320 it covered the caption)
  const tag = outline ? (outline.tag === 'bottom' ? (outline.y + outline.height / 2) * scale : -(outline.y - outline.height / 2) * scale) + 34 : 0;
  const reach = Math.max(tag, ...markers.map((m) => Math.max(Math.abs(m.y * scale), m.chipY != null ? Math.abs(m.chipY) : 0)));
  // a caption or readout in a corner (24 tall, 16 in) keeps the marks clear of it, 32 more above and below the centre
  // alike; tools in a corner (44 tall) 24 more again
  const extra = corners === 'tools' ? ' + var(--spacing-32) * 2 + var(--spacing-24) * 2' : corners === 'text' ? ' + var(--spacing-32) * 2' : '';
  return `calc(${2 * reach}px + var(--spacing-32) * 2${extra})`;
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
              {chip ? null : (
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

export default function Stage({
  grid = 'dots',
  children,
  label,
  caption,
  outline,
  readout,
  tools,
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
  leaderVariant,
  leaderDraw,
  className,
  style,
}: StageProps) {
  const events = { onSelect, activeId, onActiveChange };
  const viewport = useRef<HTMLDivElement>(null);
  const plain = useRef<HTMLDivElement>(null);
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

  const cls = [styles.stage, grid === 'dots' ? styles.dots : '', surface === 'card' && frameWidth == null ? styles.card : '', className].filter(Boolean).join(' ');

  if (frameWidth == null) {
    return (
      <div ref={plain} className={cls} style={style} role={label ? 'group' : undefined} aria-label={label} data-bella-component="stage">
        {caption != null ? <p className={styles.caption}>{caption}</p> : null}
        {tools != null ? <div className={styles.tools}>{tools}</div> : null}
        <div className={styles.content} style={markers?.length ? { minBlockSize: markerRoom(markers, contentScale, tools != null ? 'tools' : caption != null || readout != null ? 'text' : 'none', outline) } : undefined}>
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
          {markers?.length ? (
            <>
              <div className={styles.origin}>
                <Markers markers={markers} scale={contentScale} {...events} />
              </div>
              <Leaders markers={markers} variant={leaderVariant} draw={leaderDraw} />
            </>
          ) : null}
        </div>
        {readout != null ? <p className={styles.readout}>{readout}</p> : null}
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
