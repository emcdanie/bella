import React, { useState, type CSSProperties } from 'react';
import tokens from '../../tokens/bella.json';
import { ratio } from './A11yContrastTable';
import bellaLight from '../assets/brand/marks/bella-light.svg';
import bellaMark from '../assets/brand/marks/bella-stacked.svg';
import chipMark from '../assets/brand/marks/chip-stacked.svg';
import chipWordmark from '../assets/brand/marks/chip-wordmark.svg';
import Button from '../components/Button/Button';
import Card from '../components/Card/Card';
import { EASING_POINTS } from '../components/EasingCurve/EasingCurve';
import Icon from '../components/Icon/Icon';
import { GLYPHS } from '../components/Icon/registry';
import Tag from '../components/Tag/Tag';
import { Choice, CopyRow, Group, Mono, Name, Play, Stop, Well, breakable, play as s } from './PlayPage';

/* The fourteen playable pages (approved drawing 31 Dec 2026). Every colour,
 * size and time is read from tokens/bella.json; only the words are written here. */

type Entry = { $value: string };
const T = (tokens as unknown as { themes: Record<string, Record<string, Entry>> }).themes['chip-light'];
const val = (path: string) => String(T[path].$value);
const cssVar = (path: string) => `--${path.replace(/\./g, '-')}`;
const cap = (t: string) => t[0].toUpperCase() + t.slice(1);

/* ---------- Brand ---------- */

const SAY = ['Less context, not more', 'Nothing runs without my yes', 'One chart per question'];
const POSTER = [
  { id: 'blue', fill: '--color-brand-blue-300', use: 'Blue is for the main action.' },
  { id: 'pink', fill: '--color-brand-pink-300', use: 'Pink is for callouts and what you picked.' },
  { id: 'yellow', fill: '--color-utility-yellow-300', use: 'Yellow means it needs me.' },
  { id: 'ink', fill: '--color-neutral-900', use: 'Ink is for words.' },
  { id: 'paper', fill: '--color-brand-stone-100', use: 'Paper is the ground it all sits on.' },
];
const MOVES = [['pop', 'Pop'], ['slide', 'One by one'], ['draw', 'Draw']] as const;

export function BrandPage() {
  const [say, setSay] = useState(0);
  const [colour, setColour] = useState('blue');
  const [move, setMove] = useState<(typeof MOVES)[number][0]>('pop');
  const c = POSTER.find((p) => p.id === colour)!;
  /* the pink full stop needs another ground than pink */
  const stop = colour === 'pink' ? '.' : <Stop />;
  const words = SAY[say].split(' ');
  return (
    <Play
      title="Brand"
      lede="Make a poster. It can only come out as BELLA."
      n={4}
      pickTitle="Your poster"
      pick={
        <>
          <div className={`${s.poster} ${colour === 'ink' ? s.light : ''}`} style={{ background: `var(${c.fill})` }}>
            <p key={`${say} ${colour} ${move}`} className={s[move]}>
              {move === 'slide'
                ? words.map((w, i) => <React.Fragment key={w}><span style={{ '--i': i } as CSSProperties}>{w}{i === words.length - 1 ? stop : null}</span>{' '}</React.Fragment>)
                : <>{SAY[say]}{stop}</>}
            </p>
            <img src={bellaLight} alt="BELLA" />
          </div>
          <Name>{cap(colour)}</Name>
          <p>{c.use}</p>
          <p className={s.gap}>Short words. A full stop. It moves once, then rests.</p>
        </>
      }
    >
      <Group n={1} title="Say it" cols={3}>
        {SAY.map((t, i) => <Choice key={t} on={say === i} onPick={() => setSay(i)}>{t}</Choice>)}
      </Group>
      <Group n={2} title="Colour it" cols={5}>
        {POSTER.map((p) => <Choice key={p.id} on={colour === p.id} onPick={() => setColour(p.id)} fill={p.fill} knockout={p.id === 'ink'}>{cap(p.id)}</Choice>)}
      </Group>
      <Group n={3} title="Move it" cols={3}>
        {MOVES.map(([id, t]) => <Choice key={id} on={move === id} onPick={() => setMove(id)}>{t}</Choice>)}
      </Group>
    </Play>
  );
}

