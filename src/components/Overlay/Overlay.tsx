import React, {
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import Leader from "../Leader/Leader";
import SizeTag from "../SizeTag/SizeTag";
import styles from "./Overlay.module.css";

/*
 * Overlay: the accessibility overlay of BELLA's Docs Kit, as one recipe in code (prototype 2 Dec 2026; A, always
 * shown, picked 4 Dec; used by CHIP's Components page since 17 Dec). It lays annotations over a real part: a pink note with a
 * dotted leader to a dot on the thing it names, a soft pink band for a target, a bracket with the measured size, and a
 * measured check (contrast, ring, name). Every number on it is read from the part in the browser, never typed.
 *
 * Built from SizeTag (the note) and Leader (the dotted line with its dot). New here: the band and the bracket, which
 * no BELLA part draws (searched the code and BellaComponents, Pin & Leader page, 2 Dec 2026).
 */

export interface OverlayProps {
  /** What the picture shows, for assistive tech: "Touch target of Button". */
  label: string;
  /** default (A): notes and leaders always shown. quiet (B): notes and leaders only on hover, focus or selected. */
  variant?: "default" | "quiet";
  /** quiet only: shows the notes, as when the overlay is picked in a list. */
  selected?: boolean;
  /** The light grid ground round the card. Off where the page is already the ground (CHIP): the card alone. */
  ground?: boolean;
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
}

/** The white card on a grid ground that holds one annotated part. */
export default function Overlay({
  label,
  variant = "default",
  selected = false,
  ground = true,
  children,
  className,
  style,
}: OverlayProps) {
  return (
    <div
      className={[styles.frame, className].filter(Boolean).join(" ")}
      style={style}
      data-bella-component="overlay"
    >
      <div className={ground ? styles.ground : undefined}>
        <div
          className={[styles.card, ground ? "" : styles.alone, variant === "quiet" ? styles.quiet : ""]
            .filter(Boolean)
            .join(" ")}
          role="group"
          aria-label={label}
          data-selected={selected || undefined}
          tabIndex={variant === "quiet" ? 0 : undefined}
        >
          <div className={styles.content}>{children}</div>
        </div>
      </div>
    </div>
  );
}

export interface OverlayNoteProps {
  /** The note's words: "touch target", "focus ring", "label". */
  children: string;
  /** The `anchor` name of the OverlayBand or OverlayTarget it points to. */
  to: string;
}

/** A pink note with a dotted leader down to a dot on what it names. Place it directly inside Overlay, above its target. */
export function OverlayNote({ children, to }: OverlayNoteProps) {
  const id = useId().replace(/:/g, "");
  const ref = useRef<HTMLSpanElement>(null);
  const [shift, setShift] = useState(0);
  // the note stands over its dot, so the leader always runs straight down, however far in the words start
  useEffect(() => {
    const note = ref.current;
    const card = note?.parentElement;
    if (!note || !card) return undefined;
    const read = () => {
      const dot = card.querySelector(`[data-overlay-anchor="${to}"]`);
      const tail = note.querySelector("[data-overlay-tail]");
      if (!dot || !tail) return;
      const now = parseFloat(getComputedStyle(note).marginInlineStart) || 0;
      const gap = now + dot.getBoundingClientRect().left - tail.getBoundingClientRect().left;
      setShift((was) => (Math.abs(was - gap) < 1 ? was : Math.max(0, Math.min(gap, card.clientWidth - note.offsetWidth))));
    };
    read();
    const watch = new MutationObserver(read);
    watch.observe(card, { subtree: true, attributes: true, attributeFilter: ["style"] });
    const ro = new ResizeObserver(read);
    ro.observe(card);
    return () => {
      watch.disconnect();
      ro.disconnect();
    };
  }, [to]);
  return (
    <>
      <span className={styles.note} ref={ref} style={shift ? { marginInlineStart: shift } : undefined}>
        <SizeTag tone="pink">{children}</SizeTag>
        <span
          className={styles.tail}
          data-overlay-tail={id}
          aria-hidden="true"
        />
      </span>
      <Leader
        from={`[data-overlay-tail="${id}"]`}
        to={`[data-overlay-anchor="${to}"]`}
        label={`The ${children} note points to its place on the part`}
        variant="pink"
        end="dot"
        className={styles.noteLeader}
      />
    </>
  );
}

export interface OverlayBandProps {
  /** The name a note points to; the dot lands on the band's top line, at its left. */
  anchor: string;
  /** OverlaySpecimen items, side by side; they wrap on a narrow card, each row with its own band. */
  children: ReactNode;
}

/** The soft pink band that marks a target's height across the card, with thin pink lines top and bottom. */
export function OverlayBand({ anchor, children }: OverlayBandProps) {
  return (
    <div className={styles.band} data-overlay-band={anchor}>
      {children}
    </div>
  );
}

export interface OverlaySpecimenProps {
  /** The size or state name under it, in mono: "default", "sm". Left out when the part comes in one size. */
  name?: string;
  /** The band's anchor, on the first specimen only. */
  anchor?: string;
  children: ReactNode;
}

/** One part on the band, with its name under it. */
export function OverlaySpecimen({
  name,
  anchor,
  children,
}: OverlaySpecimenProps) {
  return (
    <div className={styles.specimen}>
      <div className={styles.row}>
        {anchor ? (
          <span
            className={styles.anchor}
            data-overlay-anchor={anchor}
            aria-hidden="true"
          />
        ) : null}
        {children}
      </div>
      {name ? <span className={styles.name}>{name}</span> : null}
    </div>
  );
}

export interface OverlayMeasureProps {
  /** The part to measure. Its rendered height is read and shown beside a bracket. */
  children: ReactNode;
}

/** A pink bracket (an I-beam with end caps) as tall as the part, and the measured height in grey beside it. */
export function OverlayMeasure({ children }: OverlayMeasureProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const [size, setSize] = useState<number | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const read = () => setSize(Math.round(el.getBoundingClientRect().height));
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <span className={styles.measure}>
      <span
        className={styles.value}
        aria-label={size == null ? "Not measured" : `${size} pixels tall`}
      >
        {size ?? "–"}
      </span>
      <span className={styles.bracket} aria-hidden="true" />
      <span ref={ref} className={styles.measured}>
        {children}
      </span>
    </span>
  );
}

