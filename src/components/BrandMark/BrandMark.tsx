import React from 'react';
import bellaMark from '../../assets/brand/marks/bella-stacked.svg';
import chipMark from '../../assets/brand/marks/chip-stacked.svg';
import elletaMark from '../../assets/brand/marks/elleta-pin.svg';
import styles from './BrandMark.module.css';

export type BrandMarkProduct = 'bella' | 'chip' | 'elleta';

export interface BrandMarkProps {
  /** Whose mark: BELLA (the system), CHIP (the app that reads it) or elleta.design (the site, its portrait pin). */
  product: BrandMarkProduct;
  /** Side of the square tile in px. Never below 32; at 16px use the favicon instead. */
  size?: number;
  /** Extra classes on the root. */
  className?: string;
}

const MARKS: Record<BrandMarkProduct, { src: string; name: string }> = {
  bella: { src: bellaMark, name: 'BELLA' },
  chip: { src: chipMark, name: 'CHIP' },
  elleta: { src: elletaMark, name: 'elleta.design' },
};

/**
 * The stacked mark: the product's name as one solid block of letters on a
 * rounded tile (approved 24 Nov 2026, used as drawn). A labelled image; the
 * art lives in `src/assets/brand/marks` and is the same file the README and
 * Storybook's sidebar show.
 */
export default function BrandMark({ product, size = 96, className }: BrandMarkProps) {
  const { src, name } = MARKS[product];
  return (
    <img
      className={[styles.mark, product === 'bella' ? styles.bella : '', className].filter(Boolean).join(' ')}
      src={src}
      alt={name}
      width={Math.max(size, 32)}
      height={Math.max(size, 32)}
      data-bella-component="brand-mark"
    />
  );
}
