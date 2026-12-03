import React, { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent } from 'storybook/test';
import Disclosure from './Disclosure';
import Button from '../Button/Button';
import ListRow, { ListRowGroup } from '../ListRow/ListRow';
import StatusDot from '../StatusDot/StatusDot';
import disclosureSpec from '../../../specs/components/Disclosure.spec.yaml?raw';
import { SpecDocsPage } from '../../docs/DocBlocks';

const meta: Meta<typeof Disclosure> = {
  title: 'Components/Layout and navigation/Disclosure',
  component: Disclosure,
  parameters: {
    docs: { page: SpecDocsPage, toc: { headingSelector: 'h2' } },
    bellaDocs: { spec: disclosureSpec },
  },
  args: { title: 'Checks', summary: '5 of 5 pass', children: <p style={{ margin: 0 }}>Contrast, contract parity, story and docs, DSDS entry, touch target.</p> },
  decorators: [(S) => <div style={{ maxWidth: 360 }}><S /></div>],
};
export default meta;

type Story = StoryObj<typeof Disclosure>;

/** Closed: the summary still says something. */
export const Default: Story = {};

/** Open on first render. */
export const Open: Story = { args: { defaultOpen: true } };

/** A stack of sections, as on the Atlas Facts card. */
export const Stack: Story = {
  render: () => (
    <div>
      <Disclosure title="Facts" summary="3 variants · 44px min" defaultOpen>
        <p style={{ margin: 0 }}>Variants: primary, secondary, tertiary.</p>
      </Disclosure>
      <Disclosure title="Checks" summary="5 of 5 pass">
        <p style={{ margin: 0 }}>Every check passes.</p>
      </Disclosure>
      <Disclosure title="Did you know">
        <p style={{ margin: 0 }}>One job per state.</p>
      </Disclosure>
      <Disclosure title="Tokens" summary="48">
        <p style={{ margin: 0 }}>--component-button-min-height</p>
      </Disclosure>
    </div>
  ),
};

