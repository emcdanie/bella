import React, { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor } from 'storybook/test';
import Stage from './Stage';
import Button from '../Button/Button';
import BoardLane from '../BoardLane/BoardLane';
import TaskCard from '../TaskCard/TaskCard';
import PartRow from '../PartRow/PartRow';
import cssRaw from './Stage.module.css?raw';
import componentContract from '../../../tokens/contracts.json';
import { ComponentDocsPage } from '../../docs/DocBlocks';

const consumedTokens = Array.from(
  new Set((cssRaw.match(/var\((--[a-z0-9-]+)/g) ?? []).map((m) => m.slice('var('.length)))
).sort();

const contract = (componentContract as any).component?.stage?.$extensions?.bella ?? {};

const meta: Meta<typeof Stage> = {
  title: 'Patterns/Annotating a picture/Stage',
  component: Stage,
  parameters: {
    docs: { page: ComponentDocsPage },
    bellaDocs: { tokens: consumedTokens, a11y: contract.a11y },
  },
  argTypes: {
    grid: { control: 'inline-radio' },
    className: { control: false },
    style: { control: false },
    children: { control: false },
  },
  args: { grid: 'dots' },
  render: (args) => (
    <Stage {...args} style={{ blockSize: 'calc(var(--spacing-80) * 4)' }}>
      <Button variant="primary">Push</Button>
    </Stage>
  ),
};
export default meta;

type Story = StoryObj<typeof Stage>;

export const Playground: Story = {};

/** caption (26 Nov 2026, CHIP Components): what the stage shows, one line in its top-left corner, 16 in. */
export const Caption: Story = {
  args: { caption: 'Primary · md · rest', label: 'Button on the stage' },
  play: async ({ canvasElement }) => {
    const stage = canvasElement.querySelector('[data-bella-component="stage"]') as HTMLElement;
    const cap = await waitFor(() => stage.querySelector('p') as HTMLElement);
    await expect(cap.textContent).toBe('Primary · md · rest');
    const s = stage.getBoundingClientRect();
    const c = cap.getBoundingClientRect();
    await expect(Math.round(c.left - s.left)).toBe(16);
    await expect(Math.round(c.top - s.top)).toBe(16);
  },
};

/** outline and readout (CHIP Components right panel, 1 Dec 2026): the picked piece outlined in the selection blue with its
 *  tag, in the part's own pixels from the centre (here the whole 2x Button), and the zoom shown in the bottom-right corner. */
export const OutlineAndReadout: Story = {
  tags: ['!dev'],
  render: () => {
    const scale = 2;
    return (
      <Stage
        label="Button on the stage"
        caption="Primary · rest"
        scale={scale}
        readout="200%"
        outline={{ x: 0, y: 0, width: 82, height: 44, label: 'Box · 44 tall · background/brand' }}
        style={{ blockSize: 'calc(var(--spacing-80) * 5)' }}
      >
        <span style={{ display: 'inline-flex' }}>
          <Button variant="primary">Send</Button>
        </span>
      </Stage>
    );
  },
  play: async ({ canvasElement }) => {
    const stage = canvasElement.querySelector('[data-bella-component="stage"]') as HTMLElement;
    const hl = await waitFor(() => stage.querySelector('[data-bella-component="anatomy-highlight"]') as HTMLElement);
    const r = hl.getBoundingClientRect();
    await expect(Math.round(r.width)).toBe(164);
    await expect(Math.round(r.height)).toBe(88);
    const readout = Array.from(stage.querySelectorAll('p')).find((p) => p.textContent === '200%') as HTMLElement;
    const s = stage.getBoundingClientRect();
    const q = readout.getBoundingClientRect();
    await expect(Math.round(s.right - q.right)).toBe(16);
    await expect(Math.round(s.bottom - q.bottom)).toBe(16);
  },
};

/** bubble: the help behind a number (CHIP Components, her studio mock of 22 Nov, built 17 Dec 2026). Press a number to open
 *  its card, the same number or Escape to close it. */
export const Bubble: Story = {
  render: function BubbleStory() {
    const [open, setOpen] = useState<string | null>(null);
    return (
      <Stage
        label="Button on the stage"
        surface="card"
        scale={2}
        leaderVariant="red"
        markers={[
          { id: 'fill', label: '1', part: 'Fill', x: -20, y: -22, chipX: -24, chipY: -120, selected: open === 'fill' },
          { id: 'label', label: '2', part: 'Label', x: 20, y: -6, chipX: 56, chipY: -72, selected: open === 'label' },
        ]}
        onSelect={(id) => setOpen((was) => (was === id ? null : id))}
        bubble={open ? { id: open, title: open === 'fill' ? '1 · Fill' : '2 · Label', children: open === 'fill' ? 'background/brand' : 'Lexend 16' } : null}
        onBubbleClose={() => setOpen(null)}
        style={{ blockSize: 'calc(var(--spacing-80) * 5)' }}
      >
        <span data-stage-part="" style={{ display: 'inline-flex' }}>
          <Button variant="primary">Send</Button>
        </span>
      </Stage>
    );
  },
  play: async ({ canvasElement }) => {
    const stage = canvasElement.querySelector('[data-bella-component="stage"]') as HTMLElement;
    const number = Array.from(stage.querySelectorAll('button')).find((b) => b.textContent?.includes('Label')) as HTMLElement;
    await userEvent.click(number);
    const card = await waitFor(() => stage.querySelector('[data-stage-bubble="label"]') as HTMLElement);
    await waitFor(() => expect(getComputedStyle(card).visibility).toBe('visible'));
    const s = stage.getBoundingClientRect();
    const q = card.getBoundingClientRect();
    await expect(q.left >= s.left && q.right <= s.right && q.top >= s.top && q.bottom <= s.bottom).toBe(true);
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(stage.querySelector('[data-stage-bubble]')).toBeNull());
    await expect(document.activeElement).toBe(number);
    await userEvent.click(number);
  },
};

