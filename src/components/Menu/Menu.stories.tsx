import React, { useRef, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent } from 'storybook/test';
import Menu, { MenuItem, MenuDivider } from './Menu';
import Button from '../Button/Button';
import cssRaw from './Menu.module.css?raw';
import componentContract from '../../../tokens/contracts.json';
import { ComponentDocsPage } from '../../docs/DocBlocks';

const consumedTokens = Array.from(
  new Set((cssRaw.match(/var\((--[a-z0-9-]+)/g) ?? []).map((m) => m.slice('var('.length)))
).sort();

const contract = (componentContract as any).component?.menu?.$extensions?.bella ?? {};

/** Figma's example: the actions on one task card. */
const Items = () => (
  <>
    <MenuItem icon="Eye" label="Open" />
    <MenuItem icon="Copy" label="Copy link" />
    <MenuItem icon="ArrowRight" label="Move to lane" />
    <MenuDivider />
    <MenuItem icon="XmarkCircle" label="Remove from board" tone="danger" />
  </>
);

const meta: Meta<typeof Menu> = {
  title: 'Components/Actions/Menu',
  component: Menu,
  parameters: {
    docs: { page: ComponentDocsPage },
    bellaDocs: { tokens: consumedTokens, a11y: contract.a11y },
  },
  argTypes: {
    className: { control: false },
    style: { control: false },
    children: { control: false },
    onClose: { control: false },
  },
  args: { label: 'Actions for Figma check', autoFocus: false },
  render: (args) => (
    <div style={{ padding: 'var(--spacing-24)', background: 'var(--color-background-default)', display: 'flex' }}>
      <Menu {...args} style={{ inlineSize: 'calc(var(--spacing-80) * 3)' }}>
        <Items />
      </Menu>
    </div>
  ),
};
export default meta;

type Story = StoryObj<typeof Menu>;

export const Playground: Story = {};

/** Opens from a "…" button; Esc closes and focus goes back to the button. */
function Opener() {
  const [open, setOpen] = useState(false);
  const btn = useRef<HTMLDivElement>(null);
  const close = () => {
    setOpen(false);
    btn.current?.querySelector('button')?.focus();
  };
  return (
    <div style={{ padding: 'var(--spacing-24)', display: 'grid', gap: 'var(--spacing-8)', justifyItems: 'start' }}>
      <div ref={btn}>
        <Button variant="secondary" iconOnly icon="MoreHoriz" ariaLabel="More actions" onClick={() => setOpen(true)} />
      </div>
      {open ? (
        <Menu label="More actions" onClose={close} style={{ inlineSize: 'calc(var(--spacing-80) * 3)' }}>
          <Items />
        </Menu>
      ) : null}
    </div>
  );
}

export const Behavior: Story = {
  tags: ['!dev'],
  render: () => <Opener />,
  play: async ({ canvas, step }) => {
    const trigger = canvas.getByRole('button', { name: 'More actions' });
    await step('opens with focus on the first item', async () => {
      await userEvent.click(trigger);
      await expect(canvas.getByRole('menu', { name: 'More actions' })).toBeVisible();
      await expect(canvas.getByRole('menuitem', { name: 'Open' })).toHaveFocus();
    });
    await step('arrows move, End jumps to the last', async () => {
      await userEvent.keyboard('{ArrowDown}');
      await expect(canvas.getByRole('menuitem', { name: 'Copy link' })).toHaveFocus();
      await userEvent.keyboard('{End}');
      await expect(canvas.getByRole('menuitem', { name: 'Remove from board' })).toHaveFocus();
      await userEvent.keyboard('{ArrowDown}');
      await expect(canvas.getByRole('menuitem', { name: 'Open' })).toHaveFocus();
    });
    await step('every item is 44 tall', async () => {
      for (const item of canvas.getAllByRole('menuitem')) {
        await expect(item.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
      }
    });
    await step('Esc closes and focus returns to the button', async () => {
      await userEvent.keyboard('{Escape}');
      await expect(canvas.queryByRole('menu')).toBeNull();
      await expect(trigger).toHaveFocus();
    });
  },
};

/* A made-up second client: the list under CHIP's client switcher (30 Nov 2026). */
function ClientList() {
  const [client, setClient] = useState('BELLA');
  const [added, setAdded] = useState(0);
  return (
    <div style={{ padding: 'var(--spacing-24)', background: 'var(--color-background-default)', display: 'grid', gap: 'var(--spacing-8)', justifyItems: 'start' }}>
      <Menu label="Clients" autoFocus={false}>
        <MenuItem label="BELLA" current={client === 'BELLA'} onSelect={() => setClient('BELLA')} />
        <MenuItem label="Sample client" current={client === 'Sample client'} note="Private" noteIcon="Lock" onSelect={() => setClient('Sample client')} />
        <MenuDivider />
        <MenuItem label="Add a client" icon="Plus" onSelect={() => setAdded((n) => n + 1)} />
      </Menu>
      <span data-testid="chosen">{`${client}, added ${added}`}</span>
    </div>
  );
}

/** A list you choose one from: `current` marks the chosen item with a check and keeps the check's room on the others,
 * so the names line up; `note` with `noteIcon` is the trailing word ("Private"). An action sits under the divider. */
export const ChooseOne: Story = {
  render: () => <ClientList />,
  play: async ({ canvas, step }) => {
    const bella = canvas.getByRole('menuitemradio', { name: 'BELLA' });
    const sample = canvas.getByRole('menuitemradio', { name: /^Sample client\s*Private$/ });
    const add = canvas.getByRole('menuitem', { name: 'Add a client' });
    const left = (el: HTMLElement) => {
      const range = document.createRange();
      range.selectNodeContents(Array.from(el.querySelectorAll('span')).find((s) => /^(BELLA|Sample client|Add a client)$/.test(s.textContent ?? ''))!);
      return Math.round(range.getBoundingClientRect().left);
    };

    await step('the chosen one is checked and the other is not, as read by a screen reader', async () => {
      await expect(bella).toHaveAttribute('aria-checked', 'true');
      await expect(sample).toHaveAttribute('aria-checked', 'false');
      await expect(add).not.toHaveAttribute('aria-checked');
      await expect(bella.querySelectorAll('svg').length).toBe(1);
      // the lock only: no check on the one not chosen
      await expect(sample.querySelectorAll('svg').length).toBe(1);
    });

    await step('every name starts on one line, every item is 44 tall, the note ends 12 in from the right', async () => {
      await expect(new Set([left(bella), left(sample), left(add)]).size).toBe(1);
      for (const el of [bella, sample, add]) await expect(Math.round(el.getBoundingClientRect().height)).toBe(44);
      const note = canvas.getByText('Private').parentElement as HTMLElement;
      await expect(Math.round(sample.getBoundingClientRect().right - note.getBoundingClientRect().right)).toBe(12);
    });

    await step('arrows run through choices and actions; Enter chooses and the check moves', async () => {
      bella.focus();
      await userEvent.keyboard('{ArrowDown}');
      await expect(sample).toHaveFocus();
      await userEvent.keyboard('{ArrowDown}');
      await expect(add).toHaveFocus();
      await userEvent.keyboard('{ArrowDown}');
      await expect(bella).toHaveFocus();
      await userEvent.keyboard('{ArrowUp}{ArrowUp}{Enter}');
      await expect(canvas.getByTestId('chosen')).toHaveTextContent('Sample client, added 0');
      await expect(sample).toHaveAttribute('aria-checked', 'true');
      await expect(bella).toHaveAttribute('aria-checked', 'false');
      // the snapshot shows BELLA chosen, nothing focused
      await userEvent.click(bella);
      (document.activeElement as HTMLElement | null)?.blur();
    });
  },
};
