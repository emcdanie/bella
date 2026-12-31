import React, { useId, type CSSProperties } from 'react';
import '../shared/chart-sheet.css';
import styles from './ColumnChart.module.css';

export interface ColumnChartColumn {
  /** A stable key, and the word under the column ("Nov"). */
  label: string;
  /** The column's height against `max`. null = nothing measured: no column, a "-" pill. */
  value: number | null;
  /** The number in the pill ("83%"). */
  text?: string;
  /** What a screen reader hears for the column ("November: 83% passed, 41 of 49 runs"). */
  name: string;
  /** The one column picked: light blue, with its pill. */
  picked?: boolean;
  /** Press it to open what is behind it. */
  onSelect?: () => void;
}

export interface ColumnChartProps {
  columns: ColumnChartColumn[];
  /** What the chart shows, for screen readers. */
  label: string;
  /** The largest value (the top of the scale). */
  max?: number;
  /** A dashed target line at this value, with its label in a pill. */
  target?: number;
  targetLabel?: string;
  /** The scale's numbers, top first ([100, 75, 50, 25, 0]). Missing = no scale. */
  ticks?: number[];
  /** Figma "size". md fills a wide card; sm sits in a small one. */
  size?: 'sm' | 'md';
  /** overlap: the columns lie over one another in ochre, the later one hatched (two parts of one total). */
  form?: 'columns' | 'overlap';
  /** false: no words under the columns (the card says them). */
  showLabels?: boolean;
  /** One line a screen reader reads after the chart. */
  summary?: string;
  className?: string;
  style?: CSSProperties;
}

/**
 * Standing bars (CHIP chart sheet, 18 and 19 Dec 2026): soft rounded columns on a pale striped track, each value in a pill,
 * the picked one light blue, a dashed blue target line. Every column has a name for a screen reader, and the same data sits
 * in a table behind it.
 */
export default function ColumnChart({ columns, label, max = 100, target, targetLabel, ticks, size = 'md', form = 'columns', showLabels = true, summary, className, style }: ColumnChartProps) {
  const id = useId();
  const pct = (v: number) => (max > 0 ? Math.min(100, Math.max(0, (v / max) * 100)) : 0);
  /* the target's pill starts where no value pill sits on the line: the first column not measured or well under it */
  const room = target == null ? 0 : Math.max(0, columns.findIndex((c) => c.value == null || c.value < target - max * 0.15));
  return (
    <div className={[styles.chart, styles[size], styles[form], className].filter(Boolean).join(' ')} style={style} role="group" aria-label={label} aria-describedby={summary ? `${id}-s` : undefined} data-bella-component="column-chart">
      <div className={styles.frame}>
        {ticks ? (
          <div className={styles.scale} aria-hidden="true">
            {ticks.map((t) => (
              <span key={t} style={{ insetBlockEnd: `${pct(t)}%` }}>{t}</span>
            ))}
          </div>
        ) : null}
        <div className={styles.plot}>
          {columns.map((c) => {
            const h = c.value == null ? 0 : pct(c.value);
            const Cell = c.onSelect ? 'button' : 'div';
            return (
              <Cell key={c.label} className={styles.cell} data-picked={c.picked ? '' : undefined} data-empty={c.value == null ? '' : undefined} {...(c.onSelect ? { type: 'button' as const, onClick: c.onSelect, 'aria-label': c.name } : { role: 'img', 'aria-label': c.name })}>
                {c.value == null ? null : <span className={styles.column} style={{ blockSize: `${h}%` }} />}
                <span className={styles.pill} style={{ insetBlockEnd: `${h}%` }} aria-hidden="true">{c.value == null ? '-' : c.text}</span>
              </Cell>
            );
          })}
          {target != null ? (
            <span className={styles.line} style={{ insetBlockEnd: `${pct(target)}%` }} aria-hidden="true">
              {targetLabel ? <span className={styles.target} style={{ insetInlineStart: `${(room / columns.length) * 100}%` }}>{targetLabel}</span> : null}
            </span>
          ) : null}
        </div>
      </div>
      {showLabels ? (
        <div className={styles.labels} data-scale={ticks ? '' : undefined} aria-hidden="true">
          {columns.map((c) => (
            <span key={c.label} data-picked={c.picked ? '' : undefined}>{c.label}</span>
          ))}
        </div>
      ) : null}
      <table className={styles.srOnly}>
        <caption>{label}</caption>
        <tbody>
          {columns.map((c) => (
            <tr key={c.label}>
              <th scope="row">{c.label}</th>
              <td>{c.value == null ? 'Not measured' : c.text}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {summary ? <p id={`${id}-s`} className={styles.srOnly}>{summary}</p> : null}
    </div>
  );
}
