import React, { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import Drawer from './Drawer';
import Button from '../Button/Button';
import NavList from '../NavList/NavList';
import ClientSwitcher from '../ClientSwitcher/ClientSwitcher';
import Menu, { MenuDivider, MenuItem } from '../Menu/Menu';
import drawerCssRaw from './Drawer.module.css?raw';
import componentContract from '../../../tokens/contracts.json';
import { ComponentDocsPage } from '../../docs/DocBlocks';

const consumedTokens = Array.from(
  new Set((drawerCssRaw.match(/var\((--[a-z0-9-]+)/g) ?? []).map((m) => m.slice('var('.length)))
).sort();

const drawerContract = (componentContract as any).component?.drawer?.$extensions?.bella ?? {};

const meta: Meta<typeof Drawer> = {
  title: 'Components/Layout and navigation/Drawer',
  component: Drawer,
  parameters: {
    docs: { page: ComponentDocsPage },
    bellaDocs: { tokens: consumedTokens, a11y: drawerContract.a11y },
  },
};
export default meta;

type Story = StoryObj<typeof Drawer>;

/* The published Drawer's sample content (Figma 172:622): the NavList with two groups and a footer. */
const GROUPS = [
  {
    label: 'Workspace',
    items: [
      { href: '#overview', label: 'Overview', icon: 'ViewGrid' as const },
      { href: '#components', label: 'Components', icon: 'Table' as const, badge: 18, current: true },
      { href: '#map', label: 'Map', icon: 'Map' as const },
    ],
  },
  {
    label: 'Library',
    items: [
      { href: '#search', label: 'Search', icon: 'Search' as const },
      { href: '#resources', label: 'Resources', icon: 'ArrowUpRight' as const, badge: 6 },
    ],
  },
];

function Harness({ startOpen = false, side, size, withFooter = false, status, tall = false }: { startOpen?: boolean; side?: 'left' | 'right' | 'bottom'; size?: 'sm' | 'md' | 'lg'; withFooter?: boolean; status?: string; tall?: boolean }) {
  const [open, setOpen] = useState(startOpen);
  const [closes, setCloses] = useState(0);
  return (
    <div style={{ display: 'grid', gap: 'var(--spacing-12)', justifyItems: 'start', minHeight: 'calc(var(--spacing-80) * 5)' }}>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Open menu
      </Button>
      <span data-testid="closes">{closes}</span>
      <Drawer
        open={open}
        onClose={() => {
          setOpen(false);
          setCloses((n) => n + 1);
        }}
        label="Navigation"
        side={side}
        size={size}
        status={status}
        footer={
          withFooter ? (
            <>
              <Button variant="secondary" onClick={() => setOpen(false)}>
                Reset
              </Button>
              <Button variant="primary" onClick={() => setOpen(false)}>
                Apply
              </Button>
            </>
          ) : undefined
        }
      >
        <NavList label="Sections" groups={GROUPS} onToggle={() => {}} footer="BELLA v0.4.0" />
        {tall ? <div aria-hidden="true" style={{ blockSize: 'calc(var(--spacing-80) * 20)' }} /> : null}
      </Drawer>
    </div>
  );
}

/** Closed: only the trigger. Open it to see the panel slide in over the scrim. */
export const Default: Story = {
  render: () => <Harness />,
};

/** Open: the raised panel at the left edge, a hairline edge, the scrim over the page. */
export const Open: Story = {
  tags: ['!dev'],
  render: () => <Harness startOpen />,
};

/** side="right": the same panel from the right edge, for a tool panel. */
export const Right: Story = {
  render: () => <Harness startOpen side="right" />,
};

/** Behavioral suite: a modal dialog named by its title; focus moves in and
 * stays in; Esc, Close and the scrim close it; focus returns to the trigger. */
export const Behavior: Story = {
  tags: ['!dev'],
  render: () => <Harness />,
  play: async ({ canvas, step }) => {
    const trigger = canvas.getByRole('button', { name: 'Open menu' });
    const dialog = () => document.querySelector('dialog[data-bella-component="drawer"]') as HTMLDialogElement;

    await step('opens as a modal dialog named by its title, focus inside', async () => {
      await userEvent.click(trigger);
      await waitFor(() => expect(dialog().open).toBe(true));
      expect(dialog().matches(':modal')).toBe(true);
      expect(dialog()).toHaveAccessibleName('Navigation');
      expect(dialog().contains(document.activeElement)).toBe(true);
    });

    await step('Tab stays inside the drawer', async () => {
      for (let i = 0; i < 6; i++) {
        await userEvent.tab();
        expect(dialog().contains(document.activeElement) || document.activeElement === document.body).toBe(true);
      }
    });

    await step('Esc closes it and focus returns to the trigger', async () => {
      await userEvent.keyboard('{Escape}');
      await waitFor(() => expect(dialog().open).toBe(false));
      await waitFor(() => expect(canvas.getByTestId('closes').textContent).toBe('1'));
      expect(document.activeElement).toBe(trigger);
    });

    await step('the Close button closes it', async () => {
      await userEvent.click(trigger);
      await waitFor(() => expect(dialog().open).toBe(true));
      await userEvent.click(dialog().querySelector('button[data-bella-component="button"]')!);
      await waitFor(() => expect(dialog().open).toBe(false));
      await waitFor(() => expect(canvas.getByTestId('closes').textContent).toBe('2'));
      expect(document.activeElement).toBe(trigger);
    });

    await step('a click on the scrim closes it', async () => {
      await userEvent.click(trigger);
      await waitFor(() => expect(dialog().open).toBe(true));
      dialog().dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await waitFor(() => expect(dialog().open).toBe(false));
    });
  },
};

/** footer (BellaComponents, 11 Nov 2026): actions pinned under the body,
 * above a hairline. At most one primary. */
export const WithFooter: Story = {
  render: () => <Harness startOpen withFooter status="Checks ran 2 min ago" />,
  play: async () => {
    const dialog = document.querySelector('dialog[open]') as HTMLElement;
    await expect(within(dialog).getByRole('button', { name: 'Apply' })).toBeVisible();
  },
};

/** footerNote (23 Nov 2026): the helper text at the left of the footer's row, the action at the right edge of the
 * same row, primary last. It wraps under itself, never under the button. */
export const WithFooterNote: Story = {
  tags: ['!dev'],
  render: () => {
    const [open, setOpen] = useState(true);
    return (
      <Drawer
        open={open}
        onClose={() => setOpen(false)}
        label="Gaps"
        side="right"
        size="lg"
        status="12 parts BELLA can't give yet"
        footerNote="Opens the plan to build them; nothing runs until you approve it."
        footer={
          <Button variant="primary" onClick={() => setOpen(false)}>
            Plan the build
          </Button>
        }
      >
        <NavList label="Sections" groups={GROUPS} onToggle={() => {}} />
      </Drawer>
    );
  },
  play: async () => {
    const dialog = document.querySelector('dialog[open]') as HTMLElement;
    const note = within(dialog).getByText(/nothing runs until you approve it/);
    const button = within(dialog).getByRole('button', { name: 'Plan the build' });
    await expect(note).toBeVisible();
    // one row: the note and the button share a line, the button at the right edge
    const n = note.getBoundingClientRect();
    const b = button.getBoundingClientRect();
    await expect(n.right).toBeLessThanOrEqual(b.left);
    await expect(Math.abs((n.top + n.bottom) / 2 - (b.top + b.bottom) / 2)).toBeLessThan(b.height / 2);
  },
};

/** Header and footer stay put, only the body scrolls (23 Nov 2026), with short content and with long content that
 *  holds absolutely placed screen-reader text (as Progress has): the footer's bottom is the drawer's bottom edge and
 *  the drawer itself never scrolls. */
function PinnedFooter({ rows }: { rows: number }) {
  const [open, setOpen] = useState(true);
  return (
    <Drawer
      open={open}
      onClose={() => setOpen(false)}
      label={rows > 10 ? 'Long content' : 'Short content'}
      side="right"
      size="lg"
      footerNote="Opens the plan; nothing runs until you approve it."
      footer={<Button variant="primary" onClick={() => setOpen(false)}>Plan the build</Button>}
    >
      <ul style={{ margin: 0, padding: 'var(--spacing-16)', display: 'grid', gap: 'var(--spacing-12)' }}>
        {Array.from({ length: rows }, (_, i) => (
          <li key={i}>
            {`Part ${i + 1}`}
            <span style={{ position: 'absolute', inlineSize: 1, blockSize: 1, overflow: 'hidden', clipPath: 'inset(50%)' }}>{`Part ${i + 1}: ${i} differences`}</span>
          </li>
        ))}
      </ul>
    </Drawer>
  );
}
const pinned = async () => {
  const dialog = document.querySelector('dialog[open]') as HTMLDialogElement;
  const body = dialog.querySelector(':scope > [role="region"]') as HTMLElement;
  const footer = body.nextElementSibling as HTMLElement;
  await expect(dialog.scrollHeight).toBeLessThanOrEqual(dialog.clientHeight + 1);
  await expect(Math.abs(footer.getBoundingClientRect().bottom - dialog.getBoundingClientRect().bottom)).toBeLessThan(1.5);
};
/** Her pick A (23 Nov 2026): scrolled halfway, the head casts shadow/md over the content and the footer casts
 *  shadow/md-up; at the top, the head has no shadow. */
export const EdgesWhileScrolled: Story = {
  tags: ['!dev'],
  render: () => <PinnedFooter rows={60} />,
  play: async () => {
    const dialog = document.querySelector('dialog[open]') as HTMLDialogElement;
    const body = dialog.querySelector(':scope > [role="region"]') as HTMLElement;
    const head = dialog.firstElementChild as HTMLElement;
    const footer = body.nextElementSibling as HTMLElement;
    await waitFor(() => expect(getComputedStyle(footer).boxShadow).not.toBe('none'));
    await expect(getComputedStyle(head).boxShadow).toBe('none');
    body.scrollTop = (body.scrollHeight - body.clientHeight) / 2;
    body.dispatchEvent(new Event('scroll'));
    await waitFor(() => expect(getComputedStyle(head).boxShadow).not.toBe('none'));
  },
};
export const FooterPinnedShort: Story = { tags: ['!dev'], render: () => <PinnedFooter rows={3} />, play: pinned };
export const FooterPinnedLong: Story = { tags: ['!dev'], render: () => <PinnedFooter rows={60} />, play: pinned };

/** Goes as it came (rule "Motion that shows what happened", item 8): Close slides the panel back to
 * its edge and fades the scrim, once, then the dialog closes and focus returns. Reduced motion: it
 * closes at once. */
export const SlidesOut: Story = {
  tags: ['!dev'],
  render: () => <Harness />,
  play: async ({ canvas, step }) => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const trigger = canvas.getByRole('button', { name: 'Open menu' });
    const dialog = () => document.querySelector('dialog[data-bella-component="drawer"]') as HTMLDialogElement;
    await userEvent.click(trigger);
    await waitFor(() => expect(dialog().open).toBe(true));
    await step(reduced ? 'reduced motion: Close closes at once' : 'Close slides it out before it closes', async () => {
      await userEvent.click(dialog().querySelector('button[data-bella-component="button"]')!);
      if (!reduced) {
        await expect(dialog().dataset.closing).toBe('true');
        await expect(getComputedStyle(dialog()).animationName).toMatch(/drawerOut/);
      }
      await waitFor(() => expect(dialog().open).toBe(false));
      await expect(dialog().dataset.closing).toBeUndefined();
      await expect(document.activeElement).toBe(trigger);
    });
  },
};

/** size="lg" (CHIP · Dashboard Flow 12, a session's run and the terminal): 640 from a 768 window, the
 * full width on a phone. A body that scrolls is a named region: Tab reaches it, it shows BELLA's ring
 * (4 wide, drawn inside so the panel never clips it) and the arrow keys scroll it. */
export const Large: Story = {
  render: () => <Harness size="lg" withFooter tall />,
  play: async ({ canvas, step }) => {
    const dialog = () => document.querySelector('dialog[data-bella-component="drawer"]') as HTMLDialogElement;
    await userEvent.click(canvas.getByRole('button', { name: 'Open menu' }));
    await waitFor(() => expect(dialog().open).toBe(true));
    await step('640 from a 768 window, else the full width', async () => {
      const w = dialog().getBoundingClientRect().width;
      const vw = document.documentElement.clientWidth;
      await expect(Math.round(w)).toBe(window.innerWidth >= 768 ? Math.min(640, vw) : Math.round(window.innerWidth));
    });
    await step('the scrolling body is a named region with BELLA\'s ring', async () => {
      const body = within(dialog()).getByRole('region', { name: 'Navigation: content' });
      await expect(body.scrollHeight).toBeGreaterThan(body.clientHeight);
      body.focus();
      const cs = getComputedStyle(body);
      await expect(parseFloat(cs.outlineWidth)).toBe(4);
      await expect(parseFloat(cs.outlineOffset)).toBe(-8);
    });
    await step('Tab reaches the scrolling body, so the keyboard can scroll it', async () => {
      const body = within(dialog()).getByRole('region', { name: 'Navigation: content' });
      within(dialog()).getByRole('button', { name: 'Close' }).focus();
      for (let i = 0; i < 12 && document.activeElement !== body; i++) await userEvent.tab();
      await expect(document.activeElement).toBe(body);
    });
  },
};

/** A long title (CHIP's fix drawer): Close lines up with the title's first line, and the first group
 * starts 24 under the title block (rule 10), as between groups. */
export const LongTitle: Story = {
  tags: ['!dev'],
  render: () => (
    <Drawer open onClose={() => {}} side="right" label="Give agents BELLA's component list (llms.txt)" status="Needs you · opened 2 min ago">
      <NavList label="Sections" groups={GROUPS} onToggle={() => {}} />
    </Drawer>
  ),
  play: async ({ step }) => {
    const dialog = document.querySelector('dialog[open]') as HTMLElement;
    const title = dialog.querySelector('h2') as HTMLElement;
    const close = within(dialog).getByRole('button', { name: 'Close' });
    await step('Close is centred on the title\'s first line', async () => {
      const t = title.getBoundingClientRect();
      const lineH = parseFloat(getComputedStyle(title).lineHeight);
      const c = close.getBoundingClientRect();
      await expect(Math.abs(c.top + c.height / 2 - (t.top + lineH / 2))).toBeLessThan(2);
    });
    await step('24 from the title block to the first group', async () => {
      const block = title.parentElement!.getBoundingClientRect();
      const body = within(dialog).getByRole('region', { name: /content/ });
      const first = body.firstElementChild!.getBoundingClientRect();
      await expect(Math.round(first.top - block.bottom)).toBe(24);
    });
  },
};

function HeadHarness() {
  const [open, setOpen] = useState(true);
  const [log, setLog] = useState('none');
  return (
    <div>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Open chat
      </Button>
      <span data-testid="log">{log}</span>
      <Drawer
        open={open}
        onClose={() => setOpen(false)}
        label="Ask BELLA"
        side="right"
        size="lg"
        subtitle="About Button"
        status="3 messages"
        onBack={() => setLog('back')}
        backLabel="Back to chats"
        action={
          <Button variant="tertiary" onClick={() => setLog('new')}>
            New chat
          </Button>
        }
      >
        <p>The thread goes here.</p>
      </Drawer>
    </div>
  );
}

/** The full head (Figma Drawer Head 172:528): Back at the start, the title with its subtitle and status,
 * the Action ("New chat") before Close, 12 apart. Back, Action and Close together need size="lg": at sm
 * (320) they leave the title about 32 wide. */
export const FullHead: Story = {
  tags: ['!dev'],
  render: () => <HeadHarness />,
  play: async ({ canvasElement, step }) => {
    const dialog = await waitFor(() => within(document.body).getByRole('dialog', { name: 'Ask BELLA' }));
    const d = within(dialog);
    const back = d.getByRole('button', { name: 'Back to chats' });
    const action = d.getByRole('button', { name: 'New chat' });
    const close = d.getByRole('button', { name: 'Close' });
    const title = d.getByRole('heading', { name: 'Ask BELLA' });
    const x = (el: HTMLElement) => el.getBoundingClientRect().left;
    await step('Back, title, Action, Close in that order', async () => {
      await expect(x(back)).toBeLessThan(x(title));
      await expect(x(title)).toBeLessThan(x(action));
      await expect(x(action)).toBeLessThan(x(close));
    });
    await step('the title has its own room: on one line, clear of the action', async () => {
      await expect(title.getBoundingClientRect().right).toBeLessThanOrEqual(x(action));
      await expect(title.getBoundingClientRect().height).toBeLessThan(parseFloat(getComputedStyle(title).lineHeight) * 1.5);
    });
    await step('subtitle sits above the status', async () => {
      const y = (t: string) => d.getByText(t).getBoundingClientRect().top;
      await expect(y('About Button')).toBeLessThan(y('3 messages'));
    });
    await step('Back and Action do their own thing and keep the drawer open', async () => {
      await userEvent.click(back);
      await expect(within(canvasElement).getByTestId('log')).toHaveTextContent('back');
      await userEvent.click(action);
      await expect(within(canvasElement).getByTestId('log')).toHaveTextContent('new');
      await expect(dialog).toHaveAttribute('open');
    });
  },
};

function PeekHarness() {
  const [open, setOpen] = useState(false);
  const [beside, setBeside] = useState(0);
  return (
    <div style={{ display: 'grid', gap: 'var(--spacing-12)', justifyItems: 'start' }}>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Peek at the card
      </Button>
      <Button variant="secondary" onClick={() => setBeside((n) => n + 1)}>
        {`Pressed ${beside}`}
      </Button>
      <Drawer
        open={open}
        onClose={() => setOpen(false)}
        label="Fill a11y: ClientSwitcher"
        side="right"
        size="md"
        lead={
          <>
            <Button variant="secondary" iconOnly icon="NavArrowUp" ariaLabel="Previous card" />
            <Button variant="secondary" iconOnly icon="NavArrowDown" ariaLabel="Next card" />
          </>
        }
        action={<Button variant="secondary" iconOnly icon="ArrowUpRight" ariaLabel="Open full" />}
        footer={<Button variant="primary">Accept</Button>}
        footerNote="Accept keeps it."
      >
        <NavList label="Sections" groups={GROUPS} />
      </Drawer>
    </div>
  );
}

/** side="right", size md (17 Dec 2026, the approved side peek): 400 wide, no scrim, the page beside it still works, the
 * lead controls on the head's first row and the title under them. */
export const Peek: Story = {
  render: () => <PeekHarness />,
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    const trigger = canvas.getByRole('button', { name: 'Peek at the card' });
    await userEvent.click(trigger);
    const dialog = await waitFor(() => within(document.body).getByRole('dialog', { name: 'Fill a11y: ClientSwitcher' }));
    await step('400 wide and not modal: the page beside it still works', async () => {
      expect(dialog.matches(':modal')).toBe(false);
      await waitFor(() => expect(Math.round(dialog.getBoundingClientRect().width)).toBe(Math.min(400, window.innerWidth)));
      await userEvent.click(canvas.getByRole('button', { name: 'Pressed 0' }));
      await expect(canvas.getByRole('button', { name: 'Pressed 1' })).toBeInTheDocument();
      expect((dialog as HTMLDialogElement).open).toBe(true);
    });
    await step('the title sits under the controls', async () => {
      const up = within(dialog).getByRole('button', { name: 'Previous card' }).getBoundingClientRect();
      const title = within(dialog).getByRole('heading', { name: 'Fill a11y: ClientSwitcher' }).getBoundingClientRect();
      expect(title.top).toBeGreaterThanOrEqual(up.bottom);
      expect(Math.round(title.left)).toBe(Math.round(up.left));
    });
    await step('Esc closes it and focus goes back to what opened it', async () => {
      (dialog as HTMLDialogElement).focus();
      await userEvent.keyboard('{Escape}');
      await waitFor(() => expect((dialog as HTMLDialogElement).open).toBe(false));
    });
    // once it has closed for good (focus back, content gone) it is opened again, so the story's picture shows the panel
    await waitFor(() => expect(trigger).toHaveFocus());
    await waitFor(() => expect(dialog.querySelector('h2')).toBeNull());
    await userEvent.click(trigger);
    await waitFor(() => expect((dialog as HTMLDialogElement).open).toBe(true));
  },
};

