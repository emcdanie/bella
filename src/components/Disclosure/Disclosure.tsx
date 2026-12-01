import React, { useRef, useState, type MouseEvent, type ReactNode } from 'react';
import Icon from '../Icon/Icon';
import styles from './Disclosure.module.css';

export interface DisclosureProps {
  /** Sits inside a row that already has its own rule: no hairline, the row's type size. */
  flush?: boolean;
  /**
   * Outlined (CHIP right panel, her yes 26 Nov 2026): each section in its own outline, a 48 header in one line,
   * the open header the light blue wash with a line under it, hover a paler wash, the focus ring round the whole
   * section. Stack them 8 apart. Missing = the hairline look, unchanged where it is used.
   */
  outlined?: boolean;
  /**
   * Outlined only: one icon Button shown at the right of the header while the section is open ("Pop out"),
   * beside the chevron and never inside the toggle. Missing = off.
   */
  action?: ReactNode;
  /** The section's name, always visible ("Checks"). */
  title: ReactNode;
  /** A short summary beside the title, so a closed section still says something ("5 of 5 pass"). */
  summary?: ReactNode;
  /** Open on first render (uncontrolled). */
  defaultOpen?: boolean;
  /** Controlled open state; pair with onToggle. */
  open?: boolean;
  /** Called with the new state when the person opens or closes it. */
  onToggle?: (open: boolean) => void;
  /** What opens. */
  children?: ReactNode;
  id?: string;
  className?: string;
}

/**
 * One open/close section: a native details/summary. The whole header row is
 * the 44px target; a chevron turns when it opens (no motion under reduced
 * motion). Stack several for a card that fits the screen. Not a tab set and
 * not navigation.
 */
export default function Disclosure({ flush, outlined, action, title, summary, defaultOpen, open, onToggle, children, id, className }: DisclosureProps) {
  const controlled = open !== undefined;
  // uncontrolled: report real changes only (a details that starts open fires
  // a toggle on mount, which is not the person's choice)
  const last = useRef(Boolean(defaultOpen));
  // whether it is open now, so the outlined header's action is only there while it is (a closed section holds no
  // hidden control)
  const [nativeOpen, setNativeOpen] = useState(Boolean(defaultOpen));
  const isOpen = controlled ? Boolean(open) : nativeOpen;
  // controlled: the click asks the parent, the prop decides; the browser's own
  // toggle never runs, so the two cannot drift apart
  const onSummaryClick = controlled
    ? (e: MouseEvent<HTMLElement>) => {
        e.preventDefault();
        onToggle?.(!open);
      }
    : undefined;
  return (
    <details
      id={id}
      className={[styles.disclosure, flush ? styles.flush : '', outlined ? styles.outlined : '', outlined && action != null ? styles.hasAction : '', className].filter(Boolean).join(' ')}
      open={controlled ? open : defaultOpen}
      onToggle={
        controlled
          ? undefined
          : (e) => {
              const now = (e.currentTarget as HTMLDetailsElement).open;
              setNativeOpen(now);
              if (now !== last.current) {
                last.current = now;
                onToggle?.(now);
              }
            }
      }
      data-bella-component="disclosure"
    >
      <summary className={styles.summary} onClick={onSummaryClick}>
        <span className={styles.title}>{title}</span>
        {summary != null ? <span className={styles.meta}>{summary}</span> : null}
        <Icon name="NavArrowDown" size="sm" className={styles.chevron} />
      </summary>
      {/* a sibling of the summary, so it is never a control inside the toggle; a closed details hides it */}
      {outlined && action != null && isOpen ? <div className={styles.action}>{action}</div> : null}
      <div className={styles.body}>{children}</div>
    </details>
  );
}
