import React, { useRef, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent } from 'storybook/test';
import { expectTouchTarget } from '../../testing/behavioral';
import ClientSwitcher from './ClientSwitcher';
import BrandMark from '../BrandMark/BrandMark';
import Menu, { MenuDivider, MenuItem } from '../Menu/Menu';
import cssRaw from './ClientSwitcher.module.css?raw';
import componentContract from '../../../tokens/contracts.json';
import { ComponentDocsPage } from '../../docs/DocBlocks';

const consumedTokens = Array.from(
  new Set((cssRaw.match(/var\((--[a-z0-9-]+)/g) ?? []).map((m) => m.slice('var('.length)))
).sort();

const contract = (componentContract as any).component?.['client-switcher']?.$extensions?.bella ?? {};

const meta: Meta<typeof ClientSwitcher> = {
  title: 'Patterns/CHIP app/ClientSwitcher',
  tags: ['!autodocs'],
  component: ClientSwitcher,
  parameters: {
    docs: { page: ComponentDocsPage },
    bellaDocs: { tokens: consumedTokens, a11y: contract.a11y },
  },
  argTypes: { mark: { control: false }, list: { control: false }, className: { control: false }, style: { control: false } },
  args: { name: 'BELLA', caption: 'Design system' },
};
export default meta;

type Story = StoryObj<typeof ClientSwitcher>;

export const Playground: Story = { tags: ['!dev'] };

/** In the panel's 232 content width (story frame only); a second client swaps the mark. Hover and focus are CSS.
 * The theme toolbar picks the theme (audit:visual shoots all four). */
export const InPanel: Story = {
  tags: ['!dev'],
  render: () => (
    <div style={{ inlineSize: 232, padding: 'var(--spacing-16)', background: 'var(--color-background-default)', display: 'grid', gap: 'var(--spacing-16)' }}>
      <ClientSwitcher name="BELLA" caption="Design system" />
      <ClientSwitcher name="CHIP" caption="App" mark={<BrandMark product="chip" size={40} />} />
    </div>
  ),
};

/** Behavior: one button, named "Switch client" plus the visible name and caption, 44+ tall. */
export const Behavior: Story = {
  tags: ['!dev'],
  render: () => (
    <div style={{ inlineSize: 232 }}>
      <ClientSwitcher name="BELLA" caption="Design system" />
    </div>
  ),
  play: async ({ canvas }) => {
    const b = canvas.getByRole('button', { name: /^Switch client: BELLA\s*Design system$/ });
    expect(b).toHaveAttribute('aria-haspopup', 'listbox');
    expectTouchTarget(b);
  },
};

/** variant="plain" (her 21 Nov pick "A, one plain line", CHIP Screen template 601:112027): the client's
 * name alone with a small ⌄, for the phone Projects drawer and the panel top. No tile, no caption. */
export const Plain: Story = {
  tags: ['!dev'],
  render: () => (
    <div style={{ display: 'grid', gap: 'var(--spacing-16)', padding: 'var(--spacing-24)', background: 'var(--color-background-surface)', maxInlineSize: 'calc(var(--spacing-80) * 3)' }}>
      <ClientSwitcher variant="plain" name="BELLA" caption="Design system" onClick={() => {}} />
    </div>
  ),
  play: async ({ canvasElement, step }) => {
    const b = canvasElement.querySelector('[data-bella-component="client-switcher"]') as HTMLElement;
    await step('the name and a ⌄ only: no tile, no caption', async () => {
      await expect(b).toHaveTextContent(/BELLA$/);
      await expect(b.textContent).not.toMatch(/Design system/);
      await expect(b.querySelectorAll('svg').length).toBe(1);
    });
    await step('the row keeps its 64 height and the 44 target', async () => {
      await expect(Math.round(b.getBoundingClientRect().height)).toBeGreaterThanOrEqual(64);
    });
  },
};

/** variant="plain" with `logo` (CHIP, 23 Nov 2026): the client's drawn logo stands where the name stood; the button is still
 * named "Switch client: BELLA" and keeps its ⌄ and its height. */
export const PlainLogo: Story = {
  tags: ['!dev'],
  render: () => (
    <div style={{ display: 'grid', gap: 'var(--spacing-16)', padding: 'var(--spacing-24)', background: 'var(--color-background-surface)', maxInlineSize: 'calc(var(--spacing-80) * 3)' }}>
      <ClientSwitcher variant="plain" name="BELLA" logo={<BrandMark product="bella" size={40} />} onClick={() => {}} />
    </div>
  ),
  play: async ({ canvas, canvasElement, step }) => {
    const b = canvas.getByRole('button', { name: /^Switch client: BELLA$/ });
    await step('the logo draws, the name is only the accessible text', async () => {
      await expect(b.querySelectorAll('img').length).toBe(1);
      await expect(b.querySelectorAll('svg').length).toBe(1);
      await expect(b).toHaveAttribute('aria-haspopup', 'listbox');
    });
    await step('the row keeps its 64 height', async () => {
      await expect(Math.round(b.getBoundingClientRect().height)).toBeGreaterThanOrEqual(64);
      void canvasElement;
    });
  },
};

/* what an app does with `list`: it owns open and close, and gives focus back to the switcher */
function WithClients() {
  const [open, setOpen] = useState(false);
  const [client, setClient] = useState('BELLA');
  const box = useRef<HTMLDivElement>(null);
  const close = () => {
    setOpen(false);
    box.current?.querySelector('button')?.focus();
  };
  const choose = (name: string) => () => setClient(name);
  return (
    <div ref={box} style={{ minBlockSize: 'calc(var(--spacing-80) * 4)', inlineSize: 'calc(var(--spacing-80) * 3)', padding: 'var(--spacing-12)', background: 'var(--color-background-surface)' }}>
      <ClientSwitcher
        variant="plain"
        name={client}
        expanded={open}
        onClick={() => setOpen((o) => !o)}
        list={
          open ? (
            <Menu label="Clients" onClose={close}>
              <MenuItem label="BELLA" current={client === 'BELLA'} onSelect={choose('BELLA')} />
              <MenuItem label="Sample client" current={client === 'Sample client'} note="Private" noteIcon="Lock" onSelect={choose('Sample client')} />
              <MenuDivider />
              <MenuItem label="Add a client" icon="Plus" />
            </Menu>
          ) : null
        }
      />
    </div>
  );
}

/** `list` (CHIP, 30 Nov 2026): the client list opens just under the switcher, from its left edge and as wide as its
 * longest item, so the name stays in view. The popup is announced as a menu. */
export const ListBelow: Story = {
  tags: ['!dev'],
  render: () => <WithClients />,
  play: async ({ canvas, step }) => {
    const b = canvas.getByRole('button', { name: /^Switch client: BELLA$/ });
    await step('closed: a menu popup, nothing under it', async () => {
      await expect(b).toHaveAttribute('aria-haspopup', 'menu');
      await expect(b).toHaveAttribute('aria-expanded', 'false');
      await expect(canvas.queryByRole('menu')).toBeNull();
    });
    await step('open: 4 under the switcher, from its left edge; the same button, not covered', async () => {
      await userEvent.click(b);
      const menu = canvas.getByRole('menu', { name: 'Clients' });
      await expect(b.isConnected).toBe(true);
      await expect(b).toHaveAttribute('aria-expanded', 'true');
      await expect(Math.round(menu.getBoundingClientRect().top - b.getBoundingClientRect().bottom)).toBe(4);
      await expect(Math.round(menu.getBoundingClientRect().left)).toBe(Math.round(b.getBoundingClientRect().left));
      await expect(canvas.getByRole('menuitemradio', { name: 'BELLA' })).toHaveFocus();
    });
    await step('Esc closes it and focus is back on the switcher', async () => {
      await userEvent.keyboard('{Escape}');
      await expect(canvas.queryByRole('menu')).toBeNull();
      await expect(b).toHaveFocus();
    });
    await step('choosing a client renames the switcher', async () => {
      await userEvent.click(b);
      await userEvent.click(canvas.getByRole('menuitemradio', { name: /Sample client/ }));
      await expect(b).toHaveAccessibleName('Switch client: Sample client');
      // the snapshot shows the list open
      await userEvent.click(b);
      (document.activeElement as HTMLElement | null)?.blur();
    });
  },
};
