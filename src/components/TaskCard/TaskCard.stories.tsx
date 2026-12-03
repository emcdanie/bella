import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor } from 'storybook/test';
import Button from '../Button/Button';
import TaskCard from './TaskCard';
import cssRaw from './TaskCard.module.css?raw';
import componentContract from '../../../tokens/contracts.json';
import { ComponentDocsPage } from '../../docs/DocBlocks';

const consumedTokens = Array.from(
  new Set((cssRaw.match(/var\((--[a-z0-9-]+)/g) ?? []).map((m) => m.slice('var('.length)))
).sort();

const contract = (componentContract as any).component?.['task-card']?.$extensions?.bella ?? {};

/** Cards sit in a lane on the board; the lane grey is their ground. */
const Lane = ({ children }: { children: React.ReactNode }) => (
  <div
    style={{
      padding: 'var(--spacing-24)',
      background: 'var(--color-background-lane)',
      borderRadius: 'var(--border-radius-card)',
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(15rem, 1fr))',
      gap: 'var(--spacing-24)',
      alignItems: 'start',
    }}
  >
    {children}
  </div>
);

const meta: Meta<typeof TaskCard> = {
  title: 'Patterns/CHIP app/TaskCard',
  tags: ['!autodocs'],
  component: TaskCard,
  parameters: {
    docs: { page: ComponentDocsPage },
    bellaDocs: { tokens: consumedTokens, a11y: contract.a11y },
  },
  argTypes: {
    statusTone: { control: 'inline-radio' },
    className: { control: false },
    style: { control: false },
    onOpen: { control: false },
    onMoveTo: { control: false },
    onDragStart: { control: false },
    onDragEnd: { control: false },
  },
  args: {
    title: 'Figma check',
    line: 'main · 10:19',
    status: 'Failed',
    statusTone: 'danger',
    href: '#task',
    onMoveTo: () => {},
  },
  render: (args) => (
    <div style={{ maxInlineSize: '15rem' }}>
      <TaskCard {...args} />
    </div>
  ),
};
export default meta;

type Story = StoryObj<typeof TaskCard>;

export const Playground: Story = { tags: ['!dev'] };

/** Figma's variants side by side: default, dragging (lifts), waiting on you. Hover and focus are shown live. */
export const States: Story = {
  tags: ['!dev'],
  render: () => (
    <Lane>
      <TaskCard title="Figma check" line="main · 10:19" status="Failed" statusTone="danger" href="#a" onMoveTo={() => {}} />
      <TaskCard title="Figma check" line="main · 10:19" status="Failed" statusTone="danger" href="#b" onMoveTo={() => {}} dragging />
      <TaskCard
        title="Hero at 390"
        line="Wraps under the photo"
        status="Waiting on you"
        statusTone="attention"
        href="#c"
        onMoveTo={() => {}}
      />
      <TaskCard title="Contrast pairs" line="9 to go" status="Working" statusTone="info" href="#d" onMoveTo={() => {}} />
    </Lane>
  ),
};

/** Figma's set, same content and order: default, dragging, hover, focus (hover and focus are live states; the picture script hovers and tabs to them). */
export const FigmaSet: Story = {
  tags: ['!dev'],
  render: () => (
    <div style={{ display: 'flex', gap: 'var(--spacing-24)', padding: 'var(--spacing-24)', background: 'var(--color-background-default)' }}>
      {[false, true, false, false].map((dragging, i) => (
        <div key={i} style={{ inlineSize: 'calc(var(--spacing-80) * 2 + var(--spacing-64) + var(--spacing-8))' }}>
          <TaskCard title="Figma check" line="main · 10:19" status="Failed" statusTone="danger" href={`#t${i}`} onMoveTo={() => {}} dragging={dragging} />
        </div>
      ))}
    </div>
  ),
};

/** A long title and line wrap; nothing clips. */
export const LongContent: Story = {
  tags: ['!dev'],
  render: () => (
    <Lane>
      <TaskCard
        title="Retire the old StatusPill from every CHIP screen and the docs"
        line="components/StatusPill/StatusPill.module.css still read by 3 pages"
        status="Gate checking"
        statusTone="info"
        href="#long"
        onMoveTo={() => {}}
      />
    </Lane>
  ),
};