/* side="bottom" is the phone sheet: shown at 390, the width Figma draws it */
const PHONE = { viewport: { value: 'mobile', isRotated: false } };

/* the published sheet's content (Figma Drawer side=bottom): the NavList without its toggle or footer */
function SheetHarness({ startOpen = false, size, withFooter = false }: { startOpen?: boolean; size?: 'sm' | 'md' | 'lg'; withFooter?: boolean }) {
  const [open, setOpen] = useState(startOpen);
  const [closes, setCloses] = useState(0);
  return (
    <div style={{ display: 'grid', gap: 'var(--spacing-12)', justifyItems: 'start' }}>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Open projects
      </Button>
      <span data-testid="closes">{closes}</span>
      <Drawer
        open={open}
        onClose={() => {
          setOpen(false);
          setCloses((n) => n + 1);
        }}
        label="Projects"
        side="bottom"
        size={size}
        footer={
          withFooter ? (
            <>
              <Button variant="secondary" onClick={() => setOpen(false)}>
                Reset
              </Button>
              <Button variant="primary" onClick={() => setOpen(false)}>
                Apply
              </Button>
            </>
          ) : undefined
        }
      >
        <NavList label="Sections" groups={GROUPS} />
      </Drawer>
    </div>
  );
}

/** side="bottom", size sm (Figma, 22 Nov 2026): the phone sheet hugs its content and rises from the
 * bottom edge, 24 corners on top, the bottom square, a 36 x 4 grab handle, in the toolbar theme. */