/** Which element to read: a selector, or a function that finds it. */
export type OverlayPick = string | ((host: HTMLElement) => Element | null);
const pick = (host: HTMLElement, of: OverlayPick) => (typeof of === "string" ? host.querySelector(of) : of(host));

/** A control's tap area in pixels: its own box, or the invisible area its ::before or ::after adds, whichever is larger. */
export function tapArea(el: HTMLElement): { width: number; height: number } {
  const px = (v: string) => (/px$/.test(v) ? parseFloat(v) : 0);
  const extra = ["::before", "::after"].map((p) => getComputedStyle(el, p)).filter((c) => c.content !== "none" && c.position === "absolute");
  return {
    width: Math.round(Math.max(el.offsetWidth, ...extra.map((c) => px(c.width)))),
    height: Math.round(Math.max(el.offsetHeight, ...extra.map((c) => px(c.height)))),
  };
}

export interface OverlayTargetProps {
  /** The name a note points to. */
  anchor: string;
  /** Where the dot lands. label: the top-left of the part's first line of text. ring: on the focus ring's top edge. */
  at?: "label" | "ring";
  /** The piece the dot lands on, when it is not at the part's own top-left: its place is measured. */
  of?: OverlayPick;
  children: ReactNode;
}

/** Wraps a part so a note's dot can land on one place of it. */
export function OverlayTarget({
  anchor,
  at = "label",
  of,
  children,
}: OverlayTargetProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [spot, setSpot] = useState<{ x: number; y: number } | null>(null);
  useEffect(() => {
    const host = ref.current;
    if (!host || !of) return undefined;
    const read = () => {
      const el = pick(host, of);
      if (!el) return setSpot(null);
      // words of its own: the words' box, not the plate or padding round them
      const words = [...el.childNodes].find((n) => n.nodeType === 3 && n.textContent?.trim());
      const range = document.createRange();
      if (words) range.selectNodeContents(words);
      const q = words ? range.getBoundingClientRect() : el.getBoundingClientRect();
      const h = host.getBoundingClientRect();
      // a step in from the piece's left, never past its middle
      const next = { x: Math.round(q.left - h.left + Math.min(12, q.width / 2)), y: Math.round(q.top - h.top) };
      setSpot((was) => (was && was.x === next.x && was.y === next.y ? was : next));
    };
    read();
    const ro = new ResizeObserver(read);
    ro.observe(host);
    return () => ro.disconnect();
  }, [of]);
  return (
    <div className={styles.target} ref={ref}>
      <span
        className={[styles.anchor, at === "ring" ? styles.onRing : ""]
          .filter(Boolean)
          .join(" ")}
        style={spot ? { insetInlineStart: spot.x, insetBlockStart: spot.y } : undefined}
        data-overlay-anchor={anchor}
        aria-hidden="true"
      />
      {children}
    </div>
  );
}

