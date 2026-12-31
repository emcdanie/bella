import React, { Children, type ReactNode } from 'react';
import styles from './TabBar.module.css';

export interface TabBarProps {
  /** The places, 3 to 5 NavItem with `stacked`; the last one is More when there are more places. */
  children: ReactNode;
  /** The name a screen reader announces for the bar. */
  label?: string;
  className?: string;
}

/**
 * A phone's main navigation: the app's places as icon and label tabs at the foot of the screen, where the thumb is
 * (picked 25 Nov 2026, built 17 Dec). For moving between places only, never for actions; wider screens use IconRail.
 * It pads its foot by the device's safe area.
 */
export default function TabBar({ children, label = 'Main', className }: TabBarProps) {
  return (
    <nav aria-label={label} className={[styles.bar, className].filter(Boolean).join(' ')} data-bella-component="tab-bar">
      <ul className={styles.list}>
        {Children.toArray(children).map((c, i) => (
          <li key={i} className={styles.tab}>{c}</li>
        ))}
      </ul>
    </nav>
  );
}
