// One action (ARCHITECTURE.md 2.5): act runs the `beforeAct` hooks, keeps the row, dispatches the
// action, runs the `afterAct` hooks and returns the events for the screen. No system adds an
// action type: they add abilities, pages and aims.

import { terrainGrid } from '../grid.js';
import { isStep } from '../path.js';
import { AIMS, BUMPS, MENUS, ask, askById, emit, first } from './hooks.js';
import { DIRS, STEP, OPP, currentRoom, terrainKind, terrainMasks, blockerAt, blockedAt, canPass } from './world.js';
import { endTurn } from './turn.js';
import { say, canSay } from './log.js';
import { eventAct } from './pages.js';
import { chooseSlot, moveCursor, back, toggleMenu, openOptions } from './menu.js';
import { rowPlaces, abilityIds, runAbility, contextId, wait, openAbilities } from './abilities.js';
import { openPsyche } from './attributes.js';
import { observe } from './observe.js';
import { travel, look } from './travel.js';
import { openInventory, openGained } from '../sys/items/api.js';

// The arrows: a straight step.
export function move(g, dir, ev) {
  step(g, STEP[dir][0], STEP[dir][1], ev);
}

// One step by (dx, dy), any of the eight ways: by arrow or by travel, the same thing. A diagonal
// that cuts a corner is no step at all. What stands on the square, or a terrain you walk into, is
// bumped (it takes its own turn if it takes one); a gap takes you to the next room; otherwise you
// step onto it, and the turn passes (more than one, slowed: the `stepTurns` hooks).
export function step(g, dx, dy, ev) {
  const room = currentRoom(g);
  const { idx, arrivals } = terrainGrid(room.t);
  const x = g.x + dx;
  const y = g.y + dy;
  if (!isStep(terrainMasks(room.t).corner, g.x, g.y, x, y)) return;
  const c = room.t[idx(x, y)];
  const kind = terrainKind(c);
  if (!kind.walk && !kind.bump) return; // a wall: no turn, nothing
  const blocker = blockerAt(g, room, x, y);
  if (blocker) return blocker.occ.bump?.(g, room, blocker.rec, ev, [dx, dy]);
  if (kind.bump) return BUMPS[c]?.(g, room, x, y, ev, [dx, dy]);
  if (kind.passage) {
    // a gap is in the wall's ring: only a straight step reaches it, and only a passage that lets
    // you through takes you on
    // your size is medium, unless a `size` hook says otherwise (what you carry: part 01's narrow)
    const dir = DIRS.find((d) => STEP[d][0] === dx && STEP[d][1] === dy);
    if (!dir) return;
    if (!canPass(room, dir, first('size', g, g) ?? 'medium')) {
      // it would let you through but for what you carry: the `tooBig` hooks say so, no turn
      // (review fixes: it turned you away without a word)
      const no = canPass(room, dir, 'medium') ? first('tooBig', g, dir) : null;
      if (no) say(g, no, 'plain');
      return;
    }
    g.room = room.nb[dir];
    [g.x, g.y] = arrivals[OPP[dir]];
    ev.push({ type: 'room', dir });
    emit('enterRoom', g, currentRoom(g), OPP[dir], ev);
  } else {
    // something the `blocks` hooks say is in your way: no step, no turn; but held for a time (the
    // `struggle` hooks, with a line to say), a step is a turn strained against it, so the hold
    // wears off as you try (review fixes: tapping never freed you)
    if (blockedAt(g, room, x, y, g)) {
      const s = first('struggle', g);
      if (!s) return;
      if (typeof s === 'string' && canSay(g, s)) say(g, s, 'bad');
      endTurn(g, ev);
      return;
    }
    g.x = x;
    g.y = y;
    emit('stepped', g, room, x, y, ev);
  }
  // a step with a sprain or a broken bone takes more than a turn (December 1)
  const turns = Math.max(1, ...ask('stepTurns', g));
  for (let k = 0; k < turns; k++) if (endTurn(g, ev).died) break;
}

const inRoom = (n, g) => Number.isInteger(n) && n >= 0 && n < terrainGrid(currentRoom(g).t).size;

// A menu that stands over the map (a corpse's): moving, tapping or dragging closes it and goes.
const mapMenu = (g) => !!g.menu && !!MENUS[g.menu.id]?.overMap;

// Can a square be looked at or travelled to? Any square of the room, a dark one too, but not under
// a menu or a page.
const canTarget = (g, a) => (!g.menu || mapMenu(g)) && !g.inv && !g.event && inRoom(a.x, g) && inRoom(a.y, g);

