// Pages (ARCHITECTURE.md 2.7): the black pages of passages and choices that cover the screen,
// g.event. A page is a screen of its own: text, and choices as links. Nothing in it takes time
// unless a choice does. A passage is a paragraph; a choice may put new passages in place of the
// old ones, as a page of a Twine story does; `now` is the first passage the latest choice brought.
//
// g.event: { id, title, passages: [[{ text, song, look, heading, bracket, link, color, glyph }]],
//            now, cursor, color, parentEvent, returnScreen, ...the page's own state }

import { TEXT } from '../text.js';
import { DIRS } from './world.js';
import { PAGES, RUNS, CHOICES, defineRun } from './hooks.js';
import { slots, choosable, openMenu, closeEventMenu, chooseEventMenu } from './menu.js';

export const prose = (text) => ({ text, song: false });
export const sung = (text) => ({ text, song: true });
export const paragraphs = (lines) => lines.map((line) => [prose(line)]);

// Back's word is its name, not shown (December 5: "remove back in all places but you can keep
// the arrow symbol. It's just assumed no need to spell it out"): `assumed`, and the screen shows
// its arrow alone. Return, on the options alone, is still spelled out.
export const BACK = { label: TEXT.menu.back, kind: 'back', disabled: false, run: 'back', assumed: true };
export const MORE = { label: TEXT.menu.more, kind: 'more', disabled: false, run: 'more' };
// Return, on the options alone; everywhere else the way back is one page back, or to the game
// from a page the map opened (December 4).
export const RETURN = { label: TEXT.menu.return, kind: 'back', disabled: false, run: 'back' };

// A choice that is what you say aloud is `said` (November 23); every other choice is as written.
export const spoken = (label, run, arg) => ({ label, kind: 'action', run, arg, said: true });

// Open a page. keepMenu: the menu under it stays (back returns to it).
export function openEvent(g, e, ev, keepMenu = false) {
  if (!keepMenu) g.menu = null;
  g.inv = null;
  g.event = { now: 0, ...e, cursor: 0 };
  ev.push({ type: 'event', id: e.id });
}

// The same, as the contract has it: { parent } makes back on it return to that page.
export function openPage(g, e, ev, { parent = null, keepMenu = false } = {}) {
  openEvent(g, e, ev, keepMenu);
  if (parent) g.event.parentEvent = parent;
  return g.event;
}

// The way back a page ends with: back, return (the options), or none.
function backOf(g, e) {
  const spec = PAGES[e.id] ?? {};
  const b = typeof spec.back === 'function' ? spec.back(g, e) : spec.back ?? true;
  if (b === false) return [];
  return [b === 'return' ? RETURN : BACK];
}

// The choices of the open page, in order: its own, then what other systems add, the way back last.
export function eventOptions(g) {
  const e = g.event;
  if (!e) return [];
  const spec = PAGES[e.id] ?? {};
  const own = spec.options ? spec.options(g, e) : [];
  const added = (CHOICES[e.id] ?? []).flatMap((c) => c.fn(g, e) ?? []);
  return [...own, ...added, ...backOf(g, e)];
}

export function eventChoose(g, i, ev) {
  const before = eventOptions(g);
  const o = before[i];
  if (!o) return;
  const e = g.event;
  const run = RUNS[o.run];
  if (run) run(g, e, o, ev, i);
  // The same page with other choices: the keys start from the top again.
  if (g.event === e) {
    const after = eventOptions(g);
    if (after.length !== before.length) e.cursor = 0;
  }
}

// Back: to the page this one was opened from, or to the game (and what was open under it).
defineRun('back', (g, e, o, ev) => {
  g.event = e?.parentEvent ?? null;
  if (g.event) ev.push({ type: 'event', id: g.event.id });
  if (e?.returnScreen) {
    g.inv = e.returnScreen.inv;
    g.menu = e.returnScreen.menu;
  }
});

// A page whose only choice is back, or continue, shows none: a press anywhere takes it ("on all
// screens where this back or continue are the only options they should just be blank on the
// bottom and you click out of them", December 3). A page may say otherwise (`out`).
export function pressOut(g) {
  const spec = PAGES[g.event?.id] ?? {};
  if (spec.out) return !!spec.out(g, g.event);
  const opts = eventOptions(g);
  return opts.length === 1 && (opts[0].kind === 'back' || !!opts[0].goesOn);
}

// What an action does while a page is open. False: ignored.
export function eventAct(g, a, ev) {
  // the settings menu can cover a page without ending it
  if (a.type === 'menu' && a.id === 'sys') {
    if (g.menu?.id === 'sys') closeEventMenu(g);
    else {
      g.event.menuBeforeSys = g.menu;
      openMenu(g, 'sys');
    }
    return true;
  }
  if (g.menu?.id === 'sys') {
    switch (a.type) {
      case 'move': {
        if (!DIRS.includes(a.dir)) return false;
        const choices = slots(g, g.menu).map((s, i) => (choosable(s) ? i : -1)).filter((i) => i >= 0);
        const step = a.dir === 'n' || a.dir === 'w' ? -1 : 1;
        const next = Math.max(0, Math.min(choices.length - 1, choices.indexOf(g.menu.cursor) + step));
        g.menu.cursor = choices[next];
        return true;
      }
      case 'context':
        chooseEventMenu(g, g.menu.cursor, ev);
        return true;
      case 'choose':
        if (![0, 1, 2, 3].includes(a.index)) return false;
        chooseEventMenu(g, a.index, ev);
        return true;
      case 'back':
        closeEventMenu(g);
        return true;
      default:
        return false;
    }
  }
  // the button that opened a page closes it again (the star its list, the dots the options)
  const spec = PAGES[g.event.id] ?? {};
  if (a.type === 'menu' && spec.closes && a.id === spec.closes) {
    g.event = null;
    return true;
  }
  const options = eventOptions(g);
  const n = options.length;
  // A screen with no choices only goes on to the next one, and only a screen with none does.
  if (!n || a.type === 'next') {
    if (n || a.type !== 'next') return false;
    if (spec.next) spec.next(g, ev);
    else g.event = null;
    return true;
  }
  switch (a.type) {
    case 'move':
      if (!DIRS.includes(a.dir)) return false;
      // up the list or down it
      g.event.cursor = Math.max(0, Math.min(n - 1, g.event.cursor + (a.dir === 'n' || a.dir === 'w' ? -1 : 1)));
      return true;
    case 'context':
      eventChoose(g, g.event.cursor, ev);
      return true;
    case 'choose':
      if (!Number.isInteger(a.index) || a.index < 0 || a.index >= n) return false;
      eventChoose(g, a.index, ev);
      return true;
    case 'back':
      // the way back, when there is one: never another choice made for you
      if (options[n - 1].run !== 'back') return false;
      eventChoose(g, n - 1, ev);
      return true;
  }
  return false;
}