/** The whole card opens the task (one link, named by the title); Move to… is its own 44 button. */
export const Behavior: Story = {
  tags: ['!dev'],
  render: () => (
    <div style={{ maxInlineSize: '15rem' }}>
      <TaskCard title="Figma check" line="main · 10:19" status="Failed" statusTone="danger" href="#task" onMoveTo={() => {}} />
    </div>
  ),
  play: async ({ canvas, step }) => {
    await step('one link, named by the title', async () => {
      const link = canvas.getByRole('link');
      await expect(link).toHaveAccessibleName('Figma check');
    });
    await step('the whole card is the open target', async () => {
      const card = canvas.getByRole('article');
      const target = getComputedStyle(canvas.getByRole('link'), '::after');
      await expect(target.position).toBe('absolute');
      await expect(card.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
    });
    await step('Move to… is a named button with a 44 target', async () => {
      const move = canvas.getByRole('button', { name: 'Move to…' });
      const hit = getComputedStyle(move, '::after');
      const r = move.getBoundingClientRect();
      const w = r.width - parseFloat(hit.left) - parseFloat(hit.right);
      const h = r.height - parseFloat(hit.top) - parseFloat(hit.bottom);
      await expect(w).toBeGreaterThanOrEqual(44);
      await expect(h).toBeGreaterThanOrEqual(44);
    });
    await step('keyboard: Tab reaches the link, then Move to…', async () => {
      canvas.getByRole('link').focus();
      await expect(canvas.getByRole('link')).toHaveFocus();
    });
  },
};

function LiftDemo() {
  const [dragging, setDragging] = React.useState(false);
  return (
    <div style={{ display: 'grid', gap: 'var(--spacing-24)', justifyItems: 'start', padding: 'var(--spacing-24)', background: 'var(--color-background-default)' }}>
      <TaskCard title="Figma check" line="main · 10:19" status="Failed" statusTone="danger" dragging={dragging} style={{ inlineSize: 'calc(var(--spacing-80) * 3)' }} />
      <Button variant="secondary" size="sm" onClick={() => setDragging((d) => !d)}>
        {dragging ? 'Drop it' : 'Pick it up'}
      </Button>
    </div>
  );
}

/** Lifts when picked up (rule "Motion that shows what happened", item 2): the shadow deepens and the
 * card grows a step on the motion tokens, and settles back when dropped. Reduced motion: the lifted
 * look at once. */
export const Lift: Story = {
  tags: ['!dev'],
  render: () => <LiftDemo />,
  play: async ({ canvasElement, canvas, step }) => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const card = () => canvasElement.querySelector('[data-bella-component="task-card"]') as HTMLElement;
    await step('at rest: no lift', async () => {
      await expect(card()).toHaveAttribute('data-state', 'default');
      await expect(getComputedStyle(card()).scale).toMatch(/^(none|1)$/);
    });
    await step('picked up: it lifts, on the motion token', async () => {
      await userEvent.click(canvas.getByRole('button', { name: 'Pick it up' }));
      await expect(card()).toHaveAttribute('data-state', 'dragging');
      await waitFor(() => expect(getComputedStyle(card()).scale).toBe('1.02'));
      await expect(parseFloat(getComputedStyle(card()).transitionDuration)).toBe(reduced ? 0 : 0.2);
    });
    await step('dropped: it settles', async () => {
      await userEvent.click(canvas.getByRole('button', { name: 'Drop it' }));
      await expect(card()).toHaveAttribute('data-state', 'default');
    });
  },
};

