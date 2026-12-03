import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import AnatomyHighlight, { AnatomyTag } from './AnatomyHighlight';
import Button from '../Button/Button';
import Tag from '../Tag/Tag';
import cssRaw from './AnatomyHighlight.module.css?raw';
import { ComponentDocsPage } from '../../docs/DocBlocks';

const consumedTokens = Array.from(new Set((cssRaw.match(/var\((--[a-z0-9-]+)/g) ?? []).map((m) => m.slice('var('.length)))).sort();

const meta: Meta<typeof AnatomyHighlight> = {
  title: 'Patterns/Annotating a picture/AnatomyHighlight',
  component: AnatomyHighlight,
  parameters: { docs: { page: ComponentDocsPage }, bellaDocs: { tokens: consumedTokens } },
};
export default meta;
type Story = StoryObj<typeof AnatomyHighlight>;

const Spot = ({ children }: { children: React.ReactNode }) => (
  <span style={{ position: 'relative', display: 'inline-flex' }}>{children}</span>
);

/** Her doc-page anatomy: an outline round the piece and its name on the edge. Square for a box, round for a pill; the tag moves under when something above would cover it. */
export const Shapes: Story = {
  render: () => (
    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 'var(--spacing-80)', padding: 'var(--spacing-64) var(--spacing-48)', background: 'var(--color-background-default)' }}>
      <Spot>
        <Button variant="secondary">Open the story</Button>
        <AnatomyHighlight label="Box" style={{ inset: 0 }} />
      </Spot>
      <Spot>
        <Tag>Live</Tag>
        <AnatomyHighlight label="Pill" shape="round" tag="bottom" style={{ inset: 0 }} />
      </Spot>
      <AnatomyTag>Label</AnatomyTag>
    </div>
  ),
};

/** tone=selection (CHIP Components right panel, 1 Dec 2026): the piece picked in a list beside a stage, outlined in the
 *  selection blue with its name, value and token on the tag. */
export const Selection: Story = {
  render: () => (
    <div style={{ display: 'flex', padding: 'var(--spacing-64) var(--spacing-48)', background: 'var(--color-background-default)' }}>
      <Spot>
        <Button variant="primary">Send</Button>
        <AnatomyHighlight tone="selection" label="Fill · background/brand" style={{ inset: 0 }} />
      </Spot>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const hl = canvasElement.querySelector('[data-bella-component="anatomy-highlight"]') as HTMLElement;
    const tag = canvasElement.querySelector('[data-bella-component="anatomy-tag"]') as HTMLElement;
    const probe = document.createElement('span');
    probe.style.color = 'var(--color-border-focus)';
    hl.appendChild(probe);
    await expect(getComputedStyle(hl).outlineColor).toBe(getComputedStyle(probe).color);
    probe.remove();
    await expect(tag.textContent).toBe('Fill · background/brand');
    await expect(tag.getBoundingClientRect().bottom).toBeLessThanOrEqual(hl.getBoundingClientRect().top + 1);
  },
};

/** tone="pink" with minimum (CHIP's touch target view, 1 Dec 2026: "the touch target in pink and the overlay style"): a
 *  see-through pink over the real target, its measured size on the tag, the 44 by 44 minimum dashed inside; the part's
 *  label still reads under it. fitTag wraps a long tag to the piece's width on a narrow stage. */
export const TouchTarget: Story = {
  render: () => (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 'calc(var(--spacing-80) + var(--spacing-24))', padding: 'var(--spacing-80) var(--spacing-48)', background: 'var(--color-background-default)' }}>
      <Spot>
        <Button variant="primary">Send</Button>
        <AnatomyHighlight tone="pink" label="Touch target · 82 × 44 px" minimum={{ width: 44, height: 44 }} style={{ inset: 0 }} />
      </Spot>
      <Spot>
        <Button variant="primary">Send</Button>
        <AnatomyHighlight tone="pink" fitTag label="Touch target · 82 × 44 px" minimum={{ width: 44, height: 44 }} style={{ inset: 0 }} />
      </Spot>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const [hl, fit] = Array.from(canvasElement.querySelectorAll('[data-bella-component="anatomy-highlight"]')) as HTMLElement[];
    const probe = document.createElement('span');
    probe.style.color = 'var(--color-border-accent-1)';
    hl.appendChild(probe);
    await expect(getComputedStyle(hl).outlineColor).toBe(getComputedStyle(probe).color);
    probe.remove();
    // see-through: the fill has alpha, so the label under it reads
    await expect(getComputedStyle(hl).backgroundColor).not.toBe('rgba(0, 0, 0, 0)');
    const min = hl.querySelector('span[aria-hidden="true"]') as HTMLElement;
    await expect(Math.round(min.getBoundingClientRect().width)).toBe(44);
    await expect(getComputedStyle(min).borderTopStyle).toBe('dashed');
    // fitTag: the tag no wider than the piece
    const tag = fit.querySelector('[data-bella-component="anatomy-tag"]') as HTMLElement;
    await expect(tag.getBoundingClientRect().width).toBeLessThanOrEqual(fit.getBoundingClientRect().width + 5);
  },
};
