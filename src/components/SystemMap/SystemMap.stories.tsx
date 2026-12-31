import React, { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import Button from '../Button/Button';
import SystemMap, { type SystemMapProps } from './SystemMap';
import cssRaw from './SystemMap.module.css?raw';
import componentContract from '../../../tokens/contracts.json';
import { ComponentDocsPage } from '../../docs/DocBlocks';

const consumedTokens = Array.from(
  new Set((cssRaw.match(/var\((--[a-z0-9-]+)/g) ?? []).map((m) => m.slice('var('.length)))
).sort();

const contract = (componentContract as any).component?.['system-map']?.$extensions?.bella ?? {};

const ok = { status: 'Healthy', tone: 'success' } as const;
const args: SystemMapProps = {
  title: 'How it all fits together',
  tag: 'System map',
  line: 'Pick a shape for its panel.',
  top: {
    id: 'builder',
    label: 'The builder and its rails',
    steps: [
      { id: 'rules', name: 'Rules', tag: 'CLAUDE.md', row: 1, col: 1, ...ok },
      { id: 'hooks', name: 'Hooks', tag: 'Automatic steps', row: 2, col: 1, ...ok },
      { id: 'maker', name: 'Builder', tag: 'A session', row: 2, col: 2, status: 'Not measured', tone: 'neutral' },
      { id: 'gate', name: 'Gate', tag: 'Check before saving', row: 2, col: 3, status: 'Failing', tone: 'danger' },
    ],
  },
  foot: [
    { id: 'design', label: 'Where you design', steps: [{ id: 'figma', name: 'Figma', tag: 'Variables, parts', row: 1, ...ok }] },
    { id: 'system', label: 'Your system', steps: [{ id: 'bella', name: 'BELLA', tag: 'Tokens, parts', mark: 'bella', row: 1, ...ok }] },
    { id: 'shows', label: 'Where it shows', steps: [{ id: 'chip', name: 'CHIP', mark: 'chip', row: 1, ...ok }] },
  ],
  links: [
    { from: 'rules', to: 'maker', label: 'how to work', kind: 'given', leave: 'r.5', arrive: 'l.2', bends: [{ turn: 0.88 }] },
    { from: 'hooks', to: 'maker', label: 'can’t skip', kind: 'checks', leave: 'r.5', arrive: 'l.5' },
    { from: 'maker', to: 'gate', label: 'before saving', kind: 'work', leave: 'r.5', arrive: 'l.5' },
    { from: 'figma', to: 'bella', label: 'tokens', kind: 'facts', leave: 'r.5', arrive: 'l.5', labelAt: 'inside' },
    { from: 'bella', to: 'chip', label: 'builds', kind: 'facts', leave: 'r.5', arrive: 'l.5', labelAt: 'inside' },
  ],
  kinds: { facts: 'The system’s facts', given: 'What the builder is given', work: 'The builder’s work', checks: 'Checks and proof' },
  detail: { title: 'Pick a shape', blocks: [{ text: 'Each shape is one piece of the setup. The lines are what moves between them.' }] },
};

const meta: Meta<typeof SystemMap> = {
  title: 'Patterns/CHIP app/SystemMap',
  tags: ['!autodocs'],
  component: SystemMap,
  parameters: { layout: 'fullscreen', docs: { page: ComponentDocsPage }, bellaDocs: { tokens: consumedTokens, a11y: contract.a11y } },
  argTypes: { top: { control: false }, foot: { control: false }, links: { control: false }, detail: { control: false }, onSelect: { control: false }, className: { control: false } },
  args,
};
export default meta;
type Story = StoryObj<typeof SystemMap>;

export const Playground: Story = { tags: ['!dev'] };

/** Picking a shape fills its panel and draws its lines strong, the others faded. */
export const Pick: Story = {
  render: (props) => {
    const [id, setId] = useState<string | null>(null);
    return (
      <SystemMap
        {...props}
        selected={id}
        onSelect={setId}
        detail={id === 'gate' ? { title: 'Gate', status: 'Failing', tone: 'danger', blocks: [{ label: 'What it is', text: 'Every test runs before anything is saved.' }], action: (<><Button variant="secondary" size="sm">See the plan</Button><Button variant="secondary" size="sm">Read aloud</Button></>) } : args.detail}
      />
    );
  },
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    const gate = canvas.getByRole('button', { name: 'Gate, Check before saving, Failing' });
    await step('a shape says what moves to and from it in words', async () => {
      await expect(gate).toHaveAccessibleDescription('from Builder: before saving');
    });
    await step('picking it fills the panel and marks its line', async () => {
      await userEvent.click(gate);
      await expect(gate).toHaveAttribute('aria-pressed', 'true');
      await expect(canvas.getByRole('heading', { name: 'Gate' })).toBeInTheDocument();
      await waitFor(() => expect(canvasElement.querySelector('[data-line="maker-gate"]')).toHaveAttribute('data-tone', 'on'));
      await expect(canvasElement.querySelector('[data-line="hooks-maker"]')).toHaveAttribute('data-tone', 'off');
    });
  },
};

/** Narrow: the cards on the ground, each line drawn straight down between them, one guide line drawing as you scroll, and the picked panel docked at the foot. */
export const Narrow: Story = {
  globals: { viewport: { value: 'mobile', isRotated: false } },
};