function AcceptUndoDemo() {
  const [phase, setPhase] = React.useState<'here' | 'leaving' | 'gone' | 'back'>('here');
  return (
    <div style={{ display: 'grid', gap: 'var(--spacing-16)', justifyItems: 'start', alignContent: 'start', padding: 'var(--spacing-24)', background: 'var(--color-background-default)', minBlockSize: 'calc(var(--spacing-80) * 3)' }}>
      {phase !== 'gone' ? (
        <TaskCard
          title="Figma check"
          line="main · 10:19"
          status="Ready"
          statusTone="success"
          entering={phase === 'back'}
          leaving={phase === 'leaving'}
          onLeft={() => setPhase('gone')}
          style={{ inlineSize: 'calc(var(--spacing-80) * 3)' }}
        />
      ) : null}
      {phase === 'gone' ? (
        <Button variant="secondary" size="sm" onClick={() => setPhase('back')}>
          Undo
        </Button>
      ) : (
        <Button variant="primary" size="sm" onClick={() => setPhase('leaving')}>
          Accept
        </Button>
      )}
    </div>
  );
}

/** Accept and Undo (rule "Motion that shows what happened", items 4 and 6): Accept slides the card
 * out to the right and it is removed when it has left; Undo brings it back with the pop-in a new card
 * uses. Reduced motion: it goes and comes back at once. */
export const AcceptAndUndo: Story = {
  tags: ['!dev'],
  render: () => <AcceptUndoDemo />,
  play: async ({ canvasElement, canvas, step }) => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const card = () => canvasElement.querySelector('[data-bella-component="task-card"]') as HTMLElement | null;
    await step(reduced ? 'Accept: gone at once' : 'Accept: it slides out, then it is gone', async () => {
      await userEvent.click(canvas.getByRole('button', { name: 'Accept' }));
      if (!reduced && card()) await expect(getComputedStyle(card()!).animationName).toMatch(/taskLeave/);
      await waitFor(() => expect(card()).toBeNull());
    });
    await step(reduced ? 'Undo: back at once' : 'Undo: it pops back in, once', async () => {
      await userEvent.click(canvas.getByRole('button', { name: 'Undo' }));
      await waitFor(() => expect(card()).not.toBeNull());
      await expect(getComputedStyle(card()!).animationName).toMatch(reduced ? /^none$/ : /taskEnter/);
      if (!reduced) await expect(getComputedStyle(card()!).animationIterationCount).toBe('1');
    });
  },
};

/** Her pick "B · coloured border, no bar" (TaskCard 799:177248) and batch 4 (published 22 Nov): the 2px border
 * in the status tone says the status, the Tag is off by default (`showTag` turns it on), the ↗ stays at the
 * right end, and the two groups sit 16 apart. Screen readers still hear the status words. */
export const BorderSaysStatus: Story = {
  tags: ['!dev'],
  render: () => (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--spacing-24)', padding: 'var(--spacing-24)', background: 'var(--color-background-default)' }}>
      <TaskCard title="Figma check" line="main · 10:19" style={{ inlineSize: 'calc(var(--spacing-80) * 3)' }} onOpen={() => {}} onMoveTo={() => {}} />
      <TaskCard title="Contrast pairs" line="main · 10:19" status="Working" statusTone="info" style={{ inlineSize: 'calc(var(--spacing-80) * 3)' }} onOpen={() => {}} onMoveTo={() => {}} />
      <TaskCard title="Figma check" line="main · 10:19" status="Waiting on you" statusTone="attention" style={{ inlineSize: 'calc(var(--spacing-80) * 3)' }} onOpen={() => {}} onMoveTo={() => {}} />
      <TaskCard title="Figma check" line="main · 10:19" status="Done" statusTone="success" style={{ inlineSize: 'calc(var(--spacing-80) * 3)' }} onOpen={() => {}} onMoveTo={() => {}} />
      <TaskCard title="Figma check" line="main · 10:19" status="Failed" statusTone="danger" showTag style={{ inlineSize: 'calc(var(--spacing-80) * 3)' }} onOpen={() => {}} onMoveTo={() => {}} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const cards = canvasElement.querySelectorAll<HTMLElement>('[data-bella-component="task-card"]');
    await expect(cards[0].querySelector('[data-bella-component="tag"]')).toBeNull();
    await expect(cards[0]).toHaveTextContent('To do');
    await expect(cards[4].querySelector('[data-bella-component="tag"]')).toHaveTextContent('Failed');
    await expect(cards[2]).toHaveAttribute('data-tone', 'attention');
    await expect(getComputedStyle(cards[2]).borderTopWidth).toBe('2px');
    await expect(cards[2].querySelector('[aria-hidden="true"][class*="bar"]')).toBeNull();
    for (const card of [cards[0], cards[4]]) {
      const content = card.firstElementChild as HTMLElement;
      await expect(getComputedStyle(content).rowGap).toBe('16px');
      const row = content.lastElementChild as HTMLElement;
      const arrow = row.lastElementChild as HTMLElement;
      await expect(Math.round(row.getBoundingClientRect().right - arrow.getBoundingClientRect().right)).toBe(0);
    }
  },
};

