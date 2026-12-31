import React, { type ElementType, type ReactNode } from 'react';
import Icon, { type IconName } from '../Icon/Icon';
import styles from './Button.module.css';

export interface ButtonProps {
  // History: tertiary in BELLA themes follows Figma Button 26:320; Chip tertiary is picked E (22 Nov 2026);
  // the neutral tier is retired, so there is no fourth tier.
  /**
   * Tier. `"primary"` is the filled plate for the one main action in a view; it never lifts.
   * `"secondary"` is the outline. `"tertiary"` is text only, with no plate: hover lays a fill
   * under it, and in Chip the text is blue with a pale blue wash and underline on hover, press and focus.
   */
  variant?: 'primary' | 'secondary' | 'tertiary';
  /**
   * Outline shape. `"default"` is the corner every tier shares (border/radius/lg);
   * `"pill"` rounds the ends fully, for example a nav call to action.
   */
  shape?: 'default' | 'pill';
  // Figma Button 26:320.
  /**
   * `"sm"` is a smaller plate for dense rows and tool bars. The label keeps its
   * size and the tap area stays, extended invisibly around the plate.
   * With `iconOnly` it is a square.
   */
  size?: 'default' | 'md' | 'sm';
  /** Secondary only. strong (default) is the dark outline. soft is a hairline edge, for a page with several quiet controls
   * (CHIP Components, 21 Dec 2026: fewer dark borders); its words or icon say it is a button, and hover darkens the edge. */
  edge?: 'strong' | 'soft';
  /** Figma "Label". The words on the button; `children` still works and wins when both are set. */
  label?: ReactNode;
  /** Figma "icon" (instance swap). An Icon registry name, drawn 20 in the label's ink. */
  icon?: IconName;
  /** Figma "Show icon". Shows `icon` after the label (or alone with `iconOnly`). Defaults to on when `icon` is set. */
  showIcon?: boolean;
  /** Figma "Leading icon". Puts the icon before the label instead of after it. */
  leadingIcon?: boolean;
  // Figma Button 26:320.
  /**
   * A square holding one Icon, its corner and focus ring following border/radius/lg.
   * Needs `ariaLabel`, and a Tooltip with the same words.
   */
  iconOnly?: boolean;
  /** Renders the button as ONE anchor. External (http...) hrefs open in a new tab. */
  href?: string;
  /** Renders a real button. Ignored when `href` is set. */
  onClick?: () => void;
  /** Button element type; `"submit"` for forms. */
  type?: 'button' | 'submit';
  /** Disabled state: muted surface, no elevation, no affordances. Buttons only, not links. */
  disabled?: boolean;
  /**
   * A job this button started is running ("Check again", "Test"): its icon
   * turns (RefreshDouble, leading, when it has none), aria-busy is set and
   * clicks wait until it is done. The label stays. Reduced motion: the icon
   * holds still. Buttons only, not links.
   */
  busy?: boolean;
  /**
   * Component used to render internal links; inject your router's Link
   * (e.g. next/link) at the consumer; defaults to a plain anchor.
   */
  linkComponent?: ElementType;
  /** Accessible name when the visible label isn't the right name. */
  ariaLabel?: string;
  /** For a button that shows or hides content: whether that content is open (aria-expanded). */
  ariaExpanded?: boolean;
  /** For a toggle button (light or dark, mark up, compare in ToolColumn): whether it is on. On shows the pressed look, the same fill as hover (aria-pressed). */
  ariaPressed?: boolean;
  /** For a button that opens a dialog (aria-haspopup). */
  ariaHaspopup?: 'dialog';
  /** Extra classes on the control. */
  className?: string;
  children?: ReactNode;
}

/**
 * Buttons with real hierarchy: two colour treatments, three tiers, one
 * primary per view. Labels are in the theme's body face, sentence case, never Unique. One job per
 * state: hover and focus-visible roll the label, active presses the
 * primary down a little; a button never lifts on hover (lift is for cards).
 */
export default function Button({
  variant = 'secondary',
  shape = 'default',
  size = 'default',
  edge = 'strong',
  label: labelProp,
  icon,
  showIcon,
  leadingIcon = false,
  iconOnly = false,
  href,
  onClick,
  type = 'button',
  disabled,
  busy = false,
  linkComponent: LinkComponent = 'a',
  ariaLabel,
  ariaExpanded,
  ariaPressed,
  ariaHaspopup,
  className,
  children: childrenProp,
}: ButtonProps) {
  /* Figma Label + icon zones, additive (19 Nov re-sync): children still win */
  const busyHere = busy && !href;
  const shownIcon = busyHere ? (icon ?? 'RefreshDouble') : icon;
  const glyph =
    shownIcon && (busyHere || (showIcon ?? true)) ? (
      busyHere ? (
        <span className={styles.turn}>
          <Icon name={shownIcon} size="md" />
        </span>
      ) : (
        <Icon name={shownIcon} size="md" />
      )
    ) : null;
  const words = childrenProp ?? labelProp;
  const children = glyph ? (
    iconOnly ? (
      glyph
    ) : leadingIcon || (busyHere && !icon) ? (
      <>
        {glyph}
        {words}
      </>
    ) : (
      <>
        {words}
        {glyph}
      </>
    )
  ) : (
    words
  );
  const cls = [styles.button, styles[variant], shape === 'pill' ? styles.pill : '', size === 'sm' ? styles.sm : '', edge === 'soft' ? styles.softEdge : '', iconOnly ? styles.iconOnly : '', busyHere ? styles.busy : '', className]
    .filter(Boolean)
    .join(' ');
  /* The label roll: the real label slides up and out while an identical
   * copy slides in from below. The copy is a real span, aria-hidden, so
   * assistive tech reads the label once (never CSS content:). Icons roll
   * with the text because the whole children block is duplicated. */
  const label = (
    <span className={styles.roll} data-bella-roll="window">
      <span className={styles.rollLabel} data-bella-roll="label">
        {children}
      </span>
      <span className={styles.rollCopy} data-bella-roll="copy" aria-hidden="true">
        {children}
      </span>
    </span>
  );
  /* stable hook for audit:quality's contract-driven rest-state checks */
  const shared = {
    className: cls,
    'data-bella-component': 'button',
    'data-bella-variant': variant,
    'data-bella-size': size === 'sm' ? 'sm' : undefined,
    'aria-label': ariaLabel,
  } as const;

  if (href) {
    const external = href.startsWith('http');
    if (external) {
      return (
        <a href={href} target="_blank" rel="noopener noreferrer" {...shared}>
          {label}
        </a>
      );
    }
    return (
      <LinkComponent href={href} {...shared}>
        {label}
      </LinkComponent>
    );
  }
  return (
    <button
      type={type}
      onClick={busyHere ? undefined : onClick}
      disabled={disabled}
      aria-busy={busyHere || undefined}
      aria-disabled={busyHere || undefined}
      aria-expanded={ariaExpanded}
      aria-pressed={ariaPressed}
      aria-haspopup={ariaHaspopup}
      {...shared}
    >
      {label}
    </button>
  );
}
