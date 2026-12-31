import React, { type CSSProperties, type MouseEventHandler, type ReactNode } from 'react';
import Icon from '../Icon/Icon';
import styles from './VariantTile.module.css';

export interface VariantTileProps {
  /** Figma "Label": the state or variant name under the preview. */
  label: ReactNode;
  /** Figma "Preview" (slot): the mini specimen, centred. */
  children?: ReactNode;
  /** Figma "selected": a 2px brand edge on the preview, the label in 600 and default ink. */
  selected?: boolean;
  /** Figma "Show check badge": a success badge with a check, for a copied or done state. */
  checked?: boolean;
  /** No box of its own: tiles share one ground, like a segmented control, and the picked one takes the selection blue across the whole tile (CHIP Components' states, 18 Dec 2026). */
  flat?: boolean;
  /** Makes the tile a button that picks this state; selected is then announced as pressed. */
  onClick?: MouseEventHandler<HTMLButtonElement>;
  className?: string;
  style?: CSSProperties;
}

/**
 * A variant thumbnail (Figma VariantTile, read 20 Nov 2026 from her CHIP
 * Components design): a mini preview with its label under. A row of them is
 * the "states" strip under the stage (Default, Hover, Pressed, Focus, Disabled).
 */
export default function VariantTile({ label, children, selected = false, checked = false, flat = false, onClick, className, style }: VariantTileProps) {
  const cls = [styles.tile, selected ? styles.selected : '', onClick ? styles.action : '', flat ? styles.flat : '', className].filter(Boolean).join(' ');
  const body = (
    <>
      <span className={styles.preview} aria-hidden={onClick ? true : undefined}>
        {/* a picture of the state, not a control: nothing inside takes focus or clicks */}
        <span className={styles.specimen} inert>
          {children}
        </span>
        {checked ? (
          <span className={styles.badge} role="img" aria-label="Done">
            <Icon name="Check" size="sm" />
          </span>
        ) : null}
      </span>
      <span className={styles.label}>{label}</span>
    </>
  );
  return onClick ? (
    <button type="button" className={cls} style={style} onClick={onClick} aria-pressed={selected} data-bella-component="variant-tile">
      {body}
    </button>
  ) : (
    <div className={cls} style={style} data-bella-component="variant-tile">
      {body}
    </div>
  );
}

export interface VariantTrayProps {
  /** Names the group: "Button · states: arrow keys move between them". */
  label: string;
  /** The tiles, each a VariantTile with `flat`. */
  children: ReactNode;
  className?: string;
}

/** The one ground flat tiles share: equal tiles that fill the row, wrapping to a second row when they do not fit. */
export function VariantTray({ label, children, className }: VariantTrayProps) {
  return (
    <div role="group" aria-label={label} className={[styles.tray, className].filter(Boolean).join(' ')} data-bella-component="variant-tray">
      {children}
    </div>
  );
}
