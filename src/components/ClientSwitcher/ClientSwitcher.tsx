import React, { type CSSProperties, type ReactNode } from 'react';
import BrandWordmark from '../BrandWordmark/BrandWordmark';
import Trailing from '../Trailing/Trailing';
import Icon from '../Icon/Icon';
import styles from './ClientSwitcher.module.css';

export interface ClientSwitcherProps {
  /** Figma "Name". The client, Lexend 700. No dot: the red dot lives only inside the drawn logo. */
  name: string;
  /** Figma "Caption". What the client is. */
  caption?: string;
  /** The client's mark in the tile (Figma: swap Tile › Mark). Default: the BELLA mark. */
  mark?: ReactNode;
  /**
   * Figma "variant". tile (default): the mark in its tile, name and caption,
   * the ⇅. plain (her 21 Nov pick "A, one plain line", CHIP Screen template
   * 601:112027): the name alone with a small ⌄ after it, no tile or caption.
   */
  variant?: 'tile' | 'plain';
  /**
   * plain only (CHIP, 23 Nov 2026, "BELLA has a logo too"): the client's own logo drawn in place of the visible
   * name, e.g. <BrandWordmark word="BELLA" variant="ink" />. The name stays in the button's accessible name.
   */
  logo?: ReactNode;
  /** Opens the client list. */
  onClick?: () => void;
  /** Whether the client list is open (aria-expanded). */
  expanded?: boolean;
  /**
   * The open client list, a Menu, drawn just under the switcher from its left edge, as wide as its longest item, over
   * what follows, so it never covers the name (CHIP, 30 Nov 2026). Pass null, not undefined, while it is closed: giving
   * this prop at all says the popup is a menu. The app still owns open and close (onClick, expanded, the Menu's onClose).
   */
  list?: ReactNode;
  /** Extra classes on the button. */
  className?: string;
  style?: CSSProperties;
}

/* The anchor for the open list. With no `list` prop the switcher is the button alone, as before; with one (null while
   closed) the anchor stays, so opening the list never remounts the button and loses its focus. */
const ListAnchor = ({ list, children }: { list: ReactNode; children: ReactNode }) =>
  list === undefined ? (
    <>{children}</>
  ) : (
    <div className={styles.anchor}>
      {children}
      {list ? <div className={styles.list}>{list}</div> : null}
    </div>
  );

/**
 * Which client the CHIP panel shows (Figma "Client switcher", read 19 Nov
 * 2026). Figma's `state` (default, hover, focus) is CSS, not a prop. The
 * whole block is one button, named "Switch client" plus what it shows; the
 * ⇅ is the Trailing part.
 */
export default function ClientSwitcher({ name, caption, mark, logo, variant = 'tile', onClick, expanded, list, className, style }: ClientSwitcherProps) {
  const plain = variant === 'plain';
  /* with a `list` slot the popup is the app's Menu */
  const popup = list !== undefined ? 'menu' : 'listbox';
  return (
    <ListAnchor list={list}>
      <button
        type="button"
        className={[styles.switcher, plain ? styles.plain : '', className].filter(Boolean).join(' ')}
        style={style}
        onClick={onClick}
        aria-haspopup={popup}
        aria-expanded={expanded}
        data-bella-component="client-switcher"
      >
        {plain ? null : <span className={styles.tile} aria-hidden="true">{mark ?? <BrandWordmark word="BELLA" variant="mark" />}</span>}
        <span className={styles.text}>
          <span className={styles.srOnly}>Switch client: </span>
          {plain && logo != null ? (
            <>
              <span className={styles.srOnly}>{name}</span>
              <span className={styles.logo} aria-hidden="true">{logo}</span>
            </>
          ) : (
            <span className={styles.name}>{name}</span>
          )}
          {!plain && caption != null ? <span className={styles.caption}>{caption}</span> : null}
        </span>
        {plain ? (
          <span className={styles.chevron} aria-hidden="true">
            <Icon name="NavArrowDown" size="sm" />
          </span>
        ) : (
          <Trailing icon="NavArrowUpDown" />
        )}
      </button>
    </ListAnchor>
  );
}
