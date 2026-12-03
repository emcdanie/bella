import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import BrandMark from '../components/BrandMark/BrandMark';

const meta: Meta<typeof BrandMark> = {
  title: 'Brand/Marks',
  tags: ['!autodocs'],
  component: BrandMark,
  args: { product: 'bella', size: 96 },
  argTypes: {
    product: { control: 'inline-radio' },
    size: { control: { type: 'number', min: 32, max: 256, step: 8 } },
  },
};
export default meta;
type Story = StoryObj<typeof BrandMark>;

/** The BELLA mark: B, E, L, L, A as one block of letters. */
export const Bella: Story = { tags: ['!dev'] };

/** The CHIP mark: C, H, I, P with the pink full stop. */
export const Chip: Story = { tags: ['!dev'], args: { product: 'chip' } };

/** Both marks at 96, 64 and 32: the smallest size they are used at. */
export const Sizes: Story = {
  tags: ['!dev'],
  render: () => (
    <div style={{ display: 'grid', rowGap: 'var(--spacing-24)', justifyItems: 'start' }}>
      {[96, 64, 32].map((size) => (
        <div key={size} style={{ display: 'flex', gap: 'var(--spacing-16)' }}>
          <BrandMark product="bella" size={size} />
          <BrandMark product="chip" size={size} />
        </div>
      ))}
    </div>
  ),
};

/** A labelled image, and never smaller than 32. */
export const Behavior: Story = {
  tags: ['!dev'],
  args: { size: 16 },
  play: async ({ canvas }) => {
    const img = canvas.getByRole('img', { name: 'BELLA' });
    await expect(img).toHaveAttribute('width', '32');
  },
};
