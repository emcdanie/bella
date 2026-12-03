import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import SideMenu, { type SideMenuItem } from './SideMenu';
import BrandMark from '../BrandMark/BrandMark';
import SearchField from '../SearchField/SearchField';
import Button from '../Button/Button';
import Tooltip from '../Tooltip/Tooltip';
import TreeItem from '../TreeItem/TreeItem';
import Menu, { MenuDivider, MenuItem } from '../Menu/Menu';
import cssRaw from './SideMenu.module.css?raw';
import componentContract from '../../../tokens/contracts.json';
import { ComponentDocsPage } from '../../docs/DocBlocks';

const consumedTokens = Array.from(
  new Set((cssRaw.match(/var\((--[a-z0-9-]+)/g) ?? []).map((m) => m.slice('var('.length)))
).sort();

const contract = (componentContract as any).component?.['side-menu']?.$extensions?.bella ?? {};

/* The published Side menu's content (Figma 1709:48082) */
const ITEMS: SideMenuItem[] = [
  { label: 'Search', icon: 'Search' },
  { label: 'Home', href: '#home', icon: 'Home' },
  { label: 'Needs you', href: '#needs-you', icon: 'Bell', badge: 3, current: true },
  { label: 'Not again', href: '#not-again', icon: 'ViewGrid' },
];
const PINNED: SideMenuItem[] = [
  { label: 'Components', href: '#components', icon: 'ViewGrid' },
  { label: 'System map', href: '#system-map', icon: 'Map' },
];
const PROJECTS: SideMenuItem[] = [
  { label: 'CHIP', href: '#chip' },
  { label: 'Site', href: '#site' },
  { label: 'BELLA', href: '#bella' },
];
const FOOT: SideMenuItem[] = [
  { label: 'Team', href: '#team', icon: 'Group' },
  { label: 'Settings', href: '#settings', icon: 'Settings' },
];

const meta: Meta<typeof SideMenu> = {
  title: 'Patterns/CHIP app/SideMenu',
  tags: ['!autodocs'],
  component: SideMenu,
  parameters: {
    layout: 'fullscreen',
    docs: { page: ComponentDocsPage },
    bellaDocs: { tokens: consumedTokens, a11y: contract.a11y },
  },
  args: { items: ITEMS, pinned: PINNED, projects: PROJECTS, foot: FOOT, showPinned: true, showProjects: true },
  argTypes: {
    items: { control: false },
    pinned: { control: false },
    projects: { control: false },
    foot: { control: false },
    onNavigate: { control: false },
    onClientClick: { control: false },
    clientList: { control: false },
    search: { control: false },
    clientLogo: { control: false },
    className: { control: false },
    style: { control: false },
  },
};
export default meta;

type Story = StoryObj<typeof SideMenu>;

/* the Figma frame is 840 tall: ten 80 steps and a 40 */
const HEIGHT = 'calc(var(--spacing-80) * 10 + var(--spacing-40))';

const Column = (props: React.ComponentProps<typeof SideMenu>) => (
  <div style={{ blockSize: HEIGHT, display: 'flex' }}>
    <SideMenu {...props} />
  </div>
);

/** The published Side menu over the page ground, in the toolbar theme (the visual audit shoots every theme): the plain switcher, Go to,
 * Pinned, Projects, and Team and Settings at the foot. "Needs you" is the page you are on: bold ink, no fill. */
export const Default: Story = {
  tags: ['!dev'],
  render: (args) => (
    <div style={{ background: 'var(--color-background-default)', paddingInlineEnd: 'var(--spacing-32)' }}>
      <Column {...args} />
    </div>
  ),
};

/** clientLogo (CHIP, 23 Nov 2026, "BELLA has a logo too"): the client's own logo stands where the name stood; `client` stays the
 * switcher's accessible name. */
export const WithLogo: Story = {
  tags: ['!dev'],
  args: { clientLogo: <BrandMark product="bella" size={40} /> },
  render: (args) => (
    <div style={{ background: 'var(--color-background-default)', paddingInlineEnd: 'var(--spacing-32)' }}>
      <Column {...args} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    const b = c.getByRole('button', { name: /Switch client: BELLA/ });
    await expect(b.querySelector('[data-bella-component="brand-wordmark"], svg')).toBeTruthy();
    await expect(Math.round(b.getBoundingClientRect().height)).toBeGreaterThanOrEqual(64);
  },
};

/** search (CHIP, 23 Nov 2026: one search, where Figma has its Find field): the Find field is the menu's first row, with its
 * filter button after it; the Search row leaves `items`. The slot is the search landmark; field and button are 44 targets
 * that end on the rows' right edge, 16 above the first row (the gap between the menu's groups). */
export const WithSearch: Story = {
  tags: ['!dev'],
  args: {
    items: ITEMS.filter((it) => it.label !== 'Search'),
    search: (
      <>
        <SearchField placeholder="Find" showShortcut={false} />
        <Tooltip label="Filter results">
          <Button variant="tertiary" iconOnly icon="FilterList" ariaLabel="Filter results" />
        </Tooltip>
      </>
    ),
  },
  render: (args) => (
    <div style={{ background: 'var(--color-background-default)', paddingInlineEnd: 'var(--spacing-32)' }}>
      <Column {...args} />
    </div>
  ),
  play: async ({ canvasElement, step }) => {
    const c = within(canvasElement);
    const menu = canvasElement.querySelector('[data-bella-component="side-menu"]') as HTMLElement;
    const landmark = c.getByRole('search');
    const field = within(landmark).getByRole('searchbox', { name: 'Find' });
    const box = field.closest('[data-bella-component="search-field"]') as HTMLElement;
    const filter = within(landmark).getByRole('button', { name: 'Filter results' });
    const home = c.getByRole('link', { name: 'Home' });
    const r = (el: Element) => el.getBoundingClientRect();

    await step('the field stands on its own: 16 under the switcher, 16 above the first row (the gap between groups), no Search row', async () => {
      await expect(c.queryByRole('button', { name: 'Search' })).toBeNull();
      await expect(Math.round(r(box).top - r(menu.firstElementChild as Element).bottom)).toBe(16);
      await expect(Math.round(r(home).top - r(landmark).bottom)).toBe(16);
    });

    await step('field and button are 44 targets, 12 apart (room for the field focus ring), and span the rows (12 in from each side)', async () => {
      await expect(Math.round(r(box).height)).toBe(44);
      await expect(Math.round(r(filter).height)).toBeGreaterThanOrEqual(44);
      await expect(Math.round(r(filter).width)).toBeGreaterThanOrEqual(44);
      await expect(Math.round(r(box).left)).toBe(Math.round(r(home).left));
      await expect(Math.round(r(filter).right)).toBe(Math.round(r(home).right));
      await expect(Math.round(r(filter).left - r(box).right)).toBe(12);
      await expect(Math.round(r(menu).width)).toBe(232);
    });

    await step('Tab reaches the field after the switcher, then the filter, then the rows', async () => {
      (document.activeElement as HTMLElement | null)?.blur();
      await userEvent.tab();
      await userEvent.tab();
      await expect(document.activeElement).toBe(field);
      await userEvent.tab();
      await expect(document.activeElement).toBe(filter);
      await userEvent.tab();
      await expect(document.activeElement).toBe(home);
      // the snapshot shows the menu at rest
      (document.activeElement as HTMLElement | null)?.blur();
    });
  },
};

/** A row's sub-list (CHIP, 23 Nov 2026): System's components open under System, a find field first, then the parts
 *  grouped by her task (Needs work open, Pinned, All). The group's name says the state, so its rows carry no mark. */
export const WithSub: Story = {
  tags: ['!dev'],
  args: {
    items: [
      { label: 'Home', href: '#home', icon: 'Home' },
      {
        label: 'System',
        href: '#system',
        icon: 'ViewGrid',
        current: true,
        sub: (
          <>
            <SearchField placeholder="Find a part" showShortcut={false} />
            <ul style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-4)', margin: 0, padding: 0, listStyle: 'none' }} aria-label="Components">
              <li><TreeItem kind="group" label="Needs work" count={2} open /></li>
              <li><TreeItem kind="item" label="AppTile" href="#apptile" /></li>
              <li><TreeItem kind="item" label="Icon" href="#icon" current /></li>
              <li><TreeItem kind="group" label="Pinned" count={1} open={false} /></li>
              <li><TreeItem kind="group" label="All" count={98} open={false} /></li>
            </ul>
          </>
        ),
      },
      { label: 'Needs you', href: '#needs-you', icon: 'Bell', badge: 3 },
    ],
  },
  render: (args) => (
    <div style={{ background: 'var(--color-background-default)', paddingInlineEnd: 'var(--spacing-32)' }}>
      <Column {...args} />
    </div>
  ),
  play: async ({ canvasElement, step }) => {
    const c = within(canvasElement);
    const system = c.getByRole('link', { name: 'System' });
    const field = c.getByRole('searchbox', { name: 'Find a part' });
    const box = field.closest('[data-bella-component="search-field"]') as HTMLElement;
    const next = c.getByRole('link', { name: /Needs you/ });
    const r = (el: Element) => el.getBoundingClientRect();
    await step('the sub-list sits under its row, indented, before the next row', async () => {
      await expect(Math.round(r(box).top - r(system).bottom)).toBe(4);
      await expect(r(box).left).toBeGreaterThan(r(system).left);
      await expect(r(next).top).toBeGreaterThan(r(box).bottom);
    });
    await step('its rows keep their 44 targets and the field its 44', async () => {
      await expect(Math.round(r(box).height)).toBe(44);
      await expect(Math.round(r(c.getByRole('link', { name: 'AppTile' })).height)).toBeGreaterThanOrEqual(44);
    });
  },
};

