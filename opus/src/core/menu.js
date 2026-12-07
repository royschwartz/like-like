// The four-slot menu at the bottom (a corpse's eat and take items; the settings, which can cover a
// page), the settings, and the options page (the menu's three dots).

import { CONFIG } from '../config.js';
import { TEXT } from '../text.js';
import { MENUS, RUNS, defineMenu, defineRun, definePage } from './hooks.js';
import { BACK, MORE, prose, openEvent } from './pages.js';
import { restart } from './state.js';

// The settings ('sys'): restart, the whole screen where the browser has one, the look, and the
// lines round the buttons.
function settings(g) {
  return [
    { label: TEXT.menu.restart, kind: 'action', disabled: false, run: 'restart' },
    // the whole screen, black round the game ("a full screen mode that makes the screen all
    // black", November 23), where the browser has one
    ...(g.fullscreen === null ? [] : [{
      label: g.fullscreen ? TEXT.menu.leaveFullScreen : TEXT.menu.fullScreen,
      kind: 'action',
      disabled: false,
      run: 'fullscreen',
    }]),
    { label: g.look === 'paper' ? TEXT.menu.lookDark : TEXT.menu.lookPaper, kind: 'action', disabled: false, run: 'look' },
    // the lines round the buttons: each choice is the next step, round to none again
    { label: TEXT.menu.outlines(g.outlines), kind: 'action', disabled: false, run: 'outlines' },
  ];
}
defineMenu('sys', { title: () => TEXT.button.sys, entries: settings });

// A setting, from the settings menu or the options page: the look, the outlines, full screen.
export function changeSetting(g, run, ev) {
  if (run === 'look') {
    g.look = g.look === 'paper' ? 'dark' : 'paper';
    ev.push({ type: 'look', look: g.look });
  } else if (run === 'outlines') {
    g.outlines = (g.outlines + 1) % (CONFIG.outlines.levels + 1);
    ev.push({ type: 'outlines', outlines: g.outlines });
  } else if (run === 'fullscreen') {
    // the screen code asks the browser; what it did comes back as a fullscreen action
    ev.push({ type: 'fullscreen', on: !g.fullscreen });
  }
}
for (const run of ['look', 'outlines', 'fullscreen']) defineRun(run, (g, e, o, ev) => changeSetting(g, run, ev));
defineRun('restart', (g, e, o, ev) => restart(g, ev));

// The options, the only options screen (December 4: "the bottom right will have a square
// button, which brings you to the option screen"): the settings, and return, to the game
// ("return is ONLY in when options menu is clicked"). The dots again close it. Since December 5
// it is the menu, the word on its box, all of it in Alignment's face.
definePage('options', { options: settings, back: 'return', closes: 'options' });
export function openOptions(g, ev) {
  openEvent(g, { id: 'options', passages: [[prose(TEXT.button.sys)]] }, ev);
}

// ---- the four slots ----------------------------------------------------------------------------

const entries = (g, menu) => MENUS[menu.id]?.entries(g) ?? [];

// More than three entries: two per page, then `more`; the last page holds up to three.
function pagesOf(list) {
  const out = [];
  let rest = list;
  while (rest.length > 3) {
    out.push([...rest.slice(0, 2), MORE]);
    rest = rest.slice(2);
  }
  out.push(rest);
  return out;
}

export function slots(g, menu) {
  const all = pagesOf(entries(g, menu));
  const page = all[Math.min(menu.page, all.length - 1)];
  return [page[0] ?? null, page[1] ?? null, page[2] ?? null, BACK];
}

export const choosable = (s) => !!s && !s.disabled;

// slot 3 (back) always can be chosen
const firstChoosable = (list) => list.findIndex(choosable);

export function menuTitle(g, menu) {
  return MENUS[menu.id]?.title?.(g) ?? '';
}

export function openMenu(g, id) {
  g.inv = null;
  g.menu = { id, page: 0, cursor: 0 };
  g.menu.cursor = firstChoosable(slots(g, g.menu));
}

export function toggleMenu(g, id) {
  if (g.menu && g.menu.id === id) g.menu = null;
  else openMenu(g, id);
}

export function back(g) {
  const m = g.menu;
  if (m.page > 0) {
    m.page--;
    m.cursor = firstChoosable(slots(g, m));
  } else {
    g.menu = null;
  }
}

// Four options two by two: the arrows move the cursor among the choosable ones.
export function moveCursor(g, dir) {
  const holder = g.menu;
  const s = slots(g, holder);
  const c = holder.cursor;
  const col = c % 2;
  if (dir === 'n' || dir === 's') {
    const row = dir === 'n' ? 0 : 2;
    if (c - col === row) return;
    if (choosable(s[row + col])) holder.cursor = row + col;
    else if (choosable(s[row + 1 - col])) holder.cursor = row + 1 - col;
  } else {
    const to = c - col + (dir === 'e' ? 1 : 0);
    if (choosable(s[to])) holder.cursor = to;
  }
}

export function chooseSlot(g, i, ev) {
  const slot = slots(g, g.menu)[i];
  if (!choosable(slot)) return;
  if (slot.run === 'back') return back(g);
  if (slot.run === 'more') {
    g.menu.page++;
    g.menu.cursor = firstChoosable(slots(g, g.menu));
    return;
  }
  RUNS[slot.run]?.(g, null, slot, ev, i);
}

// The settings menu can cover a page without ending it: closing it brings back what was under.
export function closeEventMenu(g) {
  g.menu = g.event.menuBeforeSys ?? null;
  delete g.event.menuBeforeSys;
}

export function chooseEventMenu(g, i, ev) {
  const slot = slots(g, g.menu)[i];
  if (!choosable(slot)) return;
  if (slot.run === 'back') closeEventMenu(g);
  else chooseSlot(g, i, ev);
}
