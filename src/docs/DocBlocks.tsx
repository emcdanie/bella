import React, { useEffect, useState, type ComponentType, type ReactNode } from 'react';
import {
  Title,
  Description,
  Primary,
  Controls,
  ArgTypes,
  Stories,
  useOf,
} from '@storybook/addon-docs/blocks';
import yaml from 'js-yaml';
import Kbd from '../components/Kbd/Kbd';
import Trailing from '../components/Trailing/Trailing';
import contracts from '../../tokens/contracts.json';
import kit from './DocsKit.module.css';

/* Shared building blocks for the doc pages. Tokens only: every colour,
 * space, and radius is a semantic or primitive custom property, so the
 * blocks flip with [data-theme] like everything else. The page anatomy
 * these implement is recorded at the end of the Governance page. */

/** H1 + one-paragraph standfirst. Every doc page opens with this. */
export function PageIntro({ title, children }: { title: string; children: ReactNode }) {
  return (
    <header style={{ marginBottom: 'var(--spacing-32)' }}>
      <h1>{title}</h1>
      <p
        style={{
          fontSize: 'var(--typography-font-size-22)',
          lineHeight: 'var(--typography-line-height-150)',
          color: 'var(--color-content-body)',
          maxWidth: '65ch',
          margin: 0,
        }}
      >
        {children}
      </p>
    </header>
  );
}

const panelStyle: React.CSSProperties = {
  background: 'var(--color-background-surface)',
  border: '1px solid var(--color-border-default)',
  borderRadius: 'var(--border-radius-12)',
  padding: 'var(--spacing-16) var(--spacing-20)',
};

const dodontLabelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: 'var(--typography-font-size-18)',
  fontWeight: 700,
  letterSpacing: 'var(--typography-letter-spacing-0)',
  marginBottom: 'var(--spacing-12)',
};

function DoDontList({ items }: { items: string[] }) {
  return (
    <ul style={{ margin: 0, paddingLeft: 'var(--spacing-20)' }}>
      {items.map((item) => (
        <li
          key={item}
          style={{
            fontSize: 'var(--typography-body-default-font-size)',
            lineHeight: 'var(--typography-line-height-150)',
            color: 'var(--color-content-default)',
            marginBottom: 'var(--spacing-8)',
          }}
        >
          {item}
        </li>
      ))}
    </ul>
  );
}

/** Paired examples. Typographic, not colour-coded: status colours are
 * non-text roles and the accent is a fill, so the labels carry the
 * meaning. */
export function DoDont({ doItems, dontItems }: { doItems: string[]; dontItems: string[] }) {
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
        gap: 'var(--spacing-20)',
        margin: 'var(--spacing-24) 0',
      }}
    >
      <div style={panelStyle}>
        <span style={{ ...dodontLabelStyle, color: 'var(--color-content-default)' }}>Do</span>
        <DoDontList items={doItems} />
      </div>
      <div style={{ ...panelStyle, borderStyle: 'dashed' }}>
        <span style={{ ...dodontLabelStyle, color: 'var(--color-content-subtle)' }}>
          Don&apos;t
        </span>
        <DoDontList items={dontItems} />
      </div>
    </div>
  );
}

/** Inline token reference. Accepts a dotted token path (color.brand.ochre)
 * or a CSS custom property (--color-brand-ochre-300). Colour tokens get a live
 * swatch driven by the token's own custom property, so it flips with the
 * theme. */
export function TokenChip({ token }: { token: string }) {
  const cssVar = token.startsWith('--') ? token : '--' + token.replace(/\./g, '-');
  const isColor = token.startsWith('color.') || token.startsWith('--color');
  return (
    <code
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 'var(--spacing-4)',
        background: 'var(--color-background-subtle)',
        border: '1px solid var(--color-border-subtle)',
        borderRadius: 'var(--border-radius-4)',
        padding: '1px var(--spacing-8)',
        fontFamily: 'var(--typography-font-family-geist-mono)',
        fontSize: 'var(--typography-font-size-18)',
        color: 'var(--color-content-default)',
        whiteSpace: 'nowrap',
      }}
    >
      {isColor && (
        <span
          aria-hidden="true"
          data-bella-specimen
          style={{
            display: 'inline-block',
            width: 12,
            height: 12,
            borderRadius: 'var(--border-radius-4)',
            background: `var(${cssVar})`,
            border: '1px solid var(--color-border-strong)',
            flexShrink: 0,
          }}
        />
      )}
      {token}
    </code>
  );
}

const sectionHeadStyle: React.CSSProperties = {
  fontSize: 'var(--typography-font-size-22)',
  fontWeight: 700,
  margin: 'var(--spacing-32) 0 var(--spacing-16)',
};

