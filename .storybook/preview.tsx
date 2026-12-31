import React, { useEffect, useState } from 'react';
import type { Preview, Decorator } from '@storybook/react-vite';
import { DocsContainer, type DocsContainerProps } from '@storybook/addon-docs/blocks';
import { GLOBALS_UPDATED } from 'storybook/internal/core-events';
import { bellaTheme, bellaThemeDark, SIGNOFF_HTML } from './theme';
import './fonts.css';
import '../tokens/bella.css';
import './docs.css';

/* Docs pages follow the toolbar theme toggle: the container swaps between the
 * generated light/dark manager themes and mirrors [data-theme] onto <html>,
 * so token-driven content inside MDX (the contrast table, swatches) flips
 * even on pages that render no story. */
const BellaDocsContainer = ({
  children,
  context,
}: React.PropsWithChildren<DocsContainerProps>) => {
  const [theme, setTheme] = useState<string>(
    () => ((context as any).store?.userGlobals?.globals?.theme as string) ?? 'bella-light'
  );
  useEffect(() => {
    const channel = (context as any).channel;
    const onGlobalsUpdated = ({ globals }: { globals?: { theme?: string } }) => {
      if (globals?.theme) setTheme(globals.theme);
    };
    channel?.on(GLOBALS_UPDATED, onGlobalsUpdated);
    return () => channel?.off(GLOBALS_UPDATED, onGlobalsUpdated);
  }, [context]);
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);
  return (
    <DocsContainer context={context} theme={theme.endsWith('-dark') ? bellaThemeDark : bellaTheme}>
      {children}
      {/* the elleta.design sign-off closes every docs page (Calm look, 4 Dec 2026) */}
      <footer className="bella-docs-foot" dangerouslySetInnerHTML={{ __html: SIGNOFF_HTML }} />
    </DocsContainer>
  );
};

/* Every story renders inside the BELLA stage: semantic background + primary
 * text, so a story's surfaces are judged against the real page ground.
 * The theme global drives [data-theme] on <html> — the same contract
 * consumers use — so semantic and component dark overrides flip for free.
 * audit:visual snapshots every story in BOTH themes and additionally
 * asserts the stage's effective background luminance matches the active
 * theme (the About-cards class of bug: dark surfaces on a light page). */
const withBellaTheme: Decorator = (Story, context) => {
  const theme = (context.globals.theme as string) ?? 'bella-light';
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);
  return (
    <div
      data-testid="bella-stage"
      style={{
        /* Full-height stage in the story view (snapshots judge the whole
           ground); in docs the stage hugs its content so the embedded
           preview does not leave a tall empty canvas above the props table. */
        minHeight: context.viewMode === 'docs' ? undefined : '100vh',
        /* 32 in: the visual baselines are drawn at this inset (the mock's 48 waits on a
           baseline refresh); docs.css lines a docs preview up on the grid around it */
        padding: 'var(--spacing-32)',
        background: 'var(--color-background-default)',
        color: 'var(--color-content-default)',
        /* docs pages read in one family (CHIP's Lexend); the story view keeps the face its
           baselines were drawn with (29 site-theme baselines change without it; a move to
           Lexend waits on a baseline refresh) */
        fontFamily: context.viewMode === 'docs' ? 'var(--typography-font-family-lexend)' : 'var(--typography-font-family-dm-sans)',
        fontSize: 'var(--typography-body-default-font-size)',
        lineHeight: 'var(--typography-line-height-150)',
        letterSpacing: 'var(--typography-letter-spacing-0)',
      }}
    >
      <Story />
    </div>
  );
};

const preview: Preview = {
  globalTypes: {
    theme: {
      /* chip-light, chip-dark, bella-light, bella-dark. CHIP's styling is BELLA's default; the
         bella modes are her site theme (2 Dec 2026). The toolbar shows one Light and Dark switch
         for the Chip modes (manager.ts, Calm look 4 Dec 2026); a site mode opens by link,
         e.g. ?globals=theme:bella-dark. */
      description: 'BELLA theme',
    },
  },
  /* Chip light becomes the default once its two moved checks are reviewed (BoardLane FullLane
     snapshot, Button TertiaryBlueFocus play run in Chip); until then stories start in bella-light. */
  initialGlobals: {
    theme: 'bella-light',
  },
  decorators: [withBellaTheme],
  parameters: {
    layout: 'fullscreen',
    backgrounds: { disable: true },
    docs: {
      container: BellaDocsContainer,
    },
    options: {
      storySort: {
        order: [
          'Start here',
          ['Welcome', 'System map', 'Getting started'],
          'Foundations',
          ['Tokens', 'Colors', 'Typography', 'Spacing and radius', 'Elevation', 'Motion', 'Icons', 'Logo and marks', 'Responsiveness', 'Accessibility'],
          'Components',
          // by the job a part does (sidebar preview, 2 Dec 2026)
          [
            'Actions',
            ['Button', 'ActionChip', 'FilterChip', 'Link', 'Menu', 'SegmentedControl', 'Tabs', 'Tooltip', 'ToolColumn'],
            'Inputs',
            ['Input', 'Select', 'Combobox', 'SearchField', 'Slider'],
            'Content',
            ['Avatar', 'AvatarStack', 'IconWell', 'Kbd', 'Marker', 'Tag', 'Trailing', 'CodeBlock', 'ListRow', 'DataTable', 'ChatBubble', 'ChatThread', 'TypingDots'],
            'Status and progress',
            ['StatusDot', 'StatusPill', 'StatusSquare', 'Stat', 'StatCard', 'Progress', 'ProgressRing', 'Step'],
            'Charts',
            ['BarChart', 'LineChart', 'Sparkline', 'GapChart', 'ShareBars'],
            'Feedback',
            ['Notification', 'Toast', 'EmptyState'],
            'Layout and navigation',
            ['Card', 'Columns', 'Disclosure', 'Drawer', 'FloatingPanel', 'Heading', 'Eyebrow', 'TextStack', 'Section', 'SectionHead', 'SectionHeader', 'PageHeader', 'PageOutline', 'SectionNav', 'SidebarLayout', 'NavItem', 'NavList', 'TreeItem', 'ResourceCard'],
          ],
          'Patterns',
          [
            'Annotating a picture',
            ['Stage', 'Pin', 'Leader', 'SizeTag', 'AnatomyHighlight', 'PartRow', 'ScaledFrame', 'TourStep'],
            'Presentations',
            ['DeckBar', 'Slide', 'TitleSlide', 'VideoPlayer'],
          ],
          'Contributing',
          ['How BELLA changes', 'The gate'],
        ],
      },
    },
    viewport: {
      options: {
        mobile: { name: 'Mobile (390)', styles: { width: '390px', height: '844px' } },
        tablet: { name: 'Tablet (768)', styles: { width: '768px', height: '1024px' } },
        desktop: { name: 'Desktop (1240)', styles: { width: '1240px', height: '900px' } },
        /* the Work patterns' review widths (2026-09-21) */
        laptop: { name: 'Laptop (1024)', styles: { width: '1024px', height: '768px' } },
        wide: { name: 'Wide (1440)', styles: { width: '1440px', height: '900px' } },
      },
    },
    a11y: {
      // Fail the story on any serious/critical axe violation. The contrast
      // bar itself is enforced upstream (verified ratios in token metadata)
      // and per-story here.
      test: 'error',
    },
    controls: { expanded: true },
  },
  tags: ['autodocs'],
};

export default preview;
