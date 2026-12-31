import React, { useEffect, useRef } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, waitFor } from 'storybook/test';
import Overlay, { OverlayBand, OverlayCheck, OverlayChecks, OverlayMeasure, OverlayNote, OverlaySpecimen, OverlayTarget } from './Overlay';
import Button from '../Button/Button';
import Disclosure from '../Disclosure/Disclosure';
import Input from '../Input/Input';
import cssRaw from './Overlay.module.css?raw';
import { ComponentDocsPage } from '../../docs/DocBlocks';

const consumedTokens = Array.from(new Set((cssRaw.match(/var\((--[a-z0-9-]+)/g) ?? []).map((m) => m.slice('var('.length)))).sort();

const meta: Meta<typeof Overlay> = {
  title: 'Patterns/Annotating a picture/Overlay',
  component: Overlay,
  parameters: { layout: 'fullscreen', docs: { page: ComponentDocsPage }, bellaDocs: { tokens: consumedTokens } },
};
export default meta;
type Story = StoryObj<typeof Overlay>;

const touchTarget = (variant: 'default' | 'quiet') => (
  <Overlay label="Touch target of Button, default and sm" variant={variant}>
    <OverlayNote to="touch">touch target</OverlayNote>
    <OverlayBand anchor="touch">
      <OverlaySpecimen name="default" anchor="touch">
        <OverlayMeasure>
          <Button variant="primary">Send message</Button>
        </OverlayMeasure>
      </OverlaySpecimen>
      <OverlaySpecimen name="sm">
        <OverlayMeasure>
          <Button variant="primary" size="sm">
            Send message
          </Button>
        </OverlayMeasure>
      </OverlaySpecimen>
    </OverlayBand>
  </Overlay>
);

/** A: the touch target, as the Docs Kit draws it. The pink band is the 44 target; each bracket shows the plate's measured
 *  height. The sm plate is smaller, but its invisible tap area still fills the band. */
export const TouchTarget: Story = {
  render: () => touchTarget('default'),
  play: async ({ canvasElement }) => {
    const buttons = canvasElement.querySelectorAll('button');
    await waitFor(() => expect(canvasElement.querySelectorAll('[aria-label$="pixels tall"]').length).toBe(2));
    const values = canvasElement.querySelectorAll('[aria-label$="pixels tall"]');
    await expect(values[0].textContent).toBe(String(Math.round(buttons[0].getBoundingClientRect().height)));
    await expect(values[1].textContent).toBe(String(Math.round(buttons[1].getBoundingClientRect().height)));
  },
};

/** B: quieter. The band and brackets stay; the note and its leader show only on hover, focus or when picked. */
export const TouchTargetQuiet: Story = {
  render: () => touchTarget('quiet'),
};

/** Focus on mount, as a keyboard user would see it. */
function Focused({ selector, children }: { selector: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    (ref.current?.querySelector(selector) as HTMLElement | null)?.focus({ focusVisible: true } as FocusOptions);
  }, [selector]);
  return <div ref={ref} style={{ display: 'contents' }}>{children}</div>;
}

/** The focus ring on Disclosure's header: the note's dot sits on the ring itself, and the ring's colour and width are
 *  measured against the card. Press Tab in the story to see it move. */
export const FocusRing: Story = {
  render: () => (
    <Overlay label="Focus ring of Disclosure">
      <OverlayNote to="ring">focus ring</OverlayNote>
      <Focused selector="summary">
        <OverlayTarget anchor="ring" at="ring">
          <Disclosure title="Accessibility" summary="5 of 5 pass">
            Keyboard, focus and names are checked on every change.
          </Disclosure>
        </OverlayTarget>
      </Focused>
      <OverlayCheck kind="ring" of="summary" what="Ring on the card" need={3} />
    </Overlay>
  ),
};

/** Contrast and label on Input: the label's contrast against the card, measured, and what a screen reader reads for the field. */
export const ContrastAndLabel: Story = {
  render: () => (
    <Overlay label="Label and contrast of Input">
      <OverlayNote to="label">label</OverlayNote>
      <OverlayTarget anchor="label">
        <Input label="Email address" value="" onChange={() => {}} placeholder="name@example.com" />
      </OverlayTarget>
      <OverlayChecks>
        <OverlayCheck kind="text" of="label" what="Label text on the card" need={7} />
        <OverlayCheck kind="name" of="input" what="Field name" />
      </OverlayChecks>
    </Overlay>
  ),
};