/* ---------- Colors ---------- */

const RAMPS = ([
  ['navy', 'brand.navy'], ['ochre', 'brand.ochre'], ['stone', 'brand.stone'], ['pink', 'brand.pink'], ['blue', 'brand.blue'],
  ['info blue', 'utility.blue'], ['green', 'utility.green'], ['red', 'utility.red'], ['yellow', 'utility.yellow'], ['neutral', 'neutral'],
] as const).map(([name, path]) => ({
  name,
  /* the nine even steps; the in-between hover steps are in the full list */
  steps: Object.keys(T).filter((p) => p.startsWith(`color.${path}.`) && /^[1-9]00$/.test(p.slice(`color.${path}.`.length))),
}));

export function ColorsPage() {
  const [pick, setPick] = useState('color.brand.blue.300');
  const name = `${RAMPS.find((r) => r.steps.includes(pick))!.name} ${pick.split('.').pop()}`;
  return (
    <Play
      title="Colors"
      lede="Pick a colour to see its name and value."
      n={2}
      pick={
        <>
          <Well style={{ background: `var(${cssVar(pick)})` }} />
          <Name>{cap(name)}</Name>
          <p className={s.mono}>{val(pick)}</p>
          <CopyRow code={`var(${cssVar(pick)})`} />
          <p className={s.act}>Parts use named colours, never a ramp step directly.</p>
        </>
      }
    >
      <Group n={1} title="Every ramp" cols={1}>
        <div>
          {RAMPS.map((r) => (
            <div key={r.name} className={s.ramp}>
              <span>{cap(r.name)}</span>
              <div>
                {r.steps.map((p) => (
                  <button key={p} type="button" className={s.step} style={{ background: `var(${cssVar(p)})` }} aria-pressed={pick === p} aria-label={`${r.name} ${p.split('.').pop()}`} onClick={() => setPick(p)} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </Group>
    </Play>
  );
}

/* ---------- Getting started ---------- */

const STEPS = [
  ['Install', 'Add BELLA to your project. Nothing looks different yet.', 'npm install --save-dev github:emcdanie/bella'],
  ['Sync', 'Copy its tokens into your own project.', 'cp node_modules/bella/tokens/bella.css lib/bella/bella.css'],
  ['Import', 'Load them once, at the top. Now your page can use them.', "import './lib/bella/bella.css'"],
  ['Check', 'Compare your copy with the original, so it never goes out of date.', 'cmp node_modules/bella/tokens/bella.css lib/bella/bella.css'],
];

export function StartPage() {
  const [step, setStep] = useState(0);
  const [name, what, code] = STEPS[step];
  const styled = step >= 2;
  return (
    <Play
      title="Getting started"
      lede="Four steps. Watch the page come to life."
      n={2}
      pickTitle="This step"
      pick={
        <>
          <Name>{name}</Name>
          <p>{what}</p>
          <CopyRow code={code} />
          <div className={s.act}>
            <Button variant="primary" className={s.btn} onClick={() => setStep((step + 1) % STEPS.length)}>{step < 3 ? 'Next step' : 'Start again'}</Button>
          </div>
        </>
      }
    >
      <Group n={1} title="Pick a step">
        {STEPS.map(([t], i) => <Choice key={t} on={step === i} onPick={() => setStep(i)}><span className={`${s.mono} ${s.numb}`}>{i + 1}</span>{t}</Choice>)}
      </Group>
      {/* a picture of the page being built, not a page to use */}
      <div className={s.web} data-theme="chip-light" data-bella-specimen inert>
        <div className={styled ? undefined : s.raw}>
          <p className={`${s.big} ${styled ? s.pop : ''}`} key={String(styled)}>Hello{styled ? <Stop /> : '.'}</p>
          <p>A page made with BELLA.</p>
          {styled ? <div className={s.act}><Button variant="primary">Press me</Button></div> : <span className={s.rawButton}>Press me</span>}
          {step === 1 ? (
            <p className={`${s.chips} ${s.slide}`}>
              {['brand-blue', 'brand-pink', 'utility-yellow', 'utility-green', 'brand-navy'].map((c, i) => <span key={c} style={{ '--i': i, background: `var(--color-${c}-300)` } as CSSProperties} />)}
            </p>
          ) : null}
          {step === 3 ? <div className={s.act}><Tag tone="success">Up to date</Tag></div> : null}
        </div>
      </div>
    </Play>
  );
}

/* ---------- Tokens ---------- */

const HUES = [['blue', 'brand'], ['pink', 'brand'], ['yellow', 'utility'], ['green', 'utility'], ['ochre', 'brand'], ['navy', 'brand']];

export function TokensPage() {
  const [hue, setHue] = useState('blue');
  const [corner, setCorner] = useState(12);
  const [space, setSpace] = useState(16);
  const ramp = `--color-${HUES.find(([h]) => h === hue)![1]}-${hue}`;
  const radius = `var(--border-radius-${corner})`;
  /* the real parts, with the same three values given to every token that uses them */
  const swapped = {
    '--color-background-brand': `var(${ramp}-300)`,
    '--border-radius-lg': radius,
    '--border-radius-card': radius,
    '--border-radius-sm': `var(--border-radius-${Math.min(corner, 16)})`,
    '--layout-card-padding': `min(var(--spacing-${space}), var(--pad-most, var(--spacing-32)))`,
    '--color-background-utility-info': `var(${ramp}-100)`,
    '--color-border-utility-info': `var(${ramp}-600)`,
    '--color-content-utility-info': 'var(--color-content-default)',
  } as CSSProperties;
  const gap = { gap: `min(var(--spacing-${space / 2}), var(--gap-most, var(--spacing-16)))` };
  return (
    <Play
      title="Tokens"
      lede="Change one value and every part follows."
      n={4}
      pickTitle="Your card"
      pick={
        <>
          <div style={swapped} className={s.moves} data-bella-specimen inert>
            <Card>
              <div className={s.cardGrid} style={gap}>
                <Tag tone="info">New</Tag>
                <span className={s.strong}>Publish the button</span>
                <span>One part changed.</span>
                <div className={s.cardRow} style={gap}>
                  <Button variant="primary">Yes</Button>
                  <Button>Skip</Button>
                </div>
              </div>
            </Card>
          </div>
          <Name>Three values, one card</Name>
          <p className={s.card2}>The parts never know the raw value, only its name.</p>
          <CopyRow code="var(--color-background-brand)" />
        </>
      }
    >
      <Group n={1} title="Brand colour" cols={6}>
        {HUES.map(([h, g]) => <Choice key={h} on={hue === h} onPick={() => setHue(h)} fill={`--color-${g}-${h}-300`}>{cap(h)}</Choice>)}
      </Group>
      <Group n={2} title="Corner" cols={5}>
        {[0, 8, 12, 16, 24].map((r) => <Choice key={r} on={corner === r} onPick={() => setCorner(r)} label={`Corner ${r}`}><span className={s.corner} style={{ borderStartStartRadius: `var(--border-radius-${r})` }} /><Mono>{r}</Mono></Choice>)}
      </Group>
      <Group n={3} title="Space">
        {[8, 16, 24, 32].map((g) => <Choice key={g} on={space === g} onPick={() => setSpace(g)} label={`Space ${g}`}><span className={s.gapPic} style={{ gap: `var(--spacing-${g / 2})` }}><span /><span /></span><Mono>{g}</Mono></Choice>)}
      </Group>
    </Play>
  );
}

/* ---------- Typography ---------- */

export function TypePage() {
  const [size, setSize] = useState(32);
  const [face, setFace] = useState<'lexend' | 'geist-mono'>('lexend');
  const [weight, setWeight] = useState(700);
  const words = face === 'lexend';
  return (
    <Play
      title="Typography"
      lede="Two typefaces. Pick a size and see it speak."
      n={4}
      pick={
        <>
          <Well height="calc(var(--spacing-64) * 3)">
            <p className={s.say} style={{ fontSize: `var(--typography-font-size-${size})`, fontFamily: `var(--typography-font-family-${face})`, fontWeight: `var(--typography-font-weight-${weight})` }}>
              {words ? <>Less context<Stop /></> : '16 of 16'}
            </p>
          </Well>
          <Name>Size {size}</Name>
          <p>{size === 16 ? 'The smallest text BELLA uses for reading.' : 'Sentence case, never all capitals.'}</p>
          <CopyRow code={`var(--typography-font-size-${size})`} />
        </>
      }
    >
      <Group n={1} title="Size" cols={6}>
        {[16, 20, 24, 28, 32, 40].map((z) => <Choice key={z} look="tall" height="calc(var(--size-28) * 4)" on={size === z} onPick={() => setSize(z)} label={`Size ${z}`}><span className={s.aa} style={{ fontSize: `var(--typography-font-size-${z})` }}>Aa</span><Mono>{z}</Mono></Choice>)}
      </Group>
      <Group n={2} title="Typeface" cols={2}>
        <Choice on={words} onPick={() => setFace('lexend')}>Lexend for words</Choice>
        <Choice on={!words} onPick={() => setFace('geist-mono')}><Mono>Geist Mono for numbers</Mono></Choice>
      </Group>
      <Group n={3} title="Weight" cols={2}>
        <Choice on={weight === 400} onPick={() => setWeight(400)}><span className={s.plain}>Regular, for reading</span></Choice>
        <Choice on={weight === 700} onPick={() => setWeight(700)}><span style={{ fontWeight: 'var(--typography-font-weight-700)' }}>Bold, for titles</span></Choice>
      </Group>
    </Play>
  );
}

/* ---------- Spacing and radius ---------- */

const steps = (path: string) => Object.keys(T).filter((p) => p.startsWith(`${path}.`) && /^(\d+|round)$/.test(p.slice(path.length + 1))).map((p) => p.slice(path.length + 1));
const SPACES = steps('spacing');
const CORNERS = steps('border.radius');

export function SpacePage() {
  const [space, setSpace] = useState('24');
  const [corner, setCorner] = useState('12');
  const radius = `var(--border-radius-${corner})`;
  return (
    <Play
      title="Spacing and radius"
      lede="Pull two blocks apart. Round their corners."
      n={3}
      pick={
        <>
          <Well>
            <div className={`${s.two} ${s.moves}`} style={{ gap: `var(--spacing-${space})` }}>
              <span style={{ borderRadius: radius }} />
              <span style={{ borderRadius: radius }} />
            </div>
          </Well>
          <Name>Space {space}, corner {corner}</Name>
          <p>Every space is a multiple of four.</p>
          <CopyRow code={`var(--spacing-${space})`} />
          <CopyRow code={`var(--border-radius-${corner})`} />
        </>
      }
    >
      <Group n={1} title="Space">
        {SPACES.map((g) => <Choice key={g} look="line" on={space === g} onPick={() => setSpace(g)} label={`Space ${g}`}><span className={`${s.mono} ${s.wide}`}>{g}</span><span className={s.bar1} style={{ '--b': `var(--spacing-${g})` } as CSSProperties} /></Choice>)}
      </Group>
      <Group n={2} title="Corner">
        {CORNERS.map((r) => <Choice key={r} look="small" on={corner === r} onPick={() => setCorner(r)} label={`Corner ${r}`}><span className={s.corner} style={{ borderStartStartRadius: `var(--border-radius-${r})` }} />{r === 'round' ? 'Round' : <Mono>{r}</Mono>}</Choice>)}
      </Group>
    </Play>
  );
}

/* ---------- Elevation ---------- */

const SHADOWS = [['sm', 'Small'], ['md', 'Medium'], ['lg', 'Large'], ['hover', 'Hover'], ['soft', 'Soft'], ['card-rest', 'Card at rest']];

export function ElevationPage() {
  const [shadow, setShadow] = useState('lg');
  return (
    <Play
      title="Elevation"
      lede="Pick a shadow and lift the card."
      n={2}
      pick={
        <>
          <Well height="calc(var(--size-28) * 7.5)" style={{ background: 'var(--color-brand-stone-100)' }}>
            <div key={shadow} className={`${s.lift} ${s.pop}`} style={{ boxShadow: `var(--shadow-${shadow})` }}><strong>Publish the button</strong><br />One part changed.</div>
          </Well>
          <Name>{SHADOWS.find(([id]) => id === shadow)![1]}</Name>
          <p>The softer and wider the shadow, the higher the card sits.</p>
          <CopyRow code={`var(--shadow-${shadow})`} />
        </>
      }
    >
      <Group n={1} title="Every shadow" cols={3}>
        {SHADOWS.map(([id, t]) => <Choice key={id} look="tall" shade height="calc(var(--size-28) * 6)" on={shadow === id} onPick={() => setShadow(id)}><span className={s.card1} style={{ boxShadow: `var(--shadow-${id})` }} />{t}</Choice>)}
      </Group>
    </Play>
  );
}

/* ---------- Motion ---------- */

const SPEEDS = [[150, 'Quick'], [250, 'Easy'], [450, 'Clear'], [900, 'Slow']] as const;
const FEELS = [['standard', 'Standard'], ['out', 'Settle'], ['draw', 'Draw'], ['pop', 'Pop']] as const;

/* one easing as its curve, drawn from the token's own points */
function Curve({ feel }: { feel: (typeof FEELS)[number][0] }) {
  const [x1, y1, x2, y2] = EASING_POINTS[feel];
  return <svg className={s.curve} viewBox="0 0 64 64" aria-hidden="true" data-bella-diagram=""><path d={`M0 64C${x1 * 64} ${64 - y1 * 64} ${x2 * 64} ${64 - y2 * 64} 64 0`} /></svg>;
}

export function MotionPage() {
  const [speed, setSpeed] = useState<number>(450);
  const [feel, setFeel] = useState<(typeof FEELS)[number][0]>('pop');
  const [run, setRun] = useState(0);
  return (
    <Play
      title="Motion"
      lede="Pick a speed and a feel, then watch it go."
      n={3}
      pick={
        <>
          <Well><span key={`${speed} ${feel} ${run}`} className={`${s.ball} ${s.roll}`} style={{ '--d': `var(--motion-duration-${speed})`, '--e': `var(--motion-easing-${feel})` } as CSSProperties} /></Well>
          <Name>{FEELS.find(([id]) => id === feel)![1]}, {SPEEDS.find(([ms]) => ms === speed)![1].toLowerCase()}</Name>
          <p>It plays once, then rests. With reduced motion it does not move.</p>
          <div className={s.act}><Button variant="primary" className={s.btn} onClick={() => setRun(run + 1)}>Play again</Button></div>
          <CopyRow code={`var(--motion-duration-${speed})`} />
        </>
      }
    >
      <Group n={1} title="Speed">
        {SPEEDS.map(([ms, t]) => <Choice key={ms} look="tall" height="calc(var(--size-28) * 4)" on={speed === ms} onPick={() => setSpeed(ms)}>{t}</Choice>)}
      </Group>
      <Group n={2} title="Feel">
        {FEELS.map(([id, t]) => <Choice key={id} look="tall" height="calc(var(--size-36) * 4)" on={feel === id} onPick={() => setFeel(id)}><Curve feel={id} />{t}</Choice>)}
      </Group>
    </Play>
  );
}

/* ---------- Icons ---------- */

const LINE_ICONS = Object.keys(GLYPHS) as (keyof typeof GLYPHS)[];
const spaced = (n: string) => n.replace(/([a-z])([A-Z])/g, '$1 $2');

export function IconsPage() {
  const [icon, setIcon] = useState<keyof typeof GLYPHS>('Heart');
  const big = 'calc(var(--size-24) * 4)';
  return (
    <Play
      title="Icons"
      lede="One set. Pick an icon to see it up close."
      n={2}
      pick={
        <>
          <Well><Icon key={icon} name={icon} style={{ width: big, height: big }} className={`${s.pop} ${s.whole}`} /></Well>
          <Name>{spaced(icon)}</Name>
          <p className={s.sizes}>
            {([['sm', 16], ['md', 20], ['lg', 24]] as const).map(([size, px]) => <span key={size}><Icon name={icon} size={size} /><Mono>{px}</Mono></span>)}
          </p>
          <CopyRow code={`<Icon name="${icon}" />`} />
        </>
      }
    >
      <Group n={1} title="Every icon" cols={1}>
        <div className={s.icons}>
          {LINE_ICONS.map((n) => <Choice key={n} on={icon === n} onPick={() => setIcon(n)} label={spaced(n)}><Icon name={n} size="lg" /></Choice>)}
        </div>
      </Group>
    </Play>
  );
}

/* ---------- Logo and marks ---------- */

const MARKS = [
  { id: 'bella', src: bellaMark, file: 'bella-stacked.svg', use: 'BELLA, the system' },
  { id: 'chip', src: chipMark, file: 'chip-stacked.svg', use: 'CHIP, the app' },
  { id: 'word', src: chipWordmark, file: 'chip-wordmark.svg', use: 'CHIP, as a word' },
];

export function LogoPage() {
  const [mark, setMark] = useState('bella');
  const [size, setSize] = useState(96);
  const m = MARKS.find((x) => x.id === mark)!;
  const ok = size >= 32;
  const height = size === 96 ? 'calc(var(--size-24) * 4)' : `var(--${size === 64 ? 'spacing' : 'size'}-${size})`;
  return (
    <Play
      title="Logo and marks"
      lede="Pick a mark, then shrink it."
      n={3}
      pick={
        <>
          <Well><img key={`${mark} ${size}`} className={`${s.pop} ${s.whole}`} src={m.src} alt={m.use} style={{ height }} /></Well>
          <Name>{ok ? 'Reads well' : 'Too small'}</Name>
          <p>{ok ? 'Use the mark as it is. Never redraw or recolour it.' : 'Never put a mark below 32. The letters close up.'}</p>
          <div className={s.act}><Button variant="primary" className={s.btn} onClick={() => Object.assign(document.createElement('a'), { href: m.src, download: m.file }).click()}>Download</Button></div>
        </>
      }
    >
      <Group n={1} title="Which mark" cols={3}>
        {MARKS.map((x) => <Choice key={x.id} look="tall" height="calc(var(--spacing-64) * 3)" on={mark === x.id} onPick={() => setMark(x.id)}><img className={s.mark} src={x.src} alt="" />{x.use}</Choice>)}
      </Group>
      <Group n={2} title="How big">
        {[96, 64, 32, 20].map((z) => <Choice key={z} on={size === z} onPick={() => setSize(z)} label={`Size ${z}`}><Mono>{z}</Mono></Choice>)}
      </Group>
    </Play>
  );
}

/* ---------- Responsiveness ---------- */

const SCREENS = [
  { id: 'phone', range: `Below ${val('breakpoint.640')}`, what: 'One column.', cols: 1, width: '34%' },
  { id: 'tablet', range: `From ${val('breakpoint.640')}`, what: 'Two columns start to fit.', cols: 2, width: '56%' },
  { id: 'desktop', range: `From ${val('breakpoint.768')}`, what: 'The usual layout, with several columns.', cols: 3, width: '78%' },
  { id: 'wide', range: `From ${val('breakpoint.1024')}`, what: 'Room for the biggest headings.', cols: 4, width: '100%' },
];

export function ResponsivePage() {
  const [screen, setScreen] = useState('tablet');
  const b = SCREENS.find((x) => x.id === screen)!;
  return (
    <Play
      title="Responsiveness"
      lede="Stretch the screen. The parts fill it."
      n={2}
      pickTitle="This screen"
      pick={
        <>
          <Name>{cap(b.id)}</Name>
          <p className={s.mono}>{b.range}</p>
          <p className={s.gap}>{b.what}</p>
          <p className={s.act}>Parts never set their own screen sizes. They fill the space the page gives them.</p>
        </>
      }
    >
      <Group n={1} title="Screen">
        {SCREENS.map((x) => <Choice key={x.id} on={screen === x.id} onPick={() => setScreen(x.id)}>{cap(x.id)}</Choice>)}
      </Group>
      <div className={s.screen} style={{ width: b.width, gridTemplateColumns: `repeat(${b.cols}, 1fr)` }} aria-hidden="true">
        {Array.from({ length: b.cols * 2 }, (_, i) => <span key={i} />)}
      </div>
    </Play>
  );
}

/* ---------- Accessibility ---------- */

const WORDS = [
  { id: 'ink', name: 'Ink', path: 'color.neutral.900', knockout: true },
  { id: 'white', name: 'White', path: 'color.neutral.white' },
  { id: 'navy', name: 'Deep blue', path: 'color.brand.blue.700', knockout: true },
  { id: 'pink', name: 'Pink', path: 'color.brand.pink.600', knockout: true },
  { id: 'yellow', name: 'Yellow', path: 'color.utility.yellow.300' },
];
const GROUNDS = [
  { id: 'white', name: 'White', path: 'color.neutral.white' },
  { id: 'paper', name: 'Paper', path: 'color.brand.stone.100' },
  { id: 'blue', name: 'Blue', path: 'color.brand.blue.300' },
  { id: 'pink', name: 'Pink', path: 'color.brand.pink.300' },
  { id: 'ink', name: 'Ink', path: 'color.neutral.900', knockout: true },
];
const PROMISES = [['Words', '7 to 1 or more'], ['Marks', '3 to 1 or more'], ['Buttons', '44 tall or more']];

export function AccessibilityPage() {
  const [word, setWord] = useState('ink');
  const [ground, setGround] = useState('blue');
  const w = WORDS.find((x) => x.id === word)!, g = GROUNDS.find((x) => x.id === ground)!;
  const r = ratio(val(w.path), val(g.path));
  const ok = r >= 7;
  return (
    <Play
      title="Accessibility"
      lede="Mix two colours. Can everyone read it?"
      n={4}
      pickTitle="Your pair"
      pick={
        <>
          <Well style={{ background: `var(${cssVar(g.path)})` }}><span className={s.read} style={{ color: `var(${cssVar(w.path)})` }}>Can you read me?</span></Well>
          <Name>{ok ? 'Yes, everyone can' : r >= 4.5 ? 'Some people cannot' : 'Hard to read'}</Name>
          {/* rounded down, so a near miss never reads as a pass */}
          <p className={s.mono}>{(Math.floor(r * 10) / 10).toFixed(1)} to 1</p>
          <p className={s.gap}>{ok ? 'This pair passes BELLA’s bar for words.' : 'Words in BELLA need 7 to 1.'}</p>
        </>
      }
    >
      <Group n={1} title="Words" cols={5}>
        {WORDS.map((x) => <Choice key={x.id} on={word === x.id} onPick={() => setWord(x.id)} fill={cssVar(x.path)} knockout={x.knockout}>{x.name}</Choice>)}
      </Group>
      <Group n={2} title="Ground" cols={5}>
        {GROUNDS.map((x) => <Choice key={x.id} on={ground === x.id} onPick={() => setGround(x.id)} fill={cssVar(x.path)} knockout={x.knockout}>{x.name}</Choice>)}
      </Group>
      <Group n={3} title="What BELLA promises" cols={3}>
        {PROMISES.map(([t, bar]) => <div key={t} className={s.info}>{t}<Mono>{bar}</Mono></div>)}
      </Group>
    </Play>
  );
}

/* ---------- How BELLA changes ---------- */

const WHERE = [
  { id: 'raw', name: 'A plain value', what: 'It is one step on a scale, like a blue or a gap.', go: 'Give it a value name', eg: 'brand.blue.300' },
  { id: 'role', name: 'A job', what: 'It does a job that can change between light and dark.', go: 'Give it a job name', eg: 'background.brand' },
  { id: 'part', name: 'Just one part', what: 'Only one part will ever use it.', go: 'Give it a part name', eg: 'button.sm.min-height' },
  { id: 'none', name: 'Not sure', what: 'None of these fit.', go: 'Stop and ask' },
];

export function ChangePage() {
  const [where, setWhere] = useState('raw');
  const w = WHERE.find((x) => x.id === where)!;
  return (
    <Play
      title="How BELLA changes"
      lede="You have a new value. Where does it go?"
      n={2}
      pickTitle="Where it goes"
      pick={
        <>
          <Well><span key={where} className={`${s.pop} ${s.mono} ${s.token}`}>{breakable(w.eg ?? '?')}</span></Well>
          <Name>{w.go}</Name>
          <p>{w.eg ? 'Each name points down to the one below: part, then job, then value.' : 'A guess here is how a system drifts.'}</p>
          <p className={s.act}>One person says yes to every change.</p>
        </>
      }
    >
      <Group n={1} title="What is it?" cols={2} list>
        {WHERE.map((x) => <Choice key={x.id} look="tall" height="calc(var(--spacing-44) * 4)" on={where === x.id} onPick={() => setWhere(x.id)}><span className={s.strong}>{x.name}</span><span className={s.plain}>{x.what}</span></Choice>)}
      </Group>
    </Play>
  );
}

/* ---------- The gate ---------- */

const CHECKS = [
  ['Files read', 'Every token file opens without errors.'],
  ['Build', 'The code is made again from the source.'],
  ['No drift', 'What was made matches what is saved.'],
  ['Parts match', 'Each part does what its contract says.'],
  ['It works', 'Keyboard, focus and states are tried out.'],
  ['Accessible', 'Serious accessibility faults stop the change.'],
  ['Light and dark', 'Light pages are light, dark pages are dark.'],
  ['Looks the same', 'Pictures catch a change nobody mentioned.'],
  ['Craft', 'Catches the faults a picture cannot see.'],
  ['Safe tools', 'No tool with a serious known risk.'],
];

export function GatePage() {
  const [check, setCheck] = useState(0);
  return (
    <Play
      title="The gate"
      lede="Ten checks stand between a change and the public."
      n={2}
      pickTitle="This check"
      pick={
        <>
          <Well height="calc(var(--spacing-40) * 3)"><span key={check} className={`${s.pop} ${s.mono} ${s.huge}`}>{check + 1}</span></Well>
          <Name>{CHECKS[check][0]}</Name>
          <p>{CHECKS[check][1]}</p>
          <p className={s.gap}>If it fails, the change stops here.</p>
          <div className={s.act}><Button variant="primary" className={s.btn} onClick={() => setCheck((check + 1) % CHECKS.length)}>Next check</Button></div>
        </>
      }
    >
      <Group n={1} title="Every check" cols={2} list>
        {CHECKS.map(([t], i) => <Choice key={t} look="line" on={check === i} onPick={() => setCheck(i)}><span className={`${s.mono} ${s.numb}`}>{i + 1}</span>{t}</Choice>)}
      </Group>
    </Play>
  );
}