type Measured = { part: string; bar: number | null; ratios: Record<string, number> };
const plain = (s: string) => s.replace(/[^a-z0-9]/gi, '').toLowerCase();
/* The figures BELLA's build wrote into the part's contract, as one line: one figure a name, its lowest in any theme
   (a name can use one colour in BELLA's themes and another in Chip's). */
function contrastLine(title = ''): string | null {
  const name = plain(title.split('/').pop() ?? '');
  const all = (contracts as any).component as Record<string, any>;
  const key = Object.keys(all).find((k) => plain(k) === name);
  const rows: Measured[] = (key && all[key].$extensions?.bella?.contrast) || [];
  if (!rows.length) return null;
  const lowest = new Map<string, number>();
  for (const r of rows) lowest.set(r.part, Math.min(lowest.get(r.part) ?? Infinity, ...Object.values(r.ratios)));
  return `Contrast, the lowest of the themes: ${[...lowest].map(([part, ratio]) => `${part} ${ratio.toFixed(2)}:1`).join('; ')}.`;
}

/** The component autodocs template (page anatomy, Governance page):
 * description verbatim from the committed source, live primary story, props
 * table, tokens consumed, a11y notes, then the remaining stories. Later
 * components opt in with parameters.docs.page and parameters.bellaDocs. */
export function ComponentDocsPage() {
  const resolved = useOf<'meta'>('meta');
  const parameters =
    resolved.type === 'meta' ? (resolved.preparedMeta?.parameters ?? {}) : {};
  const bellaDocs = (parameters.bellaDocs ?? {}) as { tokens?: string[]; a11y?: string };
  const contrast = contrastLine(resolved.type === 'meta' ? resolved.preparedMeta?.title : '');
  return (
    <>
      <Title />
      <Description />
      {/* sidebar preview (2 Dec 2026): where merged pages' content will live */}
      <Primary />
      <Controls />
      {bellaDocs.tokens && bellaDocs.tokens.length > 0 && (
        <>
          <h3 style={sectionHeadStyle}>Tokens consumed</h3>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--spacing-8)' }}>
            {bellaDocs.tokens.map((t) => (
              <TokenChip key={t} token={t} />
            ))}
          </div>
        </>
      )}
      {bellaDocs.a11y && (
        <>
          <h3 style={sectionHeadStyle}>Accessibility</h3>
          <p
            style={{
              fontSize: 'var(--typography-body-default-font-size)',
              lineHeight: 'var(--typography-line-height-150)',
              maxWidth: '70ch',
            }}
          >
            {bellaDocs.a11y}
          </p>
          {contrast && (
            <p style={{ fontSize: 'var(--typography-body-default-font-size)', lineHeight: 'var(--typography-line-height-150)', maxWidth: '70ch' }}>{contrast}</p>
          )}
        </>
      )}
      <Stories />
    </>
  );
}

/* ---------- reading aids (2 Dec 2026) ----------
 * Storybook pages read the way CHIP does: a summary first, short blocks with a
 * bold label, and the two or three key words of each block marked with the
 * blue highlighter: a see-through brand-blue band under the lower part of the
 * words, as in CHIP's History and the brand book (2 Dec 2026, replaces the
 * yellow fill). The band is the blue wash token, so ink keeps its contrast. */

export function Mark({ children }: { children: ReactNode }) {
  return (
    <mark
      style={{
        background:
          'linear-gradient(to bottom, transparent 55%, var(--color-background-wash-blue-strong) 55%, var(--color-background-wash-blue-strong) 92%, transparent 92%)',
        color: 'var(--color-content-default)',
        fontWeight: 'var(--typography-font-weight-600)' as React.CSSProperties['fontWeight'],
        padding: 0,
        WebkitBoxDecorationBreak: 'clone',
        boxDecorationBreak: 'clone',
      }}
    >
      {children}
    </mark>
  );
}

/** Marks each of `phrases` where it appears in `text` (first match each). */
export function markText(text: string, phrases: string[] = []): ReactNode {
  const hits = phrases.filter((p) => p && text.includes(p));
  if (!hits.length) return text;
  const re = new RegExp(`(${hits.map((h) => h.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`);
  return text.split(re).map((part, i) => (hits.includes(part) ? <Mark key={i}>{part}</Mark> : part));
}

/* the reading column: the body measure token */
const readable: React.CSSProperties = { maxWidth: 'var(--layout-measure-body)' };