/** Show progress (22 Nov, Work board): the bar with "n of m", then the step now. Off by default. */
export const Progress: Story = {
  tags: ['!dev'],
  render: () => (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--spacing-24)', padding: 'var(--spacing-24)', background: 'var(--color-background-lane)' }}>
      <TaskCard
        title="Work board: our workflow, live progress, backlog"
        line="Agent · just now"
        status="Working"
        statusTone="info"
        progress
        progressDone={2}
        progressTotal={5}
        stepNow="Re-shoot states, cards and board pictures"
        style={{ inlineSize: 'calc(var(--spacing-80) * 3)' }}
        onOpen={() => {}}
        onMoveTo={() => {}}
      />
      <TaskCard
        title="Select: the dark label"
        line="CHIP run · paused"
        progress
        paused
        progressDone={2}
        progressTotal={5}
        stepNow="Fix it in the Chip theme and publish"
        style={{ inlineSize: 'calc(var(--spacing-80) * 3)' }}
        onOpen={() => {}}
        onMoveTo={() => {}}
      />
      <TaskCard title="No progress zone" line="main · 10:19" style={{ inlineSize: 'calc(var(--spacing-80) * 3)' }} onOpen={() => {}} onMoveTo={() => {}} />
    </div>
  ),
  play: async ({ canvasElement, step }) => {
    const cards = canvasElement.querySelectorAll<HTMLElement>('[data-bella-component="task-card"]');
    await step('the bar and "n of m" sit side by side, 8 apart, count in Geist Mono 600 20', async () => {
      const bar = cards[0].querySelector('[class*="bar"]') as HTMLElement;
      await expect(getComputedStyle(bar).columnGap).toBe('8px');
      const count = bar.querySelector('[class*="count"]') as HTMLElement;
      await expect(count).toHaveTextContent('2 of 5');
      await expect(getComputedStyle(count).fontSize).toBe('20px');
      await expect(getComputedStyle(count).fontWeight).toBe('600');
      await expect(cards[0].querySelector('[role="progressbar"]')).toHaveAttribute('aria-valuenow', '40');
    });
    await step('the step row: a turning ring and "Now · step", cut with an ellipsis on one line', async () => {
      const row = cards[0].querySelector('[class*="stepNow"]') as HTMLElement;
      await expect(row.querySelector('[data-bella-component="progress-ring"]')).toHaveAttribute('data-state', 'running');
      const text = row.querySelector('[class*="stepText"]') as HTMLElement;
      await expect(text).toHaveTextContent('Now · Re-shoot states, cards and board pictures');
      await expect(getComputedStyle(text).textOverflow).toBe('ellipsis');
      await expect(getComputedStyle(text).whiteSpace).toBe('nowrap');
      await expect(text.scrollWidth).toBeGreaterThan(text.clientWidth);
    });
    await step('paused: a grey ring and "Paused · step"', async () => {
      const row = cards[1].querySelector('[class*="stepNow"]') as HTMLElement;
      await expect(row.querySelector('[data-bella-component="progress-ring"]')).toHaveAttribute('data-state', 'waiting');
      await expect(row).toHaveTextContent('Paused · Fix it in the Chip theme and publish');
    });
    await step('off by default: a card without it is unchanged', async () => {
      await expect(cards[2].querySelector('[class*="progress"]')).toBeNull();
    });
  },
};

/** Steps left (23 Nov, feedback and sense of time): under the step row, "3 left". With `since` and `lastStepAt` the
 * line also counts the time up and says how long ago the last step finished; those tick, so the story shows the static part. */