export const Bottom: Story = {
  globals: PHONE,
  render: () => (
    <SheetHarness startOpen />
  ),
};

/** side="bottom", size lg: 720 tall (or the window less 48), with a footer and no divider above it. */
export const BottomLarge: Story = {
  tags: ['!dev'],
  globals: PHONE,
  render: () => (
    <SheetHarness startOpen size="lg" withFooter />
  ),
  play: async ({ step }) => {
    const dialog = await waitFor(() => document.querySelector('dialog[open]') as HTMLDialogElement);
    await step('720 tall, or the window less 48', async () => {
      await waitFor(() => expect(Math.round(dialog.getBoundingClientRect().height)).toBe(Math.min(720, window.innerHeight - 48)));
    });
    await step('no divider above the footer', async () => {
      const footer = within(dialog).getByRole('button', { name: 'Apply' }).parentElement as HTMLElement;
      await expect(parseFloat(getComputedStyle(footer).borderTopWidth)).toBe(0);
    });
  },
};

/** Behavior of the sheet: the full width at the bottom edge, top corners 24 and bottom square, the handle
 * 36 x 4 and hidden from screen readers; the same modal dialog, focus trap, Esc and Close as the side drawer. */
export const BottomBehavior: Story = {
  tags: ['!dev'],
  globals: PHONE,
  render: () => (
    <SheetHarness />
  ),
  play: async ({ canvas, step }) => {
    const trigger = canvas.getByRole('button', { name: 'Open projects' });
    const dialog = () => document.querySelector('dialog[data-bella-component="drawer"]') as HTMLDialogElement;

    await step('opens as a modal dialog at the bottom edge, the full width', async () => {
      await userEvent.click(trigger);
      await waitFor(() => expect(dialog().open).toBe(true));
      await expect(dialog().matches(':modal')).toBe(true);
      await expect(dialog()).toHaveAccessibleName('Projects');
      await waitFor(() => expect(Math.round(dialog().getBoundingClientRect().bottom)).toBe(window.innerHeight));
      await expect(Math.round(dialog().getBoundingClientRect().width)).toBe(document.documentElement.clientWidth);
    });

    await step('24 corners on top, the bottom square', async () => {
      const cs = getComputedStyle(dialog());
      await expect(cs.borderTopLeftRadius).toBe('24px');
      await expect(cs.borderTopRightRadius).toBe('24px');
      await expect(cs.borderBottomLeftRadius).toBe('0px');
      await expect(cs.borderBottomRightRadius).toBe('0px');
    });

    await step('the grab handle: 36 x 4, decorative', async () => {
      const handle = dialog().firstElementChild as HTMLElement;
      await expect(handle).toHaveAttribute('aria-hidden', 'true');
      const r = handle.getBoundingClientRect();
      await expect(Math.round(r.width)).toBe(36);
      await expect(Math.round(r.height)).toBe(4);
    });

    await step('Tab stays inside; Close is a 44 target', async () => {
      const close = within(dialog()).getByRole('button', { name: 'Close' });
      await expect(close.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
      for (let i = 0; i < 8; i++) {
        await userEvent.tab();
        await expect(dialog().contains(document.activeElement) || document.activeElement === document.body).toBe(true);
      }
    });

    await step('Esc closes it and focus returns to the trigger', async () => {
      await userEvent.keyboard('{Escape}');
      await waitFor(() => expect(dialog().open).toBe(false));
      await waitFor(() => expect(canvas.getByTestId('closes').textContent).toBe('1'));
      await expect(document.activeElement).toBe(trigger);
    });

    await step('the Close button closes it', async () => {
      await userEvent.click(trigger);
      await waitFor(() => expect(dialog().open).toBe(true));
      await userEvent.click(within(dialog()).getByRole('button', { name: 'Close' }));
      await waitFor(() => expect(dialog().open).toBe(false));
      await expect(document.activeElement).toBe(trigger);
    });
  },
};

/** side="bottom", size md (25 Nov 2026, the approved amendment): the half sheet. Half the window, not modal (no
 * scrim, the page above stays usable), the grab handle, and its foot clear of the home indicator. */
export const BottomHalf: Story = {
  tags: ['!dev'],
  globals: PHONE,
  render: () => <SheetHarness startOpen size="md" withFooter />,
  play: async ({ canvas, step }) => {
    const dialog = await waitFor(() => document.querySelector('dialog[open]') as HTMLDialogElement);
    await step('half the window, at the bottom edge, not modal', async () => {
      await expect(dialog.matches(':modal')).toBe(false);
      await waitFor(() => expect(Math.round(dialog.getBoundingClientRect().height)).toBe(Math.round(Math.min(window.innerHeight / 2, window.innerHeight - 48))));
      await waitFor(() => expect(Math.round(dialog.getBoundingClientRect().bottom)).toBe(window.innerHeight));
    });
    await step('open at load, it leaves focus on the page', async () => {
      await expect(dialog.contains(document.activeElement)).toBe(false);
    });
    await step('the page above stays usable: its button is not inert', async () => {
      const trigger = canvas.getByRole('button', { name: 'Open projects' });
      await expect(trigger.closest('[inert]')).toBe(null);
      trigger.focus();
      await expect(document.activeElement).toBe(trigger);
    });
    await step('Esc still closes it', async () => {
      dialog.focus();
      await userEvent.keyboard('{Escape}');
      await waitFor(() => expect(dialog.open).toBe(false));
      await waitFor(() => expect(canvas.getByTestId('closes').textContent).toBe('1'));
    });
  },
};

function SizeSwitch() {
  const [size, setSize] = useState<'md' | 'lg'>('md');
  const [closes, setCloses] = useState(0);
  return (
    <div>
      <span data-testid="closes">{closes}</span>
      <Drawer open onClose={() => setCloses((n) => n + 1)} label="Button" side="bottom" size={size} action={<Button variant="tertiary" size="md" onClick={() => setSize(size === 'md' ? 'lg' : 'md')}>{size === 'md' ? 'Full' : 'Half'}</Button>}>
        <NavList label="Sections" groups={GROUPS} />
      </Drawer>
    </div>
  );
}

/** A half sheet can grow to lg and back while open: it reopens as modal, then not, and no close is reported. */
export const BottomHalfToFull: Story = {
  tags: ['!dev'],
  globals: PHONE,
  render: () => <SizeSwitch />,
  play: async ({ canvas, step }) => {
    const dialog = await waitFor(() => document.querySelector('dialog[open]') as HTMLDialogElement);
    await step('half: not modal', async () => {
      await expect(dialog.matches(':modal')).toBe(false);
    });
    await step('full: modal, still open, no close reported', async () => {
      await userEvent.click(within(dialog).getByRole('button', { name: 'Full' }));
      await waitFor(() => expect(dialog.matches(':modal')).toBe(true));
      await expect(dialog.open).toBe(true);
      await new Promise((r) => setTimeout(r, 50));
      await expect(canvas.getByTestId('closes').textContent).toBe('0');
    });
    await step('back to half', async () => {
      await userEvent.click(within(dialog).getByRole('button', { name: 'Half' }));
      await waitFor(() => expect(dialog.matches(':modal')).toBe(false));
      await new Promise((r) => setTimeout(r, 50));
      await expect(dialog.open).toBe(true);
      await expect(canvas.getByTestId('closes').textContent).toBe('0');
    });
  },
};

function LongSheet() {
  return (
    <Drawer open onClose={() => {}} label="CHIP coordinator: where we are and what is next" status="Ready for your review" side="bottom" size="lg" onBack={() => {}} backLabel="All sessions">
      <div style={{ display: 'grid', gap: 'var(--spacing-16)', padding: '0 var(--spacing-16)' }}>
        {Array.from({ length: 24 }, (_, i) => (
          <p key={i} style={{ margin: 0 }}>{`Line ${i + 1} of the session's report, long enough to scroll the sheet's body.`}</p>
        ))}
      </div>
    </Drawer>
  );
}

/** The phone sheet scrolled (26 Nov 2026): the head with its grabber, Back, a three-line title and Close stays put and
 * whole while only the body scrolls under it; its shadow shows only while content is under it. */
export const BottomScrolledHead: Story = {
  tags: ['!dev'],
  globals: PHONE,
  render: () => <LongSheet />,
  play: async ({ step }) => {
    const dialog = await waitFor(() => document.querySelector('dialog[open]') as HTMLDialogElement);
    const body = dialog.querySelector('[role="region"]') as HTMLElement;
    const close = within(dialog).getByRole('button', { name: 'Close' });
    const back = within(dialog).getByRole('button', { name: 'All sessions' });
    const whole = (b: HTMLElement) => {
      const r = b.getBoundingClientRect();
      const cx = (r.left + r.right) / 2;
      const cy = (r.top + r.bottom) / 2;
      return [[cx, r.top + 2], [cx, r.bottom - 2], [r.left + 2, cy], [r.right - 2, cy]].every(([x, y]) => b.contains(document.elementFromPoint(x, y)));
    };
    // the sheet rises over 450ms: measure once it has landed
    await new Promise((r) => setTimeout(r, 700));
    const titleTop = (dialog.querySelector('h2') as HTMLElement).getBoundingClientRect().top;
    await step('only the body scrolls', async () => {
      body.scrollTop = body.scrollHeight;
      await waitFor(() => expect(dialog.dataset.underHead).toBe('true'));
      await expect(body.scrollTop).toBeGreaterThan(0);
      await expect(dialog.scrollTop).toBe(0);
      await expect((dialog.querySelector('h2') as HTMLElement).getBoundingClientRect().top).toBe(titleTop);
    });
    await step('Close and Back stay whole, never cut by the head shadow', async () => {
      await waitFor(() => expect(whole(close)).toBe(true));
      await waitFor(() => expect(whole(back)).toBe(true));
    });
  },
};

/* the phone menu sheet with the client switcher in `top`; made-up second client */
function SwitcherSheet({ tall = false }: { tall?: boolean }) {
  const [open, setOpen] = useState(true);
  const [list, setList] = useState(false);
  return (
    <div style={{ display: 'grid', gap: 'var(--spacing-12)', justifyItems: 'start' }}>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Open menu
      </Button>
      <Drawer
        open={open}
        onClose={() => {
          setOpen(false);
          setList(false);
        }}
        label="Menu"
        side="bottom"
        size={tall ? 'lg' : 'sm'}
        top={
          <ClientSwitcher
            variant="plain"
            name="BELLA"
            expanded={list}
            onClick={() => setList((o) => !o)}
            list={
              list ? (
                <Menu
                  label="Clients"
                  onClose={() => {
                    setList(false);
                    document.querySelector<HTMLElement>('dialog[open] [data-bella-component="client-switcher"]')?.focus();
                  }}
                >
                  <MenuItem label="BELLA" current />
                  <MenuItem label="Sample client" current={false} note="Private" noteIcon="Lock" />
                  <MenuDivider />
                  <MenuItem label="Add a client" icon="Plus" />
                </Menu>
              ) : null
            }
          />
        }
      >
        <NavList label="Sections" groups={tall ? [...GROUPS, ...GROUPS.map((g) => ({ ...g, label: `${g.label} 2` })), ...GROUPS.map((g) => ({ ...g, label: `${g.label} 3` }))] : GROUPS} />
      </Drawer>
    </div>
  );
}

/** `top` (CHIP, 30 Nov 2026): one part pinned under the head, here the client switcher on the phone menu sheet. Its
 * list lies over the body, and Esc closes the list first, then the sheet. */
export const SheetWithSwitcher: Story = {
  globals: PHONE,
  render: () => <SwitcherSheet />,
  play: async ({ step }) => {
    const dialog = await waitFor(() => document.querySelector('dialog[open]') as HTMLDialogElement);
    const d = within(dialog);
    const b = await waitFor(() => d.getByRole('button', { name: /^Switch client: BELLA$/ }));
    const body = d.getByRole('region', { name: 'Menu: content' });
    await step('the switcher sits above the body, 16 over its first row', async () => {
      await waitFor(() => expect(Math.round(dialog.getBoundingClientRect().bottom)).toBe(window.innerHeight));
      await expect(body.contains(b)).toBe(false);
      await expect(Math.round(body.getBoundingClientRect().top - b.getBoundingClientRect().bottom)).toBe(8);
      await expect(getComputedStyle(body).paddingTop).toBe('8px');
    });
    await step('its list opens under it, over the body', async () => {
      await userEvent.click(b);
      const menu = d.getByRole('menu', { name: 'Clients' });
      await expect(Math.round(menu.getBoundingClientRect().top - b.getBoundingClientRect().bottom)).toBe(4);
      const item = d.getByRole('menuitem', { name: 'Add a client' });
      const r = item.getBoundingClientRect();
      await expect(item.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2))).toBe(true);
    });
    await step('Esc closes the list and keeps the sheet', async () => {
      await userEvent.keyboard('{Escape}');
      await waitFor(() => expect(d.queryByRole('menu')).toBeNull());
      await expect(dialog.open).toBe(true);
      await expect(dialog.dataset.closing).toBeUndefined();
      await expect(b).toHaveFocus();
    });
    await step('Esc again closes the sheet', async () => {
      await userEvent.keyboard('{Escape}');
      await waitFor(() => expect(dialog.open).toBe(false));
      // the close event has run once the closed drawer holds nothing; only then reopen
      await waitFor(() => expect(dialog.childElementCount).toBe(0));
      // the snapshot shows the sheet open, the list closed, nothing focused
      await userEvent.click(within(document.body).getByRole('button', { name: 'Open menu' }));
      await waitFor(() => expect(dialog.open).toBe(true));
      (document.activeElement as HTMLElement | null)?.blur();
    });
  },
};