/** surface="card", tools and pinOnly markers (CHIP Components on a phone, her pick A, 1 Dec 2026): the part on a white card,
 *  its caption top left, light or dark and Fit top right, numbered pins standing off the part with a leader to the piece
 *  each names (the names sit in a legend under the stage), the picked pin ringed in the selection blue. */
export const PhonePins: Story = {
  tags: ['!dev'],
  render: () => (
    <div style={{ inlineSize: 'calc(var(--spacing-80) * 4)', padding: 'var(--spacing-16)', background: 'var(--color-background-default)' }}>
      <Stage
        label="Button on the stage"
        surface="card"
        caption={
          <>
            <strong>Primary</strong> · md · rest
          </>
        }
        tools={
          <>
            <Button variant="secondary" iconOnly icon="SunLight" ariaLabel="Light or dark" />
            <Button variant="secondary" iconOnly icon="Expand" ariaLabel="Fit" />
          </>
        }
        readout="150%"
        scale={1.5}
        leaderVariant="red"
        onSelect={() => {}}
        markers={[
          { id: 'fill', x: -30, y: -14, label: 2, part: 'Fill', chipX: -24, chipY: -96, pinOnly: true },
          { id: 'label', x: 20, y: -6, label: 4, part: 'Label', chipX: 60, chipY: -96, pinOnly: true },
          { id: 'box', x: -40, y: 21, label: 3, part: 'Box', chipX: -80, chipY: 76, pinOnly: true },
          { id: 'shadow', x: 0, y: 26, label: 1, part: 'Shadow', chipX: 12, chipY: 76, selected: true, pinOnly: true },
        ]}
      >
        <span style={{ display: 'inline-flex' }}>
          <Button variant="primary">Send</Button>
        </span>
      </Stage>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const stage = canvasElement.querySelector('[data-bella-component="stage"]') as HTMLElement;
    const s = stage.getBoundingClientRect();
    // the tools in the top-right corner, 16 in
    const fit = await waitFor(() => stage.querySelector('button[aria-label="Fit"]') as HTMLElement);
    const f = fit.getBoundingClientRect();
    // 16 in from the card's inner edge (its 1px edge outside that)
    await expect(Math.round(s.right - f.right - stage.clientLeft)).toBe(16);
    // each chip is a numbered pin alone, named for screen readers, with its leader
    const chips = Array.from(stage.querySelectorAll('[data-stage-chip]'));
    await expect(chips.length).toBe(4);
    await expect(chips.map((c) => c.textContent).join(',')).toBe('2,4,3,1');
    await expect(stage.querySelector('[data-stage-chip="fill"] button')?.getAttribute('aria-label')).toBe('Open Fill');
    await waitFor(() => expect(canvasElement.querySelectorAll('[data-bella-component="leader"]').length).toBe(4));
    // the card surface: white, 1px edge, resting shadow
    await expect(getComputedStyle(stage).boxShadow).not.toBe('none');
  },
};

