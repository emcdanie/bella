import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import Screen from './Screen';
import NavItem from '../NavItem/NavItem';
import IconRail from '../IconRail/IconRail';
import SearchField from '../SearchField/SearchField';
import TopBar from '../TopBar/TopBar';
import TabBar from '../TabBar/TabBar';
import SideMenu from '../SideMenu/SideMenu';
import Button from '../Button/Button';
import Card from '../Card/Card';
import Link from '../Link/Link';
import cssRaw from './Screen.module.css?raw';
import componentContract from '../../../tokens/contracts.json';
import { ComponentDocsPage } from '../../docs/DocBlocks';

const consumedTokens = Array.from(new Set((cssRaw.match(/var\((--[a-z0-9-]+)/g) ?? []).map((m) => m.slice('var('.length)))).sort();
const contract = (componentContract as any).component?.screen?.$extensions?.bella ?? {};

const menu = (
  <SideMenu
    client="Product"
    items={[
      { label: 'Work', href: '#work', icon: 'CheckCircle', current: true },
      { label: 'Health', href: '#health', icon: 'Activity' },
      { label: 'System', href: '#system', icon: 'ViewGrid' },
    ]}
    foot={[{ label: 'Team', href: '#team', icon: 'Group' }]}
  />
);

const lead = (
  <span style={{ display: 'inline-flex', gap: 'var(--spacing-8)', alignItems: 'center' }}>
    <Button variant="tertiary" iconOnly icon="SidebarCollapse" ariaLabel="Hide menu" />
    <Link href="#work">Product</Link>
  </span>
);

const content = (
  <Card>
    <p style={{ margin: 0 }}>The content slot: the page's one content component.</p>
  </Card>
);

const meta: Meta<typeof Screen> = {
  title: 'Patterns/CHIP app/Screen',
  tags: ['!autodocs'],
  component: Screen,
  parameters: {
    layout: 'fullscreen',
    docs: { page: ComponentDocsPage },
    bellaDocs: { tokens: consumedTokens, a11y: contract.a11y },
  },
  argTypes: { menu: { control: false }, lead: { control: false }, actions: { control: false }, overlay: { control: false }, children: { control: false } },
  args: {
    menu,
    lead,
    title: 'Health',
    actions: <Button variant="primary" size="sm">New</Button>,
    children: content,
  },
};
export default meta;

type Story = StoryObj<typeof Screen>;

/** The side menu, the one top row and the content. */
export const Default: Story = { tags: ['!dev'] };

/** With tabs under the row: the content is the selected tab's panel. */
export const WithTabs: Story = {
  tags: ['!dev'],
  args: {
    title: 'Components',
    tabs: {
      items: [
        { id: 'components', label: 'Components' },
        { id: 'foundations', label: 'Foundations' },
        { id: 'history', label: 'History' },
      ],
      value: 'components',
      onChange: () => {},
      label: 'System views',
      idBase: 'story-screen',
    },
  },
};

/** The menu hidden (or stepped out into a Drawer below 1024): the main column takes the whole width. */
export const NoMenu: Story = {
  tags: ['!dev'],
  args: { menu: undefined },
};

/** Behavioral suite: one h1, one main landmark, the menu after the page in the source, each tab's panel present. */
export const Behavior: Story = {
  tags: ['!dev'],
  args: { ...WithTabs.args },
  play: async ({ canvasElement }) => {
    const root = canvasElement.querySelector('[data-bella-component="screen"]') as HTMLElement;
    await expect(root).toBeTruthy();
    await expect(root.querySelectorAll('h1').length).toBe(1);
    await expect(root.querySelectorAll('main').length).toBe(1);
    const parts = [...root.children].map((c) => c.getAttribute('data-screen-part'));
    await expect(parts.indexOf('main')).toBeLessThan(parts.indexOf('menu'));
    const tabs = [...root.querySelectorAll('[role="tab"]')];
    await expect(tabs.length).toBe(3);
    for (const t of tabs) {
      const id = t.getAttribute('aria-controls');
      await expect(id && root.querySelector(`#${id}`)).toBeTruthy();
    }
    const content = root.querySelector('[data-screen-part="content"]') as HTMLElement;
    await expect(getComputedStyle(content).overflowY).toBe('auto');
  },
};

/** top: the app frame (CHIP, 17 Dec 2026). The bar and the project strip are the frame; the menu and the page are one sheet in it. */
export const Framed: Story = {
  tags: ['!dev'],
  args: {
    top: (
      <TopBar
        showPlace={false}
        lead={
          <>
            <Button variant="tertiary" iconOnly icon="NavArrowLeft" ariaLabel="Back" />
            <Button variant="tertiary" iconOnly icon="NavArrowRight" ariaLabel="Forward" />
          </>
        }
        right={<Button variant="tertiary" iconOnly icon="SidebarCollapse" ariaLabel="Hide projects" ariaExpanded />}
        search={<SearchField tone="surface" fill label="Find" placeholder="Find" showShortcut={false} value="" onChange={() => {}} />}
      />
    ),
    menu: (
      <div style={{ display: 'flex', flex: '1 1 auto', minBlockSize: 0 }}>
        <IconRail tone="frame" logo={null} label="Projects">
          <NavItem iconOnly initial="All" label="All projects" href="#all" current />
          <NavItem iconOnly initial="B" label="BELLA" href="#bella" />
        </IconRail>
        <IconRail tone="sheet" logo={null}>
          <NavItem stacked label="Work" icon="CheckCircle" href="#work" />
          <NavItem stacked label="Health" icon="Activity" href="#health" current />
        </IconRail>
      </div>
    ),
  },
  play: async ({ canvasElement }) => {
    const frame = canvasElement.querySelector('[data-bella-component="screen"]') as HTMLElement;
    const part = (n: string) => canvasElement.querySelector(`[data-screen-part="${n}"]`) as HTMLElement;
    const at = (e: Element) => e.getBoundingClientRect();
    const [, sheet] = [...canvasElement.querySelectorAll('[data-bella-component="icon-rail"]')] as HTMLElement[];
    // one sheet: the menu and the page touch, start at one height, round its two top corners and leave frame at the right
    expect(Math.abs(at(sheet).right - at(part('main')).left)).toBeLessThanOrEqual(1);
    expect(Math.abs(at(sheet).top - at(part('main')).top)).toBeLessThanOrEqual(1);
    expect(getComputedStyle(sheet).borderTopLeftRadius).toBe(getComputedStyle(part('main')).borderTopRightRadius);
    expect(getComputedStyle(sheet).borderTopLeftRadius).not.toBe('0px');
    expect(Math.round(at(frame).right - at(part('main')).right)).toBe(4);
    // the frame stands apart from the sheet, in every theme
    expect(getComputedStyle(frame).backgroundColor).not.toBe(getComputedStyle(sheet).backgroundColor);
    // the search starts where the page's content starts
    const pad = parseFloat(getComputedStyle(part('content')).paddingLeft);
    expect(Math.abs(at(canvasElement.querySelector('[role="search"]')!).left - (at(part('content')).left + pad))).toBeLessThanOrEqual(1);
  },
};

/** foot: a phone's TabBar. The page ends above it, so nothing is ever under it. */
export const WithFoot: Story = {
  tags: ['!dev'],
  args: {
    menu: undefined,
    foot: (
      <TabBar>
        <NavItem stacked label="Work" icon="CheckCircle" href="#work" current />
        <NavItem stacked label="Health" icon="Activity" href="#health" />
        <NavItem stacked label="More" icon="MoreHoriz" ariaHaspopup="dialog" ariaExpanded={false} />
      </TabBar>
    ),
  },
  play: async ({ canvasElement }) => {
    const part = (n: string) => canvasElement.querySelector(`[data-screen-part="${n}"]`)!.getBoundingClientRect();
    expect(part('content').bottom).toBeLessThanOrEqual(part('foot').top + 1);
    const frame = canvasElement.querySelector('[data-bella-component="screen"]')!.getBoundingClientRect();
    expect(Math.round(part('foot').bottom)).toBe(Math.round(frame.bottom));
  },
};