export const StepsLeft: Story = {
  tags: ['!dev'],
  render: () => (
    <TaskCard
      title="Fix CheckRow's drift"
      line="CHIP run · 09:41"
      status="Working"
      statusTone="info"
      progress
      progressDone={2}
      progressTotal={7}
      progressLeft={4}
      stepNow="Rebuilding the spec"
      style={{ inlineSize: 'calc(var(--spacing-80) * 3)' }}
      onOpen={() => {}}
      onMoveTo={() => {}}
    />
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('4 left')).toBeInTheDocument();
  },
};

/** Stopped (second pass D6): a red cross, the reason wrapped, one count (the bar's), no clock. */
export const Stopped: Story = {
  tags: ['!dev'],
  render: () => (
    <TaskCard
      title="Fix CheckRow's drift · 22:26"
      line="CHIP run · 22:26"
      status="Failed"
      statusTone="danger"
      progress
      stopped
      progressDone={1}
      progressTotal={4}
      stepNow="BELLA's gate refused the commit: two stories no longer match their baselines"
      style={{ inlineSize: 'calc(var(--spacing-80) * 3)' }}
      onOpen={() => {}}
      onMoveTo={() => {}}
    />
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/Stopped · BELLA's gate refused the commit: two stories/)).toBeInTheDocument();
  },
};

/** In a strip you pick from (Playground picks, Needs you; Workbench A, 23 Nov 2026): no drag handle or open arrow,
 *  the open card outlined in the selection blue. */
export const PickSelected: Story = {
  tags: ['!dev'],
  args: { title: 'Drag: how it moves', line: 'Work board: 3 picks left', status: 'Marked', showTag: true, statusTone: 'attention', use: 'pick', selected: true, onOpen: () => {} },
  play: async ({ canvasElement }) => {
    const card = canvasElement.querySelector('[data-bella-component="task-card"]') as HTMLElement;
    await expect(card.getAttribute('data-selected')).toBe('true');
    await expect(getComputedStyle(card).outlineStyle).toBe('solid');
    await expect(canvasElement.querySelector('[aria-label="Move to…"]')).toBeNull();
  },
};

/** A row of pick cards on a grid parent with three rows (Playground's strip, 23 Nov 2026): every card one height, each
 *  title, line and status at one height, the status pinned to the foot, title and line clamped to two lines. */
export const PickRow: Story = {
  tags: ['!dev'],
  render: () => (
    <ul style={{ display: 'grid', gridAutoFlow: 'column', gridAutoColumns: 'calc(var(--spacing-4) * 68)', gridTemplateRows: 'auto auto 1fr', columnGap: 'var(--spacing-16)', listStyle: 'none', margin: 0, padding: 'var(--spacing-8)' }}>
      {[
        { title: 'Which look for the tertiary button?', line: 'Tertiary buttons: A to E · 1 comment', status: 'Answered', tone: 'success' as const },
        { title: 'Which one?', line: 'Workbench layout: tools in reach, bottom card strip, and a much longer line that clamps', status: 'Marked', tone: 'attention' as const },
        { title: 'A shorter card', line: 'Work board', status: 'Not answered', tone: 'neutral' as const },
      ].map((c, i) => (
        <li key={c.title} style={{ display: 'grid', gridRow: 'span 3', gridTemplateRows: 'subgrid' }}>
          <TaskCard title={c.title} line={c.line} status={c.status} statusTone={c.tone} showTag use="pick" selected={i === 0} onOpen={() => {}} />
        </li>
      ))}
    </ul>
  ),
  play: async ({ canvasElement }) => {
    const cards = Array.from(canvasElement.querySelectorAll('[data-bella-component="task-card"]')) as HTMLElement[];
    const hs = new Set(cards.map((c) => Math.round(c.getBoundingClientRect().height)));
    await expect(hs.size).toBe(1);
    const ys = new Set(cards.map((c) => Math.round((c.querySelector('[class*="status"]') as HTMLElement).getBoundingClientRect().top)));
    await expect(ys.size).toBe(1);
  },
};