/* ---------- the spec-driven component page (2 Dec 2026) ----------
 * Storybook docs are generated, never typed: every line on this page comes
 * from the part's spec (specs/components/<Name>.spec.yaml, passed in as
 * parameters.bellaDocs.spec) or from the code (props table, stories).
 * Button is the first page on it; other parts opt in the same way. */

type Spec = {
  name: string;
  links?: { storyTitle?: string };
  a11y?: { keyboard?: { key: string }[] };
  guidance?: {
    lead?: string;
    whenToUse?: { task: string; answer: string; visual?: string; kind: string }[];
    doDontIntro?: string;
    doDont?: { do: DoDontSide; dont: DoDontSide }[];
    a11yRule?: string;
    a11yChips?: { kind: string; value: string }[];
    keyWords?: string[];
  };
};

/* One side of a Do / Don't pair, as the spec writes it for both Figma (figma-doc-fill) and
 * Storybook: the rule is the caption; the picture is the part with Figma's variant props (vp)
 * and its label (text), or a row of them (row) when the picture needs more than one part. */
type DoDontPicture = { vp?: Record<string, string | boolean>; text?: string };
type DoDontSide = DoDontPicture & { rule: string; row?: DoDontPicture[]; nestCard?: boolean };

/* Figma variant props to code props: state is reached by use, never set, so it is dropped */
const codeProps = (vp: DoDontPicture['vp'] = {}) =>
  Object.fromEntries(Object.entries(vp).filter(([k]) => k !== 'state'));

/** Docs Kit "Do / Don't" section, a copy of the Figma Docs Kit card on the Button doc page:
 * one stone stage of white cards, each the real part, a green or red rule, the mark and the
 * rule as caption. Words and pictures come from the spec's guidance.doDont. */
