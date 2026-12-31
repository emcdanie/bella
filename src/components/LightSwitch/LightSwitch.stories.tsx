import React, { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent } from 'storybook/test';
import LightSwitch from './LightSwitch';
import cssRaw from './LightSwitch.module.css?raw';
import componentContract from '../../../tokens/contracts.json';
import { ComponentDocsPage } from '../../docs/DocBlocks';

const consumedTokens = Array.from(
  new Set((cssRaw.match(/var\((--[a-z0-9-]+)/g) ?? []).map((m) => m.slice('var('.length)))
).sort();

const contract = (componentContract as any).component?.['light-switch']?.$extensions?.bella ?? {};

const meta: Meta<typeof LightSwitch> = {
  title: 'Patterns/CHIP app/LightSwitch',
  tags: ['!autodocs'],
  component: LightSwitch,
  parameters: {
    layout: 'fullscreen',
    docs: { page: ComponentDocsPage },
    bellaDocs: { tokens: consumedTokens, a11y: contract.a11y },
  },
};
export default meta;

type Story = StoryObj<typeof LightSwitch>;

const Demo = () => {
  const [on, setOn] = useState(true);
  return (
    <div style={{ padding: 'var(--spacing-32)', inlineSize: 'fit-content' }}>
      <LightSwitch on={on} onChange={setOn} />
    </div>
  );
};

/** The rocker: the filled half is the pressed one. Its tooltip points at it and says which way it is. */
export const Default: Story = {
  tags: ['!dev'],
  render: () => <Demo />,
  play: async ({ canvas }) => {
    const sw = canvas.getByRole('switch', { name: 'Lights' });
    expect(sw).toHaveAttribute('aria-checked', 'true');
    await userEvent.click(sw);
    expect(sw).toHaveAttribute('aria-checked', 'false');
    expect(canvas.getByText('Lights: off')).toBeVisible();
    expect(sw.getBoundingClientRect().width).toBeGreaterThanOrEqual(44);
    await userEvent.click(sw);
  },
};