/** A part wider than the stage (a phone, or zoomed in by hand) scrolls sideways inside it, from its middle; the page round it never moves. */
export const WidePart: Story = {
  render: () => (
    <div data-page style={{ inlineSize: 'calc(var(--spacing-80) * 4)', overflowX: 'auto' }}>
      <Stage label="Button on the stage" surface="card" scale={4} style={{ blockSize: 'calc(var(--spacing-80) * 4)' }}>
        <Button variant="primary" icon="SendDiagonal" leadingIcon>Send</Button>
      </Stage>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const page = canvasElement.querySelector<HTMLElement>('[data-page]')!;
    const scroller = canvasElement.querySelector<HTMLElement>('[data-stage-scroller]')!;
    await waitFor(() => expect(scroller.scrollWidth).toBeGreaterThan(scroller.clientWidth));
    // the page holds still, at both ends of the part
    await expect(page.scrollWidth).toBe(page.clientWidth);
    await waitFor(() => expect(Math.abs(scroller.scrollLeft - (scroller.scrollWidth - scroller.clientWidth) / 2)).toBeLessThanOrEqual(1));
    const button = canvasElement.querySelector('button')!;
    const room = scroller.getBoundingClientRect();
    const middle = scroller.scrollLeft;
    scroller.scrollLeft = 0;
    await expect(button.getBoundingClientRect().left).toBeGreaterThanOrEqual(room.left);
    scroller.scrollLeft = scroller.scrollWidth;
    await expect(button.getBoundingClientRect().right).toBeLessThanOrEqual(room.right);
    // measured again, it stays where the reader left it
    page.style.inlineSize = `${page.clientWidth - 8}px`;
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    await expect(button.getBoundingClientRect().right).toBeLessThanOrEqual(scroller.getBoundingClientRect().right + 8);
    page.style.inlineSize = 'calc(var(--spacing-80) * 4)';
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    scroller.scrollLeft = middle;
    // the keyboard can scroll it too
    await expect(scroller).toHaveAttribute('tabindex', '0');
    await expect(scroller).toHaveAccessibleName('Button on the stage, scrolls sideways');
  },
};

/** Figma's set: grid=dots and grid=none, on a card, as on a doc page. */
export const Grids: Story = {
  render: () => (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(16rem, 1fr))',
        gap: 'var(--spacing-24)',
        padding: 'var(--spacing-24)',
        background: 'var(--color-background-surface)',
      }}
    >
      <Stage grid="dots" style={{ blockSize: 'calc(var(--spacing-80) * 4)' }}>
        <Button variant="primary">Push</Button>
        <Button variant="secondary">Undo</Button>
      </Stage>
      <Stage grid="none" style={{ blockSize: 'calc(var(--spacing-80) * 4)' }}>
        <Button variant="primary">Push</Button>
        <Button variant="secondary">Undo</Button>
      </Stage>
    </div>
  ),
};

/* ---- Playground frame: beyond published Figma, on her decision card (19 Nov) ---- */

const page = (
  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 'var(--spacing-24)', padding: 'var(--spacing-32)' }}>
    {['Needs you', 'Agent', 'Gate', 'Ready'].map((name, i) => (
      <BoardLane key={name} name={name} index={`0${i + 1}`} lane={i === 0 ? 'needs-you' : 'other'} order="Oldest first.">
        <TaskCard title="Figma check" line="No file key in server/.env" status="Failed" statusTone="danger" href="#t" />
      </BoardLane>
    ))}
  </div>
);