export function DoDontSection({
  pairs,
  intro,
  Part,
}: {
  pairs: { do: DoDontSide; dont: DoDontSide }[];
  intro?: string;
  Part?: ComponentType<Record<string, unknown>>;
}) {
  const picture = (p: DoDontPicture & { nestCard?: boolean }, i: number) =>
    Part ? (
      <Part key={i} {...codeProps(p.vp)}>
        {p.nestCard ? (
          <Part {...codeProps(p.vp)}>{p.text}</Part>
        ) : (
          p.text
        )}
      </Part>
    ) : (
      <span key={i}>{p.text}</span>
    );
  return (
    <section className={`sb-unstyled ${kit.section}`} aria-labelledby="do-and-dont">
      <div className={kit.panel}>
        <h2 id="do-and-dont" className={kit.title}>
          Do / Don&rsquo;t
        </h2>
        {intro ? <p className={kit.intro}>{intro}</p> : null}
        <div className={kit.stage}>
          {pairs.flatMap((pair) =>
            ([
              ['do', '\u2713 Do', pair.do],
              ['dont', '\u2715 Don\u2019t', pair.dont],
            ] as const).map(([kind, mark, side]) => (
              <div key={kind + side.rule} className={`${kit.card} ${kit[kind]}`}>
                <div className={kit.picture}>{(side.row ?? [side]).map(picture)}</div>
                <div className={kit.rule} aria-hidden="true" />
                <div className={kit.words}>
                  <p className={kit.mark}>{mark}</p>
                  <p className={kit.caption}>{side.rule}</p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </section>
  );
}

/* every spec, loaded only when a page links to it */
const specLoaders = import.meta.glob('../../specs/components/*.spec.yaml', { query: '?raw', import: 'default' }) as Record<
  string,
  () => Promise<string>
>;

/* a story title to its docs id, the way Storybook makes ids */
const docsId = (title: string) => `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}--docs`;

function useDocsLinks(names: string[]) {
  const [links, setLinks] = useState<Record<string, string>>({});
  const key = names.join(',');
  useEffect(() => {
    let live = true;
    Promise.all(
      names.map(async (n) => {
        const load = specLoaders[`../../specs/components/${n}.spec.yaml`];
        if (!load) return [n, null] as const;
        const spec = yaml.load(await load()) as Spec;
        return [n, spec.links?.storyTitle ? `./?path=/docs/${docsId(spec.links.storyTitle)}` : null] as const;
      })
    ).then((pairs) => {
      if (live) setLinks(Object.fromEntries(pairs.filter(([, h]) => h)) as Record<string, string>);
    });
    return () => {
      live = false;
    };
  }, [key]);
  return links;
}

const KEY_RE = /^(Arrow keys|Enter|Space|Escape|Tab|Home|End|ArrowLeft|ArrowRight|ArrowUp|ArrowDown|Type)\b\s*(.*)$/;

/* "When to use": two flat columns on the page ground (Calm look, 4 Dec 2026: no raised
 * cards on a docs page except the story preview) */
const stage: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))',
  gap: 'var(--layout-gutter)',
  margin: 'var(--spacing-16) 0 var(--spacing-32)',
};

const lineStyle: React.CSSProperties = {
  margin: 0,
  fontSize: 'var(--typography-body-default-font-size)',
  lineHeight: 'var(--typography-line-height-150)',
  color: 'var(--color-content-body)',
};

export function SpecDocsPage() {
  const resolved = useOf<'meta'>('meta');
  const meta = resolved.type === 'meta' ? resolved.preparedMeta : undefined;
  const raw = (meta?.parameters?.bellaDocs as { spec?: string } | undefined)?.spec ?? '';
  const spec = (raw ? yaml.load(raw) : {}) as Spec;
  const Part = meta?.component as ComponentType<{ children?: ReactNode }> | undefined;
  const g = spec.guidance ?? {};
  const kw = g.keyWords ?? [];
  const use = (g.whenToUse ?? []).filter((w) => w.kind === 'This one');
  const instead = (g.whenToUse ?? []).filter((w) => w.kind !== 'This one');
  const links = useDocsLinks(instead.map((w) => w.visual).filter(Boolean) as string[]);
  /* the crumb: where the part sits in the side menu, e.g. "Components / Actions" */
  const crumb = (meta?.title ?? '').split('/').slice(0, -1).join(' / ');
  const keys = (spec.a11y?.keyboard ?? []).map((k) => {
    const m = k.key.match(KEY_RE);
    return m ? { key: m[1], does: m[2] } : { key: k.key, does: '' };
  });
  return (
    <>
      {crumb ? <p className="bella-crumb">{crumb}</p> : null}
      <Title />
      {g.lead ? (
        <p style={{ ...lineStyle, ...readable, fontSize: 'var(--typography-font-size-20)', margin: 'var(--spacing-16) 0 0' }}>{markText(g.lead, kw)}</p>
      ) : null}
      <Primary />

      <h2 id="when-to-use">When to use</h2>
      <div style={stage}>
        <div>
          <h3 style={{ margin: '0 0 var(--spacing-12)' }}>Use {spec.name}</h3>
          {use.map((w) => (
            <p key={w.task} style={lineStyle}>
              {markText(w.task, kw)}
            </p>
          ))}
        </div>
        <div>
          <h3 style={{ margin: '0 0 var(--spacing-12)' }}>Use something else</h3>
          {instead.map((w) =>
            w.visual && links[w.visual] ? (
              <a
                key={w.task}
                href={links[w.visual]}
                target="_top"
                data-bella-row
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--spacing-12)', minHeight: 'var(--spacing-44)', textDecoration: 'none', color: 'var(--color-content-default)' }}
              >
                <span style={lineStyle}>
                  {w.task}: <strong style={{ color: 'var(--color-content-default)' }}>{w.visual}</strong>
                </span>
                <Trailing icon="NavArrowRight" />
              </a>
            ) : (
              <p key={w.task} style={lineStyle}>
                {w.task}: <strong>{w.visual}</strong>
              </p>
            )
          )}
        </div>
      </div>

      {g.doDont?.length ? (
        <DoDontSection pairs={g.doDont} intro={g.doDontIntro} Part={Part as ComponentType<Record<string, unknown>> | undefined} />
      ) : null}

      <h2 id="accessibility">Accessibility</h2>
      <h3 id="keyboard">Keyboard</h3>
      <table>
        <thead>
          <tr>
            <th scope="col">Key</th>
            <th scope="col">What it does</th>
          </tr>
        </thead>
        <tbody>
          {keys.map((k) => (
            <tr key={k.key + k.does}>
              <td>
                <Kbd keys={[k.key]} />
              </td>
              <td>{k.does}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {g.a11yRule ? (
        <p style={{ ...lineStyle, ...readable, marginTop: 'var(--spacing-16)' }}>
          <strong style={{ color: 'var(--color-content-default)' }}>What to do:</strong> {markText(g.a11yRule, kw)}
        </p>
      ) : null}
      {(g.a11yChips ?? []).filter((c) => c.kind === 'Role' || c.kind === 'Name').map((c) => (
        <p key={c.kind} style={lineStyle}>
          <strong style={{ color: 'var(--color-content-default)' }}>{c.kind}:</strong> {c.value}
        </p>
      ))}

      <h2 id="properties">Properties</h2>
      {/* the props table scrolls inside its own box on a phone, never the page */}
      <div style={{ overflowX: 'auto', maxWidth: '100%' }}>
        <ArgTypes />
      </div>

      <Stories title="Examples" includePrimary={false} />
    </>
  );
}
