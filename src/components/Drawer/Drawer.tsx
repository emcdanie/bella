import React, { useEffect, useId, useLayoutEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import Button from '../Button/Button';
import styles from './Drawer.module.css';

export interface DrawerProps {
  /** Whether the drawer is open. The drawer is a modal dialog while open. */
  open: boolean;
  /** Called when the drawer closes itself: Esc, the Close button or a click on the scrim. */
  onClose: () => void;
  /** The drawer's visible title, which also names the dialog. */
  label: string;
  /**
   * The edge it slides from: left for navigation (default), right for a tool
   * panel, bottom for the phone sheet (Figma side=bottom, 22 Nov 2026): the
   * full width, 24 corners on top, a grab handle, rising from the bottom.
   */
  side?: 'left' | 'right' | 'bottom';
  /**
   * Width. sm (default): 320, for navigation and filters (BellaComponents Drawer).
   * lg: 640 from a 768 window, the full width on a phone, for a session's run
   * or the terminal (CHIP · Dashboard Flow 12, 791:264033 and 791:264846).
   * With side="bottom" it is the height: sm hugs the content, lg is 720 tall (both modal), md (25 Nov 2026,
   * the approved Drawer amendment) is half the window and not modal: no scrim, the content above stays in view and
   * usable, the footer clears the home indicator.
   * With side="right", md (17 Dec 2026, the approved side peek) is 400 wide and not modal either: no scrim, the page
   * beside it stays in view and usable. side="left" md is sm.
   */
  size?: 'sm' | 'md' | 'lg';
  /**
   * side="bottom" size="md": where the half sheet's top edge stands, in px from the window's top, so a picture above it
   * stays whole (a custom detent, as Apple's sheets; CHIP Components on a phone, her pick A, 25 Nov 2026: the part and
   * its pins in view above the sheet). Never under a quarter of the window tall, never closer than 48 to the top.
   * Missing = half the window.
   */
  sheetTop?: number;
  /**
   * side="bottom": the head is the status line alone, as the approved phone sheet draws it (grabber, state line,
   * sections; CHIP Components, her pick A, 25 Nov 2026). The title still names the dialog for screen readers but is not
   * shown, Close is left out, and the grabber becomes the 44 tall button that closes the sheet ("Close <label>"); Esc
   * closes it too. Give a way back in on the page (CHIP: the part's row at the foot). Missing = off.
   */
  compactHead?: boolean;
  /** The drawer's content (a NavList, filters, settings). */
  children?: ReactNode;
  /**
   * One part pinned under the head, above the body: the Client switcher at the top of the phone menu sheet (CHIP, 30 Nov
   * 2026). It stays put while the body scrolls, and what it opens (its client list) lies over the body. Missing = off.
   */
  top?: ReactNode;
  /** Figma "Show status" + "Status": one line under the title ("Checks ran 2 min ago"). Missing = off. */
  status?: ReactNode;
  /** Figma "Show subtitle" + "Subtitle": one line under the title, above the status, the same subtle 16. Missing = off. */
  subtitle?: ReactNode;
  /** Figma "Show action" + "Action": one control in the head before Close, a tertiary Button ("New chat"). Missing = off. */
  action?: ReactNode;
  /**
   * side="right" size="md": controls at the start of the head's own row, with Action and Close at its end and the title on
   * the line under it, at the panel's full width (the side peek's Up and Down, 17 Dec 2026). Missing = off.
   */
  lead?: ReactNode;
  /** Figma "Show back": the tertiary icon-only Back (44) at the head's start, for a drawer opened one level down. Missing = off. */
  onBack?: () => void;
  /** Back's name for screen readers. Default "Back". */
  backLabel?: string;
  /** Figma "Show footer" + Footer: actions pinned under the body, above a hairline: at most one primary Button, the rest secondary. Missing = off. */
  footer?: ReactNode;
  /**
   * One line of helper text in the footer's own row, at the left, with the footer's actions at the right edge
   * (CHIP drawers, 23 Nov 2026: one fixed place to read what the action does and act). It says what the
   * primary action does ("Opens the plan; nothing runs until you approve it"). It wraps under itself in its own column;
   * only when the drawer is too narrow for both (two buttons at 320) does the row break, the text above the actions,
   * never under them. Needs `footer`. Missing = off.
   */
  footerNote?: ReactNode;
  /** Extra classes on the dialog. */
  className?: string;
}

/**
 * A panel that slides in from an edge over a scrim, for navigation or a tool panel on
 * small screens. A native modal dialog: the rest of the page is inert while
 * it is open, so focus stays inside; Esc closes it; focus goes back to
 * whatever opened it.
 */
/* the open drawers, oldest first: Esc closes the one opened last */
const OPEN_DRAWERS: Array<HTMLDialogElement | null> = [];

export default function Drawer({ open, onClose, label, side = 'left', size = 'sm', sheetTop, compactHead = false, children, top, status, subtitle, action, lead, onBack, backLabel = 'Back', footer, footerNote, className }: DrawerProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const returnTo = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const titleId = useId();
  const compact = side === 'bottom' && compactHead;
  /* the body is a tab stop only while it scrolls, in every browser */
  const bodyRef = useRef<HTMLDivElement>(null);
  const [scrolls, setScrolls] = useState(false);
  // content scrolled under the head (above) or under the footer (below): each edge shows its shadow only then
  const [under, setUnder] = useState({ head: false, foot: false });
  // content renders only while open: a closed drawer holds no hidden controls
  const [shown, setShown] = useState(false);
  // size=md is the half sheet (bottom) and the side peek (right): opened with show(), not showModal(), so the page
  // beside it stays usable
  const modal = !(size === 'md' && side !== 'left');
  const peek = side === 'right' && size === 'md';
  // a size change between md and sm/lg while open reopens the dialog the other way; its close is not the person's
  const reopening = useRef(false);
  // a sheet already open when the page loads does not take focus from the page
  const openAtLoad = useRef(open);

  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !shown) {
      returnTo.current = document.activeElement as HTMLElement | null;
      setShown(true);
    } else if (open && shown && !dialog.open) {
      if (modal) dialog.showModal(); // after the content mounts
      else dialog.show();
      // the dialog itself takes focus and is announced by its title; Tab moves into it
      if (modal || !openAtLoad.current) dialog.focus();
      else if (dialog.contains(document.activeElement)) {
        // show() focuses inside the dialog by itself; a sheet open at load gives the focus back to the page
        if (returnTo.current && returnTo.current !== document.body && returnTo.current.isConnected) returnTo.current.focus();
        else (document.activeElement as HTMLElement | null)?.blur?.();
      }
      openAtLoad.current = false;
    } else if (open && shown && dialog.open && dialog.matches(':modal') !== modal) {
      reopening.current = true;
      dialog.close();
      if (modal) dialog.showModal();
      else dialog.show();
      dialog.focus();
    } else if (!open && dialog.open) {
      shut();
    }
  }, [open, shown, modal]);

  /* Goes as it came (rule "Motion that shows what happened", item 8): the
   * panel slides back out to its edge and the scrim fades, then the dialog
   * closes. Reduced motion: it closes at once. */
  function shut() {
    const dialog = ref.current;
    if (!dialog?.open || dialog.dataset.closing) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) dialog.close();
    else dialog.dataset.closing = 'true';
  }
  function onAnimationEnd(e: React.AnimationEvent<HTMLDialogElement>) {
    const dialog = ref.current;
    if (e.target !== dialog || !dialog?.dataset.closing) return;
    delete dialog.dataset.closing;
    dialog.close();
  }

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const closed = () => {
      if (reopening.current) {
        reopening.current = false;
        return;
      }
      setShown(false);
      returnTo.current?.focus?.();
      returnTo.current = null;
      onCloseRef.current();
    };
    dialog.addEventListener('close', closed);
    return () => dialog.removeEventListener('close', closed);
  }, []);

  useLayoutEffect(() => {
    const body = bodyRef.current;
    if (!shown || !body) return;
    const measure = () => {
      setScrolls(body.scrollHeight > body.clientHeight + 1);
      const head = body.scrollTop > 0;
      const foot = body.scrollTop + body.clientHeight < body.scrollHeight - 1;
      setUnder((u) => (u.head === head && u.foot === foot ? u : { head, foot }));
    };
    measure();
    body.addEventListener('scroll', measure, { passive: true });
    const ro = new ResizeObserver(measure);
    ro.observe(body);
    Array.from(body.children).forEach((c) => ro.observe(c));
    return () => {
      ro.disconnect();
      body.removeEventListener('scroll', measure);
    };
  }, [shown, children]);

  // the scrim is the dialog's own box outside the panel's content
  function onClick(e: MouseEvent<HTMLDialogElement>) {
    if (e.target === ref.current) shut();
  }

  // Esc: the browser's own cancel does this too; listening on the document
  // while open also covers focus on <body> and synthetic key events
  // Only the drawer opened last takes it (1 Dec 2026: a drawer opened over the half sheet stayed, and the sheet under it
  // closed instead, since the sheet had listened first).
  useEffect(() => {
    if (!shown) return;
    const me = ref.current;
    OPEN_DRAWERS.push(me);
    const onKey = (e: globalThis.KeyboardEvent) => {
      // something inside already took this Esc (an open menu closing itself): the drawer stays
      if (e.key !== 'Escape' || e.defaultPrevented || !ref.current?.open) return;
      const top = OPEN_DRAWERS.filter((d) => d?.open).at(-1);
      if (top && top !== me) return;
      e.preventDefault();
      shut();
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      const i = OPEN_DRAWERS.lastIndexOf(me);
      if (i >= 0) OPEN_DRAWERS.splice(i, 1);
    };
  }, [shown]);

  return (
    <dialog
      ref={ref}
      className={[styles.drawer, className].filter(Boolean).join(' ')}
      aria-labelledby={titleId}
      tabIndex={-1}
      data-side={side}
      data-size={size}
      data-compact-head={compact ? 'true' : undefined}
      style={side === 'bottom' && size === 'md' && sheetTop != null ? { blockSize: `clamp(25dvh, calc(100dvh - ${Math.round(sheetTop)}px), calc(100dvh - var(--spacing-48)))` } : undefined}
      data-has-top={top != null ? 'true' : undefined}
      data-under-head={under.head ? 'true' : undefined}
      data-under-foot={under.foot ? 'true' : undefined}
      onClick={onClick}
      onCancel={(e) => {
        e.preventDefault();
        shut();
      }}
      onAnimationEnd={onAnimationEnd}
      data-bella-component="drawer"
    >
      {shown ? (
        <>
          {/* Figma Handle (side=bottom): decorative; Close, Esc and the scrim close the sheet */}
          {side === 'bottom' && compact ? (
            <button type="button" className={styles.handleButton} aria-label={`Close ${typeof label === 'string' ? label : 'the sheet'}`} onClick={shut}>
              <span className={styles.handle} aria-hidden="true" />
            </button>
          ) : side === 'bottom' ? (
            <span className={styles.handle} aria-hidden="true" />
          ) : null}
          {/* Figma Head (172:528): Back, Title row (Title, Subtitle, Status) fills, Action, Close, 12 apart; Close is
              the 44 secondary icon-only Button in the flow, never pinned */}
          <div className={styles.head} data-lead={peek && lead != null ? 'true' : undefined}>
            {peek && lead != null ? <div className={styles.lead}>{lead}</div> : null}
            {onBack ? <Button variant="tertiary" size="md" iconOnly icon="NavArrowLeft" ariaLabel={backLabel} onClick={onBack} /> : null}
            <div className={styles.titleRow}>
              <h2 id={titleId} className={compact ? styles.titleHidden : styles.title}>
                {label}
              </h2>
              {subtitle != null ? <p className={styles.status}>{subtitle}</p> : null}
              {status != null ? <p className={styles.status}>{status}</p> : null}
            </div>
            {action != null ? <div className={styles.action}>{action}</div> : null}
            {compact ? null : <Button variant="secondary" size="md" iconOnly icon="Xmark" ariaLabel="Close" onClick={shut} />}
          </div>
          {top != null ? <div className={styles.top}>{top}</div> : null}
          {/* the body scrolls; Chrome makes a scrolling box a tab stop, so it is a
              named region with BELLA's ring, and the keyboard can scroll it */}
          <div ref={bodyRef} className={styles.body} role="region" aria-label={`${label}: content`} tabIndex={scrolls ? 0 : undefined}>
            {children}
          </div>
          {/* Figma Footer: the helper text left, the actions at the right edge of the same row, primary last */}
          {footer != null ? (
            <div className={styles.footer}>
              {footerNote != null ? <p className={styles.footerNote}>{footerNote}</p> : null}
              <div className={styles.footerActions}>{footer}</div>
            </div>
          ) : null}
        </>
      ) : null}
    </dialog>
  );
}
