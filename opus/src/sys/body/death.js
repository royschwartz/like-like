// Death, exhaustion and the end (part 08 B8, M, N).
//
// You die when your last hp is taken, or when you are exhausted and nothing eases you. If you
// have love, you wake beside the last bed you slept in, carrying what you carried, every level as
// you left it (built), and the waking costs love (M2). You wake with exactly 3 hp (or the top, if
// lower) and at least 3 energy; nothing else changes: hunger, afflictions, the count of waking all
// carry, and it is not a sleep (M3, M4: "waking cures nothing", Roy, December 6). Dying with no love
// ends the game: one black page, then a press goes to the title and a new game (N1).
//
// Exhausted (B8): when weakness leaves no top to your energy and none is left, you collapse where
// you stand and lie 50 turns, helpless, the world going on around you. If nothing has lifted a
// point by then you die there; else you get up with what energy you can hold.
//
// Won (N2): the lords' part calls endGame(g, 'won') when the computer is used: the same black
// page with its own slot.

import { CONFIG } from '../../config.js';
import { TEXT, isSlot } from '../../text.js';
import { definePage, emit, on } from '../../core/hooks.js';
import { say, canSay, sayAnyway } from '../../core/log.js';
import { endTurn, checkDeath } from '../../core/turn.js';
import { restart } from '../../core/state.js';
import { openEvent, paragraphs } from '../../core/pages.js';
import { wakingPage } from '../waking/api.js';
import { wakeInBed } from './sleep.js';
import { loseLove, wakingPrice } from './love.js';
import { energyOf, topEnergy, topHp, weaknessOf } from './sheet.js';

// The game ends, lost or won: its last page over everything. What the page could say is kept
// with it (N4): the love you have left and how many times you woke.
export function endGame(g, how, ev = []) {
  if (how !== 'lost' && how !== 'won') throw new Error(`a game ends lost or won, not ${how}`);
  g.over = how;
  g.menu = null;
  g.going = null;
  g.aiming = null;
  g.busy = false;
  const line = TEXT.body.end[how];
  openEvent(g, { id: 'end', how, passages: isSlot(line) ? [] : paragraphs([line]), love: g.love, wakings: g.body?.wakings ?? 0 }, ev);
  ev.push({ type: 'end', how });
}

// The last page: no choices and no way back; a press goes on, to the title of a new game (or, in a
// game made without the waking, straight into it).
definePage('end', {
  back: false,
  next: (g, ev) => {
    restart(g, ev);
    if (g.opening) g.event = wakingPage('title');
  },
});

// You have died: with love, you wake beside your bed and pay for it; with none, the game ends.
on('died', (g, ev) => {
  sayAnyway(g, TEXT.body.log.youDie, 'bad');
  ev.push({ type: 'death' });
  g.menu = null;
  g.inv = null;
  g.event = null;
  g.going = null;
  g.aiming = null;
  g.busy = false;
  const b = g.body;
  b.collapsed = null;
  if (g.love <= 0) return endGame(g, 'lost', ev);
  loseLove(g, wakingPrice(g), 'waking', ev);
  b.wakings++;
  const W = CONFIG.body.wake;
  g.hp = Math.min(W.hp, topHp(g, g));
  if (energyOf(g, g) < W.energy) g.energy = W.energy;
  b.held = energyOf(g, g) > topEnergy(g, g);
  b.heldFor = 0;
  b.breath = 0;
  b.rest = 0;
  b.still = true;
  // you leave the level you died on and arrive at your bed's (2.2: how 'wake'), maybe the same
  emit('leaveLevel', g, g.level, 'wake', ev);
  wakeInBed(g);
  emit('enterLevel', g, g.level, 'wake', ev);
  emit('woke', g, ev);
  if (canSay(g, TEXT.body.log.woke)) say(g, TEXT.body.log.woke, 'story');
});

// The collapse (B8), run after the action that brought it: 50 turns lying where you fell, while
// the world goes on, then up, or dead. A death in them ends it.
function collapse(g, ev) {
  const b = g.body;
  const C = CONFIG.body.weakness;
  g.event = null;
  g.menu = null;
  g.going = null;
  g.aiming = null;
  sayAnyway(g, TEXT.body.log.collapse, 'bad');
  ev.push({ type: 'collapse' });
  b.collapsed = { since: g.turn, until: g.turn + C.collapse };
  b.still = true;
  while (b.collapsed && g.turn < b.collapsed.until) {
    if (endTurn(g, ev).died || g.over) return;
  }
  if (!b.collapsed) return;
  b.collapsed = null;
  // a collapse is a sleep of a kind: it sets the count of waking back to tired, no further (K2)
  const tired = CONFIG.body.sleep.tiredAfter;
  if (g.turn - g.wokeAt > tired) g.wokeAt = g.turn - tired;
  if (weaknessOf(g, g) < C.exhausted) {
    g.energy = topEnergy(g, g);
    sayAnyway(g, TEXT.body.log.getUp, 'plain');
    return;
  }
  // nothing lifted it: exhaustion kills (Roy, December 6)
  g.hp = 0;
  checkDeath(g, ev);
}
on('afterAct', (g, a, ev) => {
  if (g.body?.collapsed?.due && !g.over) collapse(g, ev);
}, { order: -10 });