// One action. The events it made, for the screen.
export function act(g, a) {
  const before = a && typeof a === 'object' ? askById('beforeAct', g, a) : null;
  // the row as it stands while you act on the map: what is on it keeps its place (rowPlaces)
  if (!g.event && !g.menu && !g.inv) g.row = rowPlaces(g);
  // the log keeps an action to two lines (core/log.js say)
  const acting = g.acting;
  g.acting = true;
  let ev;
  try {
    ev = takeAction(g, a);
  } finally {
    if (acting) g.acting = acting;
    else delete g.acting;
  }
  if (before) emit('afterAct', g, a, ev, before);
  return ev;
}

function takeAction(g, a) {
  if (!a || typeof a !== 'object') return [];
  // The browser went into full screen or out of it (Esc, say). Nothing else changes.
  if (a.type === 'fullscreen') {
    if (g.fullscreen !== null) g.fullscreen = !!a.on;
    return [];
  }
  const ev = [];
  g.said = 0;
  // anything but going on with it ends a travel
  const going = g.going;
  if (a.type !== 'continue') g.going = null;
  if (a.type === 'stop') return going ? [{ type: 'stop' }] : [];
  if (g.event) return eventAct(g, a, ev) ? ev : [];
  // Aiming (a throw): a tap is where it goes, and looking shows its flight. Holding on a thing
  // still observes it; anything else puts the aim away (back, only that).
  if (g.aiming) {
    const aim = AIMS[g.aiming.by];
    if (aim && (a.type === 'travel' || a.type === 'look')) {
      if (!inRoom(a.x, g) || !inRoom(a.y, g)) return [];
      if (a.type === 'look') return [{ type: 'look', x: a.x, y: a.y, path: aim.path(g, a.x, a.y) }];
      aim.at(g, a.x, a.y, ev);
      return ev;
    }
    if (a.type !== 'observe') g.aiming = null;
    if (a.type === 'back') return [];
  }
  switch (a.type) {
    case 'move':
      if (!DIRS.includes(a.dir)) return [];
      if (mapMenu(g)) {
        g.menu = null;
        move(g, a.dir, ev);
      } else if (g.menu) moveCursor(g, a.dir);
      else move(g, a.dir, ev);
      break;
    case 'context':
      if (g.menu) chooseSlot(g, g.menu.cursor, ev);
      else runAbility(g, contextId(g), ev);
      break;
    case 'ability':
      if (g.inv || g.menu || !abilityIds(g).includes(a.id)) return [];
      runAbility(g, a.id, ev);
      break;
    case 'menu':
      // the stat row: the attributes; the @: the inventory; the three dots: the options; the
      // star: the abilities; the settings menu
      if (a.id === 'psy') openPsyche(g, ev);
      else if (a.id === 'inv') openInventory(g, ev);
      else if (a.id === 'options') openOptions(g, ev);
      else if (a.id === 'act') {
        if (!g.inv && !g.menu) openAbilities(g, ev);
      } else if (a.id === 'sys') toggleMenu(g, a.id);
      else return [];
      break;
    case 'choose':
      if (!g.menu || ![0, 1, 2, 3].includes(a.index)) return [];
      chooseSlot(g, a.index, ev);
      break;
    case 'back':
      if (g.menu) back(g);
      break;
    case 'wait':
      if (!g.menu && !g.inv) wait(g, ev);
      break;
    case 'use':
    case 'pick':
      // the archived original's inventory screen: nothing here
      break;
    case 'gained':
      if (g.inv || !openGained(g, a.key, ev)) return [];
      break;
    case 'observe':
      if ((g.menu && !mapMenu(g)) || g.inv || !inRoom(a.x, g) || !inRoom(a.y, g)) return [];
      observe(g, a.x, a.y, ev);
      break;
    case 'look':
      return canTarget(g, a) ? look(g, a.x, a.y) : [];
    case 'travel':
      if (!canTarget(g, a)) return [];
      if (mapMenu(g) && !(a.x === g.x && a.y === g.y)) g.menu = null;
      else if (mapMenu(g)) return [];
      // a tap on yourself opens the inventory (December 3: "clicking on the @ symbol brings you
      // to inventory")
      if (a.x === g.x && a.y === g.y) {
        openInventory(g, ev);
        break;
      }
      travel(g, a.x, a.y, ev, true);
      break;
    case 'continue':
      if (!g.going) return [];
      travel(g, g.going.x, g.going.y, ev, false);
      break;
    default:
      return [];
  }
  return ev;
}