/* ---- measuring colour, read from the browser ---- */

type RGBA = [number, number, number, number];

function parse(c: string): RGBA | null {
  const h = c.match(/^#([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i);
  if (h) return [parseInt(h[1], 16), parseInt(h[2], 16), parseInt(h[3], 16), 1];
  const m = c.match(/rgba?\(([^)]+)\)/);
  if (m) {
    const p = m[1]
      .split(/[\s,/]+/)
      .filter(Boolean)
      .map(Number);
    return [p[0], p[1], p[2], p[3] ?? 1];
  }
  const s = c.match(/color\(srgb ([^)]+)\)/);
  if (s) {
    const p = s[1]
      .split(/[\s/]+/)
      .filter(Boolean)
      .map(Number);
    return [p[0] * 255, p[1] * 255, p[2] * 255, p[3] ?? 1];
  }
  return null;
}

function over(top: RGBA, under: RGBA): RGBA {
  const a = top[3] + under[3] * (1 - top[3]);
  if (a === 0) return [0, 0, 0, 0];
  const mix = (i: number) =>
    (top[i] * top[3] + under[i] * under[3] * (1 - top[3])) / a;
  return [mix(0), mix(1), mix(2), a];
}

/** The colour behind an element: its own and its ancestors' backgrounds, laid over one another. */
function groundOf(el: Element | null): RGBA {
  const layers: RGBA[] = [];
  for (let n = el; n; n = n.parentElement) {
    const cs = getComputedStyle(n);
    // a gradient fill (Button) covers the flat colour under it: its first colour is the ground
    // (a pattern, such as the stage's dots, is not)
    const flat = cs.backgroundImage.startsWith("linear-gradient") ? cs.backgroundImage : "";
    const painted = (flat.match(/rgba?\([^)]*\)/g) ?? []).map(parse).find((l) => l && l[3] > 0);
    // a see-through tint (the selected look in Chip dark) sits on the element's own flat colour: both count
    const own = [painted, parse(cs.backgroundColor)].filter((c): c is RGBA => !!c && c[3] > 0);
    const solid = own.findIndex((c) => c[3] >= 1);
    layers.push(...(solid < 0 ? own : own.slice(0, solid + 1)));
    if (solid >= 0) break;
  }
  return layers.reduceRight<RGBA>((acc, l) => over(l, acc), [255, 255, 255, 1]);
}