/** Show pinned and Show projects off: Go to, then the foot. */
export const GroupsOff: Story = {
  tags: ['!dev'],
  args: { showPinned: false, showProjects: false },
  render: (args) => (
    <div style={{ background: 'var(--color-background-default)', paddingInlineEnd: 'var(--spacing-32)' }}>
      <Column {...args} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.queryAllByText('Pinned')).toHaveLength(0);
    await expect(c.queryAllByText('Projects')).toHaveLength(0);
    await expect(c.getByRole('link', { name: 'Team' })).toBeInTheDocument();
  },
};

/** Behavior: a nav landmark named "Main" with lists; the current row is aria-current="page", bold with no
 * fill; Tab runs top to bottom; every row is a 44 target; labels never break; the foot sits at the bottom. */
export const Behavior: Story = {
  tags: ['!dev'],
  render: (args) => (
    <div style={{ background: 'var(--color-background-default)', paddingInlineEnd: 'var(--spacing-32)' }}>
      <Column {...args} />
    </div>
  ),
  play: async ({ canvasElement, step }) => {
    const c = within(canvasElement);
    const menu = canvasElement.querySelector('[data-bella-component="side-menu"]') as HTMLElement;
    const nav = c.getByRole('navigation', { name: 'Main' });

    await step('232 wide, a nav landmark with labelled lists', async () => {
      await expect(Math.round(menu.getBoundingClientRect().width)).toBe(232);
      await expect(within(nav).getByRole('list', { name: 'Pinned' })).toBeInTheDocument();
      await expect(within(nav).getByRole('list', { name: 'Projects' })).toBeInTheDocument();
    });

    await step('the current page: aria-current, bold ink on the selected light blue in Chip', async () => {
      const current = c.getByRole('link', { name: /Needs you/ });
      await expect(current).toHaveAttribute('aria-current', 'page');
      const root = document.documentElement;
      const was = root.getAttribute('data-theme');
      root.setAttribute('data-theme', 'chip-light');
      try {
        await expect(Number(getComputedStyle(current).fontWeight)).toBeGreaterThanOrEqual(600);
        // after the 150 hover/fill transition settles
        // no fill is the Chip rule; BELLA's own theme keeps its brand fill
        // Chip: the selected light blue, like a selected tab (22 Nov)
        await waitFor(() => expect(getComputedStyle(current).backgroundColor).not.toMatch(/, 0\)$|transparent/));
      } finally {
        if (was) root.setAttribute('data-theme', was);
        else root.removeAttribute('data-theme');
      }
      await expect(canvasElement.querySelectorAll('[aria-current="page"]')).toHaveLength(1);
    });

    await step('Tab order runs top to bottom', async () => {
      const order = [/^Switch client: ?BELLA$/, /^Search$/, /^Home$/, /^Needs you ?3$/, /^Not again$/, /^Components$/, /^System map$/, /^CHIP$/, /^Site$/, /^BELLA$/, /^Team$/, /^Settings$/];
      (document.activeElement as HTMLElement | null)?.blur();
      for (const name of order) {
        await userEvent.tab();
        await expect(document.activeElement).toHaveAccessibleName(name);
      }
    });

    await step('every row is a 44 target and every label sits on one line', async () => {
      for (const el of Array.from(menu.querySelectorAll<HTMLElement>('[data-bella-component="nav-item"]'))) {
        // 44 exactly: a label on two lines (2 x 24) would make the row 48
        await expect(Math.round(el.getBoundingClientRect().height)).toBe(44);
      }
    });

    await step('labels as Figma: 400 on every row, 600 on the current one', async () => {
      for (const el of Array.from(menu.querySelectorAll<HTMLElement>('[data-bella-component="nav-item"]'))) {
        const want = el.getAttribute('aria-current') === 'page' ? '600' : '400';
        await expect(getComputedStyle(el).fontWeight).toBe(want);
      }
    });

    await step('spacing as Figma (1709:48082): 16 between switcher, groups and foot; 4 inside a group; labels 28 (Figma 27)', async () => {
      const top = (el: Element) => el.getBoundingClientRect().top - menu.getBoundingClientRect().top;
      const bottom = (el: Element) => el.getBoundingClientRect().bottom - menu.getBoundingClientRect().top;
      const link = (name: RegExp | string) => c.getByRole(name === 'Search' ? 'button' : 'link', { name });
      const switcher = menu.firstElementChild as HTMLElement;
      await expect(Math.round(top(c.getByRole('button', { name: 'Search' })) - bottom(switcher))).toBe(16);
      await expect(Math.round(top(link('Home')) - bottom(c.getByRole('button', { name: 'Search' })))).toBe(4);
      const pinned = c.getByText('Pinned');
      const projects = c.getByText('Projects');
      await expect(Math.round(pinned.getBoundingClientRect().height)).toBe(28);
      await expect(Math.round(top(pinned) - bottom(link('Not again')))).toBe(16);
      await expect(Math.round(top(link('Components')) - bottom(pinned))).toBe(4);
      await expect(Math.round(top(projects) - bottom(link('System map')))).toBe(16);
      // Figma rows (from the menu top): Components 319, CHIP 458, Team 724; within 2
      await expect(Math.abs(top(link('Components')) - 319)).toBeLessThanOrEqual(2);
      await expect(Math.abs(top(link('CHIP')) - 458)).toBeLessThanOrEqual(2);
      await expect(Math.abs(top(link('Team')) - 724)).toBeLessThanOrEqual(2);
      await expect(Math.round(top(link('Settings')) - bottom(link('Team')))).toBe(4);
    });

    await step('group labels are 16, never smaller', async () => {
      const lbl = c.getByText('Pinned');
      await expect(getComputedStyle(lbl).fontSize).toBe('16px');
    });

    await step('Team and Settings sit at the bottom', async () => {
      const settings = c.getByRole('link', { name: 'Settings' }).getBoundingClientRect();
      const m = menu.getBoundingClientRect();
      await expect(Math.round(m.bottom - settings.bottom)).toBe(24);
    });
  },
};

