import React, { useEffect, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from 'react';
import Icon, { type IconName } from '../Icon/Icon';
import Tooltip from '../Tooltip/Tooltip';
import styles from './NavItem.module.css';

export interface NavItemProps {
  /** Figma "Label". The place's name; with `iconOnly` it is the accessible name and the tooltip. */
  label: string;
  /** Figma "Badge". A count after the label (not drawn when `iconOnly`). */
  badge?: string | number;
  /** Figma "Show badge". */
  showBadge?: boolean;
  /** Figma "Show icon". */
  showIcon?: boolean;
  /** Figma "icon" (instance swap). */
  icon?: IconName;
  /** Figma "iconOnly". A 44 square with the icon alone; the label becomes its name and its tooltip. */
  iconOnly?: boolean;
  /** A place in the main bar (17 Dec 2026): the icon in a 40 square with the label under it at 16. A number badge sits on the square's corner. */
  stacked?: boolean;
  /** A letter in place of the icon, for a project's tile (with `iconOnly` or `stacked`). */
  initial?: string;
  /** A picture in place of the icon, e.g. a project's BrandMark: 40 in a tile (`iconOnly`), 32 in a row. The label stays the name. */
  mark?: ReactNode;
  /**
   * What the place holds, popped open beside it on hover and keyboard focus (with `stacked`). It stays while the pointer
   * is over it and Esc closes it (WCAG 1.4.13). Pass links, e.g. NavItems; a click on one closes it.
   */
  preview?: ReactNode;
  /** Figma "current". The page you are on: light-blue fill, bold ink label and ink icon (aria-current="page"). */
  current?: boolean;
  /** A button that opens a sheet or menu says so (the tab bar's More). */
  ariaHaspopup?: 'dialog' | 'menu';
  ariaExpanded?: boolean;
  /** Renders a link. Without it the item is a button. */
  href?: string;
  /** Called on click with the event (a NavList passes it on so the app can route in place). */
  onClick?: (event: MouseEvent<HTMLElement>) => void;
  /** Extra classes on the control. */
  className?: string;
  style?: CSSProperties;
}

/**
 * One place in the app navigation (Figma "Nav item", CHIP Dashboard, read
 * 19 Nov 2026). Figma's `state` (default, hover, focus) is CSS, not a prop.
 * The whole row is the 44 target.
 */
export default function NavItem({
  label,
  badge,
  showBadge = badge != null,
  showIcon = true,
  icon = 'ViewGrid',
  iconOnly = false,
  stacked = false,
  initial,
  mark: picture,
  preview,
  current = false,
  ariaHaspopup,
  ariaExpanded,
  href,
  onClick,
  className,
  style,
}: NavItemProps) {
  const cls = [styles.item, iconOnly ? styles.iconOnly : '', stacked ? styles.stacked : '', initial || picture ? styles.tile : '', className].filter(Boolean).join(' ');
  const mark = picture ? (
    <span className={styles.picture} aria-hidden="true">{picture}</span>
  ) : initial ? (
    <span className={styles.initial} aria-hidden={iconOnly || undefined}>{initial}</span>
  ) : (
    <Icon name={icon} size="md" className={styles.icon} />
  );
  const content = stacked ? (
    <>
      <span className={styles.well}>
        {mark}
        {showBadge && badge != null ? <span className={styles.count}>{badge}</span> : null}
      </span>
      <span className={styles.label}>{label}</span>
    </>
  ) : (
    <>
      {showIcon || iconOnly ? mark : null}
      {iconOnly ? null : <span className={styles.label}>{label}</span>}
      {!iconOnly && showBadge && badge != null ? <span className={styles.badge}>{badge}</span> : null}
    </>
  );
  const shared = {
    className: cls,
    style,
    'aria-current': current ? ('page' as const) : undefined,
    'aria-label': iconOnly ? label : undefined,
    'data-bella-component': 'nav-item',
  };
  const control = href ? (
    <a href={href} onClick={onClick} {...shared}>
      {content}
    </a>
  ) : (
    <button type="button" aria-haspopup={ariaHaspopup} aria-expanded={ariaExpanded} onClick={onClick} {...shared}>
      {content}
    </button>
  );
  if (stacked && preview != null) return <WithPreview label={label} preview={preview}>{control}</WithPreview>;
  /* the rail names sit to the right of the icon (CHIP / Screen template) */
  return iconOnly ? <Tooltip label={label} placement="right">{control}</Tooltip> : control;
}

/* The pop-over beside a stacked place. Fixed, so the bar's own scroll never cuts it, and kept inside the window. It takes
   the page's theme, not the bar's, so on a dark bar it reads as a piece of the page. */
function WithPreview({ label, preview, children }: { label: string; preview: ReactNode; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const pop = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [at, setAt] = useState<{ x: number; y: number; theme?: string } | null>(null);
  const open = () => {
    clearTimeout(timer.current);
    const r = box.current?.getBoundingClientRect();
    if (r) setAt({ x: r.right, y: r.top, theme: document.documentElement.getAttribute('data-theme') ?? undefined });
  };
  const close = () => {
    clearTimeout(timer.current);
    setAt(null);
  };
  /* a short wait each way: crossing the bar opens nothing, and the pointer can travel to the pop-over */
  const soon = (fn: () => void) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(fn, 120);
  };
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (!at) return undefined;
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && close();
    document.addEventListener('keydown', esc);
    const el = pop.current;
    if (el) {
      const over = el.getBoundingClientRect().bottom - window.innerHeight;
      if (over > 0) setAt((a) => (a ? { ...a, y: Math.max(0, a.y - over) } : a));
    }
    return () => document.removeEventListener('keydown', esc);
  }, [at != null]);
  return (
    <div
      ref={box}
      className={styles.holder}
      onPointerEnter={(e) => e.pointerType === 'mouse' && soon(open)}
      onPointerLeave={() => soon(close)}
      onFocus={(e) => e.target.matches(':focus-visible') && open()}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && close()}
      onClick={(e) => (e.target as HTMLElement).closest('a, button') && close()}
    >
      {children}
      {at ? (
        <div ref={pop} className={styles.preview} data-theme={at.theme} role="group" aria-label={`In ${label}`} style={{ insetInlineStart: at.x, insetBlockStart: at.y }}>
          <div className={styles.previewCard}>
            <p className={styles.previewTitle}>{label}</p>
            {preview}
          </div>
        </div>
      ) : null}
    </div>
  );
}
