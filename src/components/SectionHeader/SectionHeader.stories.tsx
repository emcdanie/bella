import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import SectionHeader from './SectionHeader';
import sectionHeaderCssRaw from './SectionHeader.module.css?raw';
import componentContract from '../../../tokens/contracts.json';
import { ComponentDocsPage } from '../../docs/DocBlocks';

const consumedTokens = Array.from(
  new Set((sectionHeaderCssRaw.match(/var\((--[a-z0-9-]+)/g) ?? []).map((m) => m.slice('var('.length)))
).sort();

const sectionHeaderContract = (componentContract as any).component?.['section-header']?.$extensions?.bella ?? {};

const meta: Meta<typeof SectionHeader> = {
  title: 'Components/Layout and navigation/SectionHeader',
  component: SectionHeader,
  parameters: {
    docs: { page: ComponentDocsPage },
    bellaDocs: { tokens: consumedTokens, a11y: sectionHeaderContract.a11y },
  },
  argTypes: {
    layout: { control: 'inline-radio' },
    as: { control: 'inline-radio' },
    accent: { control: 'text' },
    children: { control: false },
    className: { control: false },
  },
  args: {
    heading: 'Start with the',
    accent: 'work',
    after: '.',
    lead: 'Three cases, each with a working specimen you can open.',
    layout: 'split',
    as: 'h2',
  },
};
export default meta;
type Story = StoryObj<typeof SectionHeader>;

/** Split: heading beside the lead once the header's own width allows it. */
export const Split: Story = {
  render: (args) => (
    <SectionHeader {...args}>
      <p>
        Tokens, components, and the governance that keeps them from drifting.
        Every case links to the real thing.
      </p>
    </SectionHeader>
  ),
};

/** With a Mono eyebrow above the heading (style unify, 2026-09-22). */
export const WithEyebrow: Story = {
  args: {
    eyebrow: '01 · The problem, framed',
    heading: 'It felt complicated.',
    accent: 'The numbers said why.',
    after: undefined,
    lead: 'Research with the teams who used it, before a single component changed.',
  },
};

/** Stacked: the page opening, heading above the lead at every width. */
export const StackedPageOpening: Story = {
  args: { as: 'h1', layout: 'stacked', heading: 'The', accent: 'library', after: '.' },
};

/** An interactive accent (the portfolio's glossary term) with `term`: the
 * heading's accessible name is spelled out, not padded by the button. */
export const TermAccent: Story = {
  args: {
    heading: 'Built on',
    accent: (
      <button
        type="button"
        style={{
          font: 'inherit',
          /* interactive, so it wears the accent */
          color: 'var(--color-content-accent)',
          letterSpacing: 'inherit',
          textTransform: 'inherit',
          background: 'none',
          border: 0,
          padding: 0,
          cursor: 'help',
          textDecoration: 'underline dotted',
        }}
      >
        Bella
      </button>
    ),
    term: 'Bella',
    after: '.',
    lead: undefined,
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { name: 'Built on Bella.' })).toBeInTheDocument();
  },
};