/** `top` with a long body: the switcher stays put while the rows scroll under it, and the shadow is under the switcher,
 * not under the title. */
export const SheetSwitcherScrolled: Story = {
  tags: ['!dev'],
  globals: PHONE,
  render: () => <SwitcherSheet tall />,
  play: async ({ step }) => {
    const dialog = await waitFor(() => document.querySelector('dialog[open]') as HTMLDialogElement);
    const d = within(dialog);
    const b = await waitFor(() => d.getByRole('button', { name: /^Switch client: BELLA$/ }));
    const body = d.getByRole('region', { name: 'Menu: content' });
    await step('scrolling the body leaves the switcher where it is', async () => {
      await waitFor(() => expect(Math.round(dialog.getBoundingClientRect().bottom)).toBe(window.innerHeight));
      const was = Math.round(b.getBoundingClientRect().top);
      body.scrollTop = 120;
      await waitFor(() => expect(dialog).toHaveAttribute('data-under-head', 'true'));
      await expect(Math.round(b.getBoundingClientRect().top)).toBe(was);
    });
    await step('one shadow, under the switcher', async () => {
      await expect(getComputedStyle(body.previousElementSibling!).boxShadow).not.toBe('none');
      await expect(getComputedStyle(dialog.querySelector('h2')!.parentElement!.parentElement!).boxShadow).toBe('none');
    });
  },
};