function lum([r, g, b]: RGBA) {
  const f = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

function ratio(a: RGBA, b: RGBA) {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** The contrast of an element's words against what is behind them, read from the browser (the figure OverlayCheck shows). */
export function textContrast(el: Element, pseudo?: string): number | null {
  const ground = groundOf(el);
  const ink = parse(getComputedStyle(el, pseudo).color);
  return ink ? ratio(over(ink, ground), ground) : null;
}

/** The contrast of a colour drawn round an element (its focus ring) against what is behind that element. */
export function ringContrast(el: Element, colour: string): number | null {
  const ground = groundOf(el.parentElement);
  const ring = parse(colour);
  return ring ? ratio(over(ring, ground), ground) : null;
}

export interface OverlayCheckProps {
  /** text: the text colour on what is behind it. ring: the focus ring's colour and width on what is behind it.
   *  name: what a screen reader reads for a field (its label). touch: the control's tap area, its smaller side. */
  kind: "text" | "ring" | "name" | "touch";
  /** The element to read, inside the Overlay. */
  of: OverlayPick;
  /** What is measured, in plain words: "label text". */
  what: string;
  /** The bar it is held to (BELLA: text 7, non-text 3, touch 44). */
  need?: number;
}

/** The measured checks under a part, 8 apart. */
export function OverlayChecks({ children }: { children: ReactNode }) {
  return <div className={styles.checks}>{children}</div>;
}

/** One measured check under the part: the number in mono, what it means in words beside it. */
export function OverlayCheck({ kind, of, what, need }: OverlayCheckProps) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [read, setRead] = useState<{ value: string; words: string } | null>(
    null,
  );
  useEffect(() => {
    const host = ref.current?.closest('[data-bella-component="overlay"]');
    if (!host) return undefined;
    const measure = () => {
      const el = pick(host as HTMLElement, of);
      if (!el) return setRead(null);
      const cs = getComputedStyle(el);
      if (kind === "touch") {
        const { width, height } = tapArea(el as HTMLElement);
        const ok = need == null || Math.min(width, height) >= need;
        // a part drawn smaller than its tap area says so (Button sm: 32 tall, 44 to press)
        const drawn = Math.round((el as HTMLElement).offsetHeight);
        return setRead({ value: `${width} × ${height}`, words: `${what}${height - drawn > 1 ? `, drawn ${drawn} tall` : ""}${need != null ? `, needs ${need} × ${need}` : ""}. ${ok ? "Passes" : "Fails"}` });
      }
      if (kind === "name") {
        const field = el as HTMLInputElement;
        const name = Array.from(field.labels ?? [])
          .map((l) => l.textContent?.trim())
          .join(" ");
        return setRead(
          name
            ? { value: "", words: `${what}: read aloud as “${name}”` }
            : {
                value: "",
                words: `${what}: no label, so a screen reader only says “edit text”. Fails`,
              },
        );
      }
      const colour = parse(kind === "ring" ? cs.outlineColor : cs.color);
      if (!colour || (kind === "ring" && cs.outlineStyle === "none")) {
        return setRead({
          value: "–",
          words: `${what}: not measured, press Tab to show it`,
        });
      }
      const ground = groundOf(kind === "ring" ? el.parentElement : el);
      const r = ratio(over(colour, ground), ground);
      const shown = Math.floor(r * 10) / 10;
      const pass = need == null || r >= need;
      const width =
        kind === "ring"
          ? `, ${Math.round(parseFloat(cs.outlineWidth))} px wide`
          : "";
      setRead({
        value: `${shown}:1`,
        words: `${what}${width}${need != null ? `, needs ${need}:1` : ""}. ${pass ? "Passes" : "Fails"}`,
      });
    };
    const queue = () => requestAnimationFrame(measure);
    queue();
    host.addEventListener("focusin", queue);
    host.addEventListener("focusout", queue);
    // a theme switch fades the part's colours: read again once they have settled, never mid-fade
    host.addEventListener("transitionend", queue);
    const mo = new MutationObserver(queue);
    mo.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    return () => {
      host.removeEventListener("focusin", queue);
      host.removeEventListener("focusout", queue);
      host.removeEventListener("transitionend", queue);
      mo.disconnect();
    };
  }, [kind, of, what, need]);
  return (
    <p ref={ref} className={styles.check}>
      <span className={styles.checkValue}>{read?.value ?? "–"}</span>
      <span className={styles.checkWords}>
        {read?.words ?? `${what}: not measured`}
      </span>
    </p>
  );
}