function Framed({ width, start = 'fit', markup = false }: { width: number; start?: 'fit' | 'actual'; markup?: boolean }) {
  const [zoom, setZoom] = useState<'fit' | 'actual'>(start);
  const [marks, setMarks] = useState(markup ? [{ id: 'a', x: 120, y: 60, label: 1 }] : []);
  return (
    <Stage
      frameWidth={width}
      zoom={zoom}
      onZoomChange={setZoom}
      markers={marks}
      picking={markup}
      onPick={(x, y) => setMarks((m) => [...m, { id: String(m.length), x, y, label: m.length + 1 }])}
      style={{ blockSize: 'calc(var(--spacing-80) * 8)' }}
    >
      {page}
    </Stage>
  );
}

/** A 1440 page fitted to the stage; Fit / 100% floats in the top-right corner. */
export const FrameFit: Story = { render: () => <Framed width={1440} /> };

/** The same page at 100%: wider than the stage, so it scrolls sideways inside it. */
export const FrameActual: Story = { tags: ['!dev'], render: () => <Framed width={1440} start="actual" /> };

/** A phone-width frame (375) at 100%. */
export const FramePhone: Story = { tags: ['!dev'], render: () => <Framed width={375} start="actual" /> };

/** Mark up: a crosshair over the frame; each click drops the next numbered Pin. */
export const FrameMarkup: Story = { tags: ['!dev'], render: () => <Framed width={1440} markup /> };

/** Not a control: no tab stop of its own; named as a group only when given a label. */
export const Behavior: Story = {
  tags: ['!dev'],
  render: () => (
    <Stage label="Button on the stage" style={{ blockSize: 'calc(var(--spacing-80) * 2)' }}>
      <Button variant="primary">Push</Button>
    </Stage>
  ),
  play: async ({ canvas, step }) => {
    await step('a named group holding its content', async () => {
      const g = canvas.getByRole('group', { name: 'Button on the stage' });
      await expect(g).toContainElement(canvas.getByRole('button', { name: 'Push' }));
    });
  },
};

/** The frame names itself with its size; Fit / 100% is the SegmentedControl (buttons, the current one marked). */
export const FrameBehavior: Story = {
  tags: ['!dev'],
  render: () => <Framed width={1440} start="actual" />,
  play: async ({ canvas, step }) => {
    await step('named by its size and zoom', async () => {
      await expect(canvas.getByRole('group', { name: '1440 wide, shown at 100%' })).toBeInTheDocument();
    });
    await step('Fit scales it down', async () => {
      canvas.getByRole('button', { name: 'Fit' }).click();
      await expect(await canvas.findByText(/1440 wide · shown at \d+%/)).not.toHaveTextContent('100%');
    });
  },
};

/** Her "On the stage" look, as redone 20 Nov ("these annotations are not correct .."): numbered pins
 * in her light red inside "part · value" chips, right-aligned 48 left of the part, and a neutral solid
 * leader to a dot on the part's nearest edge, straight when level, else one curved bend. scale={3}
 * shows the part at 3x, as her stage ("Shown at 3×"); x / y are the part's own pixels from the centre. */
export const Anatomy: Story = {
  render: () => (
    <Stage
      grid="dots"
      label="Button on the stage"
      scale={3}
      markers={[
        { id: 'plate', x: 30, y: -22, label: 1, part: 'Plate · #63b4e8', chipX: -184, chipY: -96 },
        { id: 'label', x: -6, y: -8, label: 2, part: 'Label · 16px', chipX: -184, chipY: -48 },
        { id: 'edge', x: -41, y: 0, label: 3, part: 'Edge · none', chipX: -184, chipY: 0 },
        { id: 'focus', x: -41, y: 10, label: 4, part: 'Focus ring · #2b8fd0', chipX: -184, chipY: 48 },
        { id: 'box', x: 0, y: 22, label: 5, part: 'Box · 44px', chipX: -184, chipY: 96 },
      ]}
    >
      <Button variant="primary">Send</Button>
    </Stage>
  ),
};