/* the half sheet with a drawer opened over it (CHIP Components on a phone: Pop out over the panel sheet) */
function SheetAndOver() {
  const [over, setOver] = useState(false);
  return (
    <>
      <Drawer open onClose={() => {}} label="Button" side="bottom" size="md">
        <Button variant="secondary" onClick={() => setOver(true)}>Pop out</Button>
      </Drawer>
      <Drawer open={over} onClose={() => setOver(false)} label="Accessibility" side="right" size="lg">
        <p style={{ margin: 0 }}>The section, over the sheet.</p>
      </Drawer>
    </>
  );
}

/** Esc closes the drawer opened last (1 Dec 2026): with a drawer over the half sheet, Esc closes that drawer and the sheet
 *  stays; the next Esc closes the sheet. */
export const EscClosesTheTopDrawer: Story = {
  tags: ['!dev'],
  globals: PHONE,
  render: () => <SheetAndOver />,
  play: async ({ step }) => {
    const open = () => [...document.querySelectorAll('dialog[open]')].map((d) => d.querySelector('h2')?.textContent);
    await waitFor(() => expect(open()).toEqual(['Button']));
    await step('Esc with a drawer over the sheet closes that drawer only', async () => {
      await userEvent.click(within(document.body).getByRole('button', { name: 'Pop out' }));
      await waitFor(() => expect(open()).toEqual(['Button', 'Accessibility']));
      await userEvent.keyboard('{Escape}');
      await waitFor(() => expect(open()).toEqual(['Button']));
    });
  },
};