/** clientList (CHIP, 30 Nov 2026): the open client list lies over the rows, 4 under the switcher, so the client's name
 * stays in view; nothing below it moves. */
export const ClientListOpen: Story = {
  tags: ['!dev'],
  args: {
    clientExpanded: true,
    clientList: (
      <Menu label="Clients" autoFocus={false}>
        <MenuItem label="BELLA" current />
        <MenuItem label="Sample client" current={false} note="Private" noteIcon="Lock" />
        <MenuDivider />
        <MenuItem label="Add a client" icon="Plus" />
      </Menu>
    ),
  },
  render: (args) => (
    <div style={{ background: 'var(--color-background-default)', paddingInlineEnd: 'var(--spacing-80)' }}>
      <Column {...args} />
    </div>
  ),
  play: async ({ canvasElement, step }) => {
    const c = within(canvasElement);
    const b = c.getByRole('button', { name: /^Switch client: ?BELLA$/ });
    const menu = c.getByRole('menu', { name: 'Clients' });
    await step('under the switcher, on its left edge, over the rows', async () => {
      await expect(Math.round(menu.getBoundingClientRect().top - b.getBoundingClientRect().bottom)).toBe(4);
      await expect(Math.round(menu.getBoundingClientRect().left)).toBe(Math.round(b.getBoundingClientRect().left));
      const first = c.getByRole('button', { name: 'Search' });
      await expect(Math.round(first.getBoundingClientRect().top - b.getBoundingClientRect().bottom)).toBe(16);
    });
    await step('the list is what a click lands on, not the row under it', async () => {
      const item = c.getByRole('menuitemradio', { name: /Sample client/ });
      const r = item.getBoundingClientRect();
      await expect(item.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2))).toBe(true);
    });
  },
};

