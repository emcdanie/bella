import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import Eyebrow from './Eyebrow';
import Heading from '../Heading/Heading';
import eyebrowCssRaw from './Eyebrow.module.css?raw';
import componentContract from '../../../tokens/contracts.json';
import { ComponentDocsPage } from '../../docs/DocBlocks';

const consumedTokens = Array.from(
  new Set((eyebrowCssRaw.match(/var\((--[a-z0-9-]+)/g) ?? []).map((m) => m.slice('var('.length)))
).sort();

const eyebrowContract = (componentContract as any).component?.eyebrow?.$extensions?.bella ?? {};

const meta: Meta<typeof Eyebrow> = {
  title: 'Components/Layout and navigation/Eyebrow',
  component: Eyebrow,
  parameters: {
    docs: { page: ComponentDocsPage },
    bellaDocs: { tokens: consumedTokens, a11y: eyebrowContract.a11y },
  },
  args: { children: '01 · The problem, framed' },
  argTypes: { tone: { control: 'inline-radio' }, as: { control: 'inline-radio' } },
};
export default meta;
type Story = StoryObj<typeof Eyebrow>;

/** The muted label above a section heading. */
export const Muted: Story = {};

/** Ink, for an eyebrow that leads a part. */
export const Ink: Story = { args: { tone: 'ink', children: 'Part A · the work index' } };

/** In place: eyebrow, then the h2 it labels. */
export const AboveAHeading: Story = {
  render: (args) => (
    <div style={{ display: 'grid', rowGap: 'var(--spacing-16)' }}>
      <Eyebrow {...args} />
      <Heading tier="section" as="h2">
        It felt complicated. The numbers said why.
      </Heading>
    </div>
  ),
};

export const Behavior: Story = {
  tags: ['!dev'],
  play: async ({ canvas, step }) => {
    const el = canvas.getByText('01 · The problem, framed');
    const cs = getComputedStyle(el);
    await step('DM Sans at the 16px label floor, no tracking, no caps', async () => {
      await expect(cs.fontFamily).toMatch(/^"?DM Sans\b/);
      await expect(parseFloat(cs.fontSize)).toBe(16);
      await expect(parseFloat(cs.letterSpacing) || 0).toBe(0);
      await expect(cs.textTransform).toBe('none');
      await expect(cs.fontFamily).not.toMatch(/Mono/);
    });
    await step('never a heading', async () => {
      await expect(canvas.queryByRole('heading')).toBeNull();
    });
  },
};
