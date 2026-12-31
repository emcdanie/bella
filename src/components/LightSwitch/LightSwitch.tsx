import React from 'react';
import Tooltip from '../Tooltip/Tooltip';
import styles from './LightSwitch.module.css';

export interface LightSwitchProps {
  /** On is light (Classic), off is dark (Make it so). */
  on: boolean;
  onChange: (on: boolean) => void;
  /** The switch's accessible name and tooltip. */
  label?: string;
  className?: string;
}

/** The light switch at the foot of CHIP's main bar: a line rocker like the bar's other icons, the pressed half filled (11 Dec 2026). */
export default function LightSwitch({ on, onChange, label = 'Lights', className }: LightSwitchProps) {
  return (
    <Tooltip label={`${label}: ${on ? 'on' : 'off'}`} placement="right">
      <button type="button" role="switch" aria-checked={on} aria-label={label} className={[styles.switch, className].filter(Boolean).join(' ')} onClick={() => onChange(!on)} data-bella-component="light-switch">
        {/* brand art: the rocker drawn from her print, not an icon of the set */}
        <svg viewBox="0 0 24 30" fill="none" aria-hidden="true" data-bella-brand="">
          <rect x="3" y="2" width="18" height="26" rx="3" />
          <rect x="7" y="7" width="10" height="16" rx="1.5" />
          <path d="M7 15h10" />
          <rect x="7.8" y={on ? 7.8 : 15.8} width="8.4" height="6.4" rx="1" fill="currentColor" stroke="none" />
        </svg>
      </button>
    </Tooltip>
  );
}
