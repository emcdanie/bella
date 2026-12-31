import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import TabBar from './TabBar';
import NavItem from '../NavItem/NavItem';
import cssRaw from './TabBar.module.css?raw';
import componentContract from '../../../tokens/contracts.json';
import { ComponentDocsPage } from '../../docs/DocBlocks';

const consumedTokens = Array.from(
  new Set((cssRaw.match(/var\((--[a-z0-9-]+)/g) ?? []).map((m) => m.slice('var('.length)))
).sort();

const contract = (componentContract as any).component?.['tab-bar']?.$extensions?.bella ?? {};

const meta: Meta<typeof TabBar> = {
  title: 'Patterns/CHIP app/TabBar',
  tags: ['!autodocs'],
  component: TabBar,
  parameters: {
    layout: 'fullscreen',
    docs: { page: ComponentDocsPage },
    bellaDocs: { tokens: consumedTokens, a11y: contract.a11y },
  },
};
export default meta;

type Story = StoryObj<typeof TabBar>;

const tabs = [
  <NavItem key="work" stacked label="Work" icon="CheckCircle" href="#work" current />,
  <NavItem key="needs" stacked label="Needs you" icon="Bell" href="#needs" badge={7} />,
  <NavItem key="health" stacked label="Health" icon="Activity" href="#health" />,
  <NavItem key="system" stacked label="System" icon="ViewGrid" href="#system" />,
  <NavItem key="more" stacked label="More" icon="MoreHoriz" ariaHaspopup="dialog" ariaExpanded={false} />,
];

/** Five places at 320, the narrowest phone, each label on one line. */
export const Default: Story = {
  tags: ['!dev'],
  render: () => (
    <div style={{ inlineSize: 320 }}>
      <TabBar>{tabs}</TabBar>
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    const bar = canvas.getByRole('navigation', { name: 'Main' });
    expect(bar.scrollWidth).toBeLessThanOrEqual(320);
    expect(canvas.getByRole('link', { name: 'Work' })).toHaveAttribute('aria-current', 'page');
    expect(canvas.getByRole('button', { name: 'More' })).toHaveAttribute('aria-haspopup', 'dialog');
    for (const t of canvasElement.querySelectorAll('[data-bella-component="nav-item"]')) {
      expect(t.getBoundingClientRect().width).toBeGreaterThanOrEqual(44);
      expect(t.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
    }
  },
};