/* the compact sheet: the part above it, the sheet's top under it, the part's row to open it again (CHIP Components) */
function CompactSheet() {
  const [open, setOpen] = useState(true);
  return (
    <div style={{ display: 'grid', gap: 'var(--spacing-12)', justifyItems: 'start' }}>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Show Button
      </Button>
      <Drawer open={open} onClose={() => setOpen(false)} label="Button" side="bottom" size="md" sheetTop={320} compactHead status="Needs work · 3 to fix">
        <NavList label="Sections" groups={GROUPS} />
      </Drawer>
    </div>
  );
}

/** compactHead and sheetTop (CHIP Components on a phone, her pick A, 25 Nov 2026): the sheet's top where the page asks,
 *  the head the state line alone, the title read but not shown, and the grabber the button that closes it. */
export const BottomCompactHead: Story = {
  tags: ['!dev'],
  globals: PHONE,
  render: () => <CompactSheet />,
  play: async ({ canvas, step }) => {
    const dialog = await waitFor(() => document.querySelector('dialog[open]') as HTMLDialogElement);
    await step('its top stands where the page asked', async () => {
      const h = window.innerHeight;
      const tall = Math.min(Math.max(h * 0.25, h - 320), h - 48);
      await waitFor(() => expect(Math.abs(dialog.getBoundingClientRect().top - (h - tall))).toBeLessThanOrEqual(1));
    });
    await step('the state line shows, the title is read only, no Close', async () => {
      await expect(dialog.textContent).toContain('Needs work · 3 to fix');
      await expect(dialog.getAttribute('aria-labelledby')).not.toBeNull();
      await expect(within(dialog).queryByRole('button', { name: 'Close' })).toBe(null);
    });
    await step('the grabber is a 44 tall button that closes the sheet', async () => {
      const grab = within(dialog).getByRole('button', { name: 'Close Button' });
      await expect(Math.round(grab.getBoundingClientRect().height)).toBe(44);
      await userEvent.click(grab);
      await waitFor(() => expect(dialog.open).toBe(false));
      await expect(canvas.getByRole('button', { name: 'Show Button' })).not.toBeNull();
    });
  },
};
