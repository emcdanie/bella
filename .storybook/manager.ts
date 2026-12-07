import '../src/stories/StoryUI/manager';
import React from 'react';
import { addons, types, useGlobals } from 'storybook/manager-api';
import { GLOBALS_UPDATED, SET_GLOBALS } from 'storybook/internal/core-events';
import { bellaTheme, bellaThemeDark, SIGNOFF_HTML } from './theme';

/* Storybook's own look, "A, Calm" (approved 4 Dec 2026). The side menu and
 * toolbar follow Light and Dark: the theme global sets Chip light or Chip dark
 * on this page (the tokens in manager-head.html flip with it) and swaps the
 * manager theme. The rest wires the parts the mock draws that Storybook has no
 * option for: the sign-off at the side menu foot, the row icons, the indent
 * per level, and the selected edge that travels to what you pick. */

addons.setConfig({ theme: bellaTheme });

const isDark = (theme?: unknown) => typeof theme === 'string' && theme.endsWith('-dark');

/* the mock's row icons: one 20 box, one 1.5 stroke */
const ICONS: Record<string, string> = {
  document: '<path d="M5 2.75h6.5L15 6.25v11H5z"/><path d="M11.5 2.75v3.5H15M7.5 10h5M7.5 13h5"/>',
  component: '<rect x="3" y="3" width="6" height="6" rx="1"/><rect x="11" y="3" width="6" height="6" rx="1"/><rect x="3" y="11" width="6" height="6" rx="1"/><rect x="11" y="11" width="6" height="6" rx="1"/>',
  story: '<path d="M6 2.75h8v14.5l-4-3-4 3z"/>',
  group: '<path d="M2.75 5.25h5l1.5 2h8v9H2.75z"/>',
};

function restyleIcons() {
  for (const [name, body] of Object.entries(ICONS)) {
    const symbol = document.getElementById(`icon--${name}`);
    if (symbol && symbol.dataset.bella !== '1') {
      symbol.setAttribute('viewBox', '0 0 20 20');
      symbol.innerHTML = body;
      symbol.dataset.bella = '1';
    }
  }
}

function addFoot() {
  const region = document.getElementById('storybook-sidebar-region');
  if (region && !region.querySelector(':scope > .bella-side-foot')) {
    const foot = document.createElement('div');
    foot.className = 'bella-side-foot';
    foot.innerHTML = SIGNOFF_HTML;
    region.appendChild(foot);
  }
}

/* indent: one icon plus gap per level below a section heading */
function setDepths(tree: HTMLElement) {
  const items = tree.querySelectorAll<HTMLElement>('.sidebar-item[data-item-id]');
  const byId = new Map<string, HTMLElement>();
  items.forEach((el) => byId.set(el.dataset.itemId!, el));
  items.forEach((el) => {
    let depth = 0;
    let parent = el.dataset.parentId;
    while (parent && byId.has(parent)) {
      depth += 1;
      parent = byId.get(parent)!.dataset.parentId;
    }
    if (el.style.getPropertyValue('--bella-depth') !== String(depth)) el.style.setProperty('--bella-depth', String(depth));
  });
}

/* one selected look that travels: a single wash behind the rows */
function moveSelection(tree: HTMLElement) {
  const current = tree.querySelector<HTMLElement>('.sidebar-item[data-selected="true"]');
  const list = current?.parentElement;
  let sel = tree.querySelector<HTMLElement>('.bella-sel');
  if (!current || !list) {
    sel?.remove();
    tree.classList.remove('bella-has-sel');
    return;
  }
  if (!sel || sel.parentElement !== list) {
    sel?.remove();
    const fresh = document.createElement('div');
    fresh.className = 'bella-sel';
    fresh.setAttribute('aria-hidden', 'true');
    fresh.style.transition = 'none';
    list.classList.add('bella-tree');
    list.prepend(fresh);
    requestAnimationFrame(() => (fresh.style.transition = ''));
    sel = fresh;
  }
  const y = `translateY(${current.offsetTop}px)`;
  if (sel.style.transform !== y) sel.style.transform = y;
  tree.classList.add('bella-has-sel');
}

function enhance() {
  restyleIcons();
  addFoot();
  const tree = document.getElementById('storybook-explorer-tree');
  if (tree) {
    setDepths(tree);
    moveSelection(tree);
  }
}

addons.register('bella/chrome', (api) => {
  let dark: boolean | null = null;
  const apply = (theme?: unknown) => {
    const d = isDark(theme);
    document.documentElement.setAttribute('data-theme', d ? 'chip-dark' : 'chip-light');
    if (d !== dark) {
      dark = d;
      api.setOptions({ theme: d ? bellaThemeDark : bellaTheme });
    }
  };
  apply(undefined);
  const channel = api.getChannel();
  const onGlobals = ({ globals }: { globals?: Record<string, unknown> }) => apply(globals?.theme);
  channel?.on(SET_GLOBALS, onGlobals);
  channel?.on(GLOBALS_UPDATED, onGlobals);

  let queued = false;
  const observer = new MutationObserver(() => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      enhance();
    });
  });
  const start = () => {
    observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-selected', 'aria-expanded'] });
    enhance();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();

  /* Light and Dark, one segmented switch on the right of the toolbar (Chip modes) */
  addons.add('bella/theme-switch', {
    type: types.TOOLEXTRA,
    title: 'Light or Dark',
    match: ({ viewMode }) => viewMode === 'story' || viewMode === 'docs',
    render: function ThemeSwitch() {
      const [globals, updateGlobals] = useGlobals();
      const d = isDark(globals.theme);
      const option = (label: string, value: string, pressed: boolean) =>
        React.createElement(
          'button',
          { key: value, type: 'button', 'aria-pressed': pressed, onClick: () => updateGlobals({ theme: value }) },
          label
        );
      return React.createElement(
        'div',
        { className: 'bella-seg', role: 'group', 'aria-label': 'Theme' },
        option('Light', 'chip-light', !d),
        option('Dark', 'chip-dark', d)
      );
    },
  });
});