const ANATOMY = [
  { id: 'plate', x: 30, y: -22, label: 1, part: 'Plate · #63b4e8', chipX: -184, chipY: -96, title: 'Plate', description: 'The light blue fill that says this commits.' },
  { id: 'label', x: -6, y: -8, label: 2, part: 'Label · 16px', chipX: -184, chipY: -48, title: 'Label', description: 'Lexend 16 on a 22 line, navy on the plate.' },
  { id: 'edge', x: -41, y: 0, label: 3, part: 'Edge · none', chipX: -184, chipY: 0, title: 'Edge', description: 'No edge: the fill carries the shape.' },
  { id: 'focus', x: -41, y: 10, label: 4, part: 'Focus ring · #2b8fd0', chipX: -184, chipY: 48, title: 'Focus ring', description: '4 wide with a 4 gap, outside.' },
  { id: 'box', x: 0, y: 22, label: 5, part: 'Box · 44px', chipX: -184, chipY: 96, title: 'Box', description: 'The 44 target round the 32 plate.' },
];

function AnatomyHoverDemo() {
  const [active, setActive] = useState<string | null>(null);
  const [selected, setSelected] = useState('plate');
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, calc(var(--spacing-80) * 9)), 1fr))', gap: 'var(--spacing-24)', alignItems: 'start' }}>
      <Stage
        grid="dots"
        label="Button on the stage"
        scale={3}
        markers={ANATOMY.map(({ title, description, ...m }) => ({ ...m, selected: m.id === selected }))}
        activeId={active}
        onActiveChange={setActive}
        onSelect={setSelected}
      >
        <Button variant="primary">Send</Button>
      </Stage>
      <div role="list" aria-label="Button parts" style={{ display: 'grid', gap: 'var(--spacing-4)' }}>
        {ANATOMY.map((m) => (
          <div role="listitem" key={m.id}>
            <PartRow
              number={m.label}
              tone="red"
              title={m.title}
              description={m.description}
              active={active === m.id}
              selected={selected === m.id}
              onActiveChange={(on) => setActive(on ? m.id : null)}
              onClick={() => setSelected(m.id)}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

/** Anatomy hover (her website's interaction and side list, 18 Nov: "i just wanted the animation and
 * the side part"): hovering or focusing a chip lights its row in the numbered list, and a row lights
 * its chip, both popping on the motion tokens; a click on either opens that part. Reduced motion: the
 * lit look at once, no movement. */
export const AnatomyHover: Story = {
  tags: ['!dev'],
  render: () => <AnatomyHoverDemo />,
  play: async ({ canvasElement, step }) => {
    const chip = (n: number) => canvasElement.querySelectorAll('[data-bella-component="pin-label"]')[n - 1] as HTMLElement;
    const row = (n: number) => canvasElement.querySelectorAll('[data-bella-component="part-row"]')[n - 1] as HTMLElement;
    await step('hovering chip 2 lights row 2', async () => {
      await userEvent.hover(chip(2));
      await expect(row(2)).toHaveAttribute('data-active', 'true');
      await expect(row(1)).not.toHaveAttribute('data-active');
    });
    await step('hovering row 4 lights chip 4, and back again', async () => {
      await userEvent.hover(row(4));
      await expect(chip(4)).toHaveAttribute('data-active', 'true');
      await expect(chip(2)).not.toHaveAttribute('data-active');
      await userEvent.unhover(row(4));
      await expect(chip(4)).not.toHaveAttribute('data-active');
    });
    await step('a click on chip 3 opens part 3, row and chip both selected', async () => {
      await userEvent.click(chip(3));
      await expect(chip(3)).toHaveAttribute('aria-pressed', 'true');
      await expect(row(3)).toHaveAttribute('aria-pressed', 'true');
      await expect(row(1)).toHaveAttribute('aria-pressed', 'false');
    });
    await step('keyboard: focus on a row lights its chip', async () => {
      row(5).focus();
      await waitFor(() => expect(chip(5)).toHaveAttribute('data-active', 'true'));
      row(5).blur();
      await waitFor(() => expect(chip(5)).not.toHaveAttribute('data-active'));
    });
  },
};

/** Leader colour (23 Nov): neutral as published; red for CHIP's anatomy, where the leaders are red. */
export const RedLeaders: Story = {
  tags: ['!dev'],
  render: () => (
    <Stage
      grid="dots"
      label="Button on the stage"
      scale={3}
      leaderVariant="red"
      markers={[
        { id: 'plate', x: 30, y: -22, label: 1, part: 'Plate', chipX: -184, chipY: -48 },
        { id: 'label', x: -6, y: -8, label: 2, part: 'Label', chipX: -184, chipY: 0 },
      ]}
    >
      <Button variant="primary">Send</Button>
    </Stage>
  ),
  play: async ({ canvasElement }) => {
    const leaders = canvasElement.querySelectorAll('[data-bella-component="leader"]');
    await expect(leaders.length).toBeGreaterThan(0);
    for (const l of leaders) await expect(l.getAttribute('class') ?? '').toMatch(/red/);
  },
};

/* prefers-reduced-motion mocked for a story, as MapLine and Leader do. */
const ReducedFrame = ({ children }: { children: React.ReactNode }) => {
  const original = React.useRef<typeof window.matchMedia | null>(null);
  if (original.current === null) {
    original.current = window.matchMedia;
    const real = original.current.bind(window);
    window.matchMedia = ((q: string) =>
      q.includes('prefers-reduced-motion') ? ({ ...real(q), matches: true, addEventListener() {}, removeEventListener() {} } as MediaQueryList) : real(q)) as typeof window.matchMedia;
  }
  React.useEffect(
    () => () => {
      if (original.current) window.matchMedia = original.current;
    },
    []
  );
  return <>{children}</>;
};

const drawMarkers = [
  { id: 'plate', x: 30, y: -22, label: 1, part: 'Plate', chipX: -184, chipY: -48 },
  { id: 'label', x: -6, y: -8, label: 2, part: 'Label', chipX: -184, chipY: 0 },
];

const DrawStage = ({ leaderDraw }: { leaderDraw: 'map' | 'pick' }) => {
  const [active, setActive] = useState<string>('plate');
  return (
    <Stage
      grid="dots"
      label="Button on the stage"
      scale={3}
      leaderVariant="red"
      leaderDraw={leaderDraw}
      onSelect={setActive}
      markers={drawMarkers.map((m) => ({ ...m, selected: m.id === active }))}
    >
      <Button variant="primary">Send</Button>
    </Stage>
  );
};

/** leaderDraw (23 Nov): leaders draw in on first show (map) and the picked part's leader draws again on every pick (pick). */
export const LeadersDrawIn: Story = {
  render: () => <DrawStage leaderDraw="pick" />,
  play: async ({ canvasElement }) => {
    const leaders = () => Array.from(canvasElement.querySelectorAll<SVGElement>('[data-bella-component="leader"]'));
    await waitFor(() => expect(leaders().filter((l) => l.getAttribute('data-draw') === 'pick')).toHaveLength(1));
    await waitFor(() => expect(leaders().filter((l) => l.getAttribute('data-draw') === 'pick')).toHaveLength(1));
    const pins = canvasElement.querySelectorAll<HTMLElement>('[data-stage-pin]');
    await expect(pins.length).toBeGreaterThan(1);
  },
};

export const LeadersDrawInOnFirstShow: Story = {
  tags: ['!dev'],
  render: () => <DrawStage leaderDraw="map" />,
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(canvasElement.querySelectorAll('[data-bella-component="leader"][data-draw="map"]').length).toBeGreaterThan(1));
  },
};

/** Reduced motion: leaders are drawn at once. */
export const LeadersReducedMotion: Story = {
  tags: ['!dev'],
  render: () => (
    <ReducedFrame>
      <DrawStage leaderDraw="map" />
    </ReducedFrame>
  ),
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(canvasElement.querySelectorAll('[data-bella-component="leader"][data-motion="still"]').length).toBeGreaterThan(1));
    for (const l of canvasElement.querySelectorAll('[data-bella-component="leader"]')) {
      await expect(l).not.toHaveAttribute('data-draw');
      await expect(getComputedStyle(l).animationName).toBe('none');
    }
  },
};