/** scroll="menu" (CHIP Components, option A, 1 Dec 2026): a long sub-list under System makes the whole menu scroll as one
 *  in the box it sits in; the rows have no scroll box of their own, and the foot follows the rows. */
export const ScrollsAsOne: Story = {
  tags: ['!dev'],
  args: {
    scroll: 'menu',
    items: [
      { label: 'Home', href: '#home', icon: 'Home' },
      {
        label: 'System',
        href: '#system',
        icon: 'ViewGrid',
        current: true,
        sub: (
          <ul style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-4)', margin: 0, padding: 0, listStyle: 'none' }} aria-label="Components">
            {['ActionChip', 'AppTile', 'Avatar', 'BarChart', 'BoardLane', 'Branch', 'Button', 'Card', 'Drawer', 'Icon'].map((n) => (
              <li key={n}><TreeItem kind="item" label={n} href={`#${n}`} /></li>
            ))}
          </ul>
        ),
      },
      { label: 'Needs you', href: '#needs-you', icon: 'Bell', badge: 3 },
    ],
  },
  render: (args) => (
    <div style={{ background: 'var(--color-background-default)', paddingInlineEnd: 'var(--spacing-32)' }}>
      <div style={{ blockSize: 'calc(var(--spacing-80) * 6)', display: 'flex', overflowY: 'auto' }} data-testid="box">
        <SideMenu {...args} />
      </div>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const box = canvasElement.querySelector('[data-testid="box"]') as HTMLElement;
    await expect(box.scrollHeight).toBeGreaterThan(box.clientHeight);
    const scrollers = Array.from(box.querySelectorAll('*')).filter((el) => /(auto|scroll)/.test(getComputedStyle(el).overflowY) && el.scrollHeight > el.clientHeight + 1);
    await expect(scrollers.length).toBe(0);
    // the foot stays in view at the bottom of the box while the rows scroll under it (1 Dec 2026)
    const foot = Array.from(box.querySelectorAll('a')).find((a) => a.textContent?.includes('Team')) as HTMLElement;
    await expect(foot.getBoundingClientRect().bottom).toBeLessThanOrEqual(box.getBoundingClientRect().bottom + 1);
  },
};