/** Behavioral suite: native details, touch-target header, mouse and keyboard toggle. */
export const Behavior: Story = {
  tags: ['!dev'],
  args: { title: 'Notes', summary: '2 notes', children: <p style={{ margin: 0 }}>Hidden until opened.</p> },
  play: async ({ canvasElement, canvas, step }) => {
    const details = canvasElement.querySelector('details') as HTMLDetailsElement;
    const summary = details.querySelector('summary') as HTMLElement;
    await step('a native details, closed, with a 44px header row', async () => {
      expect(details.open).toBe(false);
      expect(summary.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
      expect(canvas.getByText('2 notes')).toBeVisible();
    });
    await step('a click anywhere on the header opens it', async () => {
      await userEvent.click(canvas.getByText('2 notes'));
      expect(details.open).toBe(true);
      expect(canvas.getByText('Hidden until opened.')).toBeVisible();
    });
    await step('keyboard: the header is in the tab order and takes focus (the browser toggles a summary on Enter and Space)', async () => {
      // the browser puts a summary in the tab order (tabIndex 0) and focuses it
      expect(summary.tabIndex).toBe(0);
      summary.focus();
      expect(document.activeElement).toBe(summary);
    });
    await step('a second click closes it', async () => {
      await userEvent.click(summary);
      expect(details.open).toBe(false);
    });
  },
};

function Controlled() {
  const [open, setOpen] = useState(false);
  const [calls, setCalls] = useState(0);
  return (
    <div>
      <Disclosure title="Try a change" summary={open ? 'On the stage' : null} open={open} onToggle={(v) => { setCalls((n) => n + 1); setOpen(v); }}>
        <p style={{ margin: 0 }}>The stage is the sandbox now.</p>
      </Disclosure>
      <span data-testid="calls">{calls}</span>
    </div>
  );
}

/** Controlled: the click asks, the parent's state decides; no call on mount. */
export const ControlledBehavior: Story = {
  tags: ['!dev'],
  render: () => <Controlled />,
  play: async ({ canvasElement, canvas, step }) => {
    const details = canvasElement.querySelector('details') as HTMLDetailsElement;
    await step('nothing is reported on mount', async () => {
      expect(canvas.getByTestId('calls').textContent).toBe('0');
      expect(details.open).toBe(false);
    });
    await step('a click asks once and the state opens it', async () => {
      await userEvent.click(canvas.getByText('Try a change'));
      expect(canvas.getByTestId('calls').textContent).toBe('1');
      expect(details.open).toBe(true);
    });
  },
};

function OpenOnMount() {
  const [calls, setCalls] = useState(0);
  return (
    <div>
      <Disclosure title="Facts" defaultOpen onToggle={() => setCalls((n) => n + 1)}>
        <p style={{ margin: 0 }}>Open from the start.</p>
      </Disclosure>
      <span data-testid="calls">{calls}</span>
    </div>
  );
}

/** Uncontrolled and open from the start: the browser's mount toggle is not reported. */
export const NoToggleOnMount: Story = {
  tags: ['!dev'],
  render: () => <OpenOnMount />,
  play: async ({ canvas, step }) => {
    await step('no onToggle call before anyone clicks', async () => {
      await new Promise((r) => setTimeout(r, 50));
      expect(canvas.getByTestId('calls').textContent).toBe('0');
    });
  },
};

/** Outlined (CHIP right panel): each section its own outline, a 48 header in one line, the open
 * header with no fill, a Pop out action beside the toggle while open. Stack them 8 apart. */
function OutlinedStack() {
  return (
    <div style={{ display: 'grid', gap: 'var(--spacing-8)' }}>
      <Disclosure outlined title="Properties" summary="Primary · md" />
      <Disclosure outlined defaultOpen title="Accessibility" summary={<><StatusDot tone="success" label="Passes" showLabel={false} />7 of 7</>} action={<Button variant="tertiary" size="md" iconOnly icon="Expand" ariaLabel="Pop out Accessibility" />}>
        <ul style={{ margin: 0, padding: 0 }}>
          <ListRow layout="inline" title="Focus ring" value="4px" selected onClick={() => {}} divider />
          <ListRow layout="inline" title="Target" value="104" onClick={() => {}} divider />
          <ListRow layout="inline" title="Contrast" value="8.9:1" onClick={() => {}} divider />
        </ul>
      </Disclosure>
      <Disclosure outlined title="Anatomy and tokens" summary="5" />
      <Disclosure outlined title="Quality" summary={<><StatusDot tone="attention" label="Needs work" showLabel={false} />3 to fix</>} />
    </div>
  );
}

export const Outlined: Story = {
  decorators: [(S) => <div style={{ maxWidth: 300 }}><S /></div>],
  render: () => <OutlinedStack />,
};

/** Behavior of the outlined look: 48 headers, the open one light blue, Pop out beside the toggle, the ring round the section. */
export const OutlinedBehavior: Story = {
  tags: ['!dev'],
  decorators: [(S) => <div style={{ maxWidth: 300 }}><S /></div>],
  render: () => <OutlinedStack />,
  play: async ({ canvasElement, step }) => {
    const all = Array.from(canvasElement.querySelectorAll('details')) as HTMLDetailsElement[];
    const open = all[1];
    const summary = open.querySelector('summary') as HTMLElement;
    await step('each section is outlined, its header 48 and one line', async () => {
      for (const d of all) {
        await expect(getComputedStyle(d).borderTopStyle).toBe('solid');
        await expect(Math.round((d.querySelector('summary') as HTMLElement).getBoundingClientRect().height)).toBe(48);
      }
    });
    await step('the open header has no fill, as the side menu group (2 Dec 2026), with a line under it', async () => {
      const closed = all[0].querySelector('summary') as HTMLElement;
      await expect(getComputedStyle(summary).backgroundColor).toBe(getComputedStyle(closed).backgroundColor);
      await expect(parseFloat(getComputedStyle(summary).borderBottomWidth)).toBe(1);
    });
    await step('Pop out is its own 44 button beside the toggle, shown only while open', async () => {
      const pop = open.querySelector('button[aria-label="Pop out Accessibility"]') as HTMLElement;
      await expect(summary.contains(pop)).toBe(false);
      await expect(pop.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
      await userEvent.click(summary);
      await expect(open.open).toBe(false);
      await expect(open.querySelector('button[aria-label="Pop out Accessibility"]')).toBe(null);
    });
    await step('the focus ring goes round the whole section', async () => {
      summary.focus();
      await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
      await userEvent.tab();
      await expect(getComputedStyle(open).outlineStyle).toBe('solid');
    });
  },
};

/** No divider at the top or bottom of a list: the hairline separates two sections only. */
export const NoEdgeDividers: Story = {
  render: Stack.render,
  play: async ({ canvasElement, step }) => {
    const all = Array.from(canvasElement.querySelectorAll('details')) as HTMLElement[];
    await step('the first section has no line above it; the others do', async () => {
      await expect(parseFloat(getComputedStyle(all[0]).borderTopWidth)).toBe(0);
      for (const d of all.slice(1)) await expect(parseFloat(getComputedStyle(d).borderTopWidth)).toBe(1);
    });
    await step('the last section has no line below it', async () => {
      await expect(parseFloat(getComputedStyle(all[all.length - 1]).borderBottomWidth)).toBe(0);
    });
  },
};

/** One open at a time, each with its one line: the header's states are the side menu's group row, so
 *  the only blue inside is the picked row. Try hover, Tab, Enter and Space. */
export const Accordion: Story = {
  render: function Render() {
    const facts = [
      { id: 'target', title: 'Target', line: 'Is every tap target 44 by 44?' },
      { id: 'focus', title: 'Focus', line: 'Is there a visible ring?' },
      { id: 'contrast', title: 'Contrast', line: 'Does the text meet 4.5:1?' },
    ];
    const [open, setOpen] = useState<string | null>('target');
    const [picked, setPicked] = useState('Button');
    return (
      <div>
        {facts.map((f) => (
          <Disclosure key={f.id} title={f.title} description={f.line} summary={<StatusDot tone="success" label="Passes" />} open={open === f.id} onToggle={(on) => setOpen(on ? f.id : null)}>
            <ListRowGroup ariaLabel={`${f.title}: parts`}>
              {['Button', 'Link'].map((x) => <ListRow key={x} title={x} selected={picked === x} onClick={() => setPicked(x)} />)}
            </ListRowGroup>
          </Disclosure>
        ))}
      </div>
    );
  },
};
