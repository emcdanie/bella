import React, { type CSSProperties, type ReactNode } from 'react';
import styles from './AnatomyHighlight.module.css';

export interface AnatomyTagProps {
  /** Figma "Label": the piece's name. */
  children: ReactNode;
  /** accent (default), selection or pink, as the highlight it labels. */
  tone?: 'accent' | 'selection' | 'pink';
  className?: string;
  style?: CSSProperties;
}

/** Figma _Anatomy tag (1311:5454): the label of a highlight, also placed alone in the margin level with its piece. */
export function AnatomyTag({ children, tone = 'accent', className, style }: AnatomyTagProps) {
  return (
    <span className={[styles.tag, tone !== 'accent' ? styles[tone] : '', className].filter(Boolean).join(' ')} style={style} data-bella-component="anatomy-tag">
      {children}
    </span>
  );
}

export interface AnatomyHighlightProps {
  /** The piece's name, on the tag. */
  label: ReactNode;
  /** Figma "shape": round for round pieces (pill, dot, avatar). */
  shape?: 'square' | 'round';
  /** Figma "tag": bottom when a piece above would cover the tag. */
  tag?: 'top' | 'bottom';
  /** Figma "Show tag". */
  showTag?: boolean;
  /** accent (default): the yellow of a doc page's anatomy. selection: the selection blue, for the piece picked in a list
   *  beside a stage (CHIP Components right panel, her yes 26 Nov 2026: the picked row outlines its piece, with its value).
   *  pink: BELLA's pink accent, an annotation over the piece with a see-through pink fill, so the piece reads under it
   *  (CHIP's touch target view, 1 Dec 2026: "the touch target in pink and the overlay style"). */
  tone?: 'accent' | 'selection' | 'pink';
  /** A dashed square of this size, centred inside the outline, in the tone's colour: the minimum the piece is held to (a
   *  touch target's 44 by 44). In the same pixels as the outline. */
  minimum?: { width: number; height: number };
  /** The tag no wider than the piece: a long tag wraps onto a second line instead of running past a narrow stage. */
  fitTag?: boolean;
  className?: string;
  /** Place it over the piece: absolute, sized to the piece's box (inset, or left / top / width / height). */
  style?: CSSProperties;
}

/**
 * Marks one piece of a part on a doc page (Figma BellaComponents Anatomy
 * highlight 1309:233, read 20 Nov 2026; her 18 Nov "so you can see what the
 * pieces are .. and it hightlights"): a 2px outline round the piece, outside
 * so it never covers it, and a tag naming the piece on the outline's edge.
 * No numbers. The page places it absolute over the specimen.
 */
export default function AnatomyHighlight({ label, shape = 'square', tag = 'top', showTag = true, tone = 'accent', minimum, fitTag = false, className, style }: AnatomyHighlightProps) {
  return (
    <span
      className={[styles.highlight, shape === 'round' ? styles.round : '', tag === 'bottom' ? styles.bottom : '', tone !== 'accent' ? styles[tone] : '', fitTag ? styles.fitTag : '', className].filter(Boolean).join(' ')}
      style={style}
      data-bella-component="anatomy-highlight"
    >
      {minimum ? <span className={styles.minimum} style={{ inlineSize: minimum.width, blockSize: minimum.height }} aria-hidden="true" /> : null}
      {showTag ? <AnatomyTag tone={tone} className={styles.onEdge}>{label}</AnatomyTag> : <span className={styles.name}>{label}</span>}
    </span>
  );
}
