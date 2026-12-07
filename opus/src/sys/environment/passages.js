// Passages (part 01 rules 5, 16, 18, table 3.6; ARCHITECTURE.md 2.9 and 14): what each kind lets
// through, by the size of a body and by sight, light, sound, gas, water and fire, and how the shut
// ones open. A passage is one object shared by its two rooms (`room.pass[side]`); its gap square in
// each room is a terrain that says how it stands now: the built gap ('door') for a way through, a
// shut door, bars, rubble, thorns, deep water, fire; a secret passage is plain wall until found.
//
// Walking into a shut door opens it (a turn); into bars raised from your side, raises them (three
// turns, loud, and they stay up); into rubble, clears it (ten turns by hand, five with a pickaxe,
// two energy, loud). Crossing thorns costs a step in thorns, a thorny wall's gap a step beside
// them, a wall of fire a burn (a wet body crosses once unburnt), a flooded passage two strokes
// under water. Carrying something large you are large, and a narrow passage stops you (rule 16).

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { KINDS, defineKinds, defineTerrain, defineBump, definePage, defineRun, defineAbility, definePlacer, on, emit } from '../../core/hooks.js';
import { currentRoom, setTerrain, noise, DIRS, STEP, OPP } from '../../core/world.js';
import { endTurn } from '../../core/turn.js';
import { say, canSay, makeRoom } from '../../core/log.js';
import { openEvent } from '../../core/pages.js';
import { spend } from '../body/api.js';
import { atOf, sizeOf, held, nameOf } from '../items/api.js';
import { idx, gapOf, arrivalOf, levelOf, beyond } from './state.js';
import { plain } from './terrain.js';

const P = () => CONFIG.environment.passages;
const T = TEXT.environment;
const ALL = { sight: true, light: true, sound: true, gas: true, water: true, fire: true };

// ---- the kinds (table 3.6) -----------------------------------------------------------------------
// lets: { body: the largest size that passes, or false; sight, light, sound, gas, water, fire }.
// sound: true, or -1 (a reach less); water: true, 'half' (half the pace), false. gap: the terrain
// its gap square is while it stands so ('door', the built gap, where none is named).
defineKinds('passages', [
  { key: 'open', lets: { body: 'large', ...ALL } },
  { key: 'narrow', lets: { body: 'medium', ...ALL } },
  { key: 'barred', lets: { body: 'small', ...ALL, fire: false }, gap: 'bars', glyph: { char: '#', drawing: 9, color: 'white' } },
  { key: 'raised', lets: { body: 'large', ...ALL } },
  { key: 'door', lets: { body: false, sight: false, light: false, sound: -1, gas: false, water: false, fire: false }, gap: 'shutDoor', glyph: { char: '+', drawing: 34, color: 'white' } },
  { key: 'openDoor', lets: { body: 'large', ...ALL } },
  { key: 'golden', lets: { body: false, sight: false, light: false, sound: -1, gas: false, water: false, fire: false } },
  { key: 'thorns', lets: { body: 'large', ...ALL }, gap: 'thornGap', glyph: { char: '^', drawing: 40, color: 'deep-green' } },
  { key: 'thornwall', lets: { body: 'large', ...ALL } },
  { key: 'rubble', lets: { body: 'tiny', sight: false, light: false, sound: true, gas: true, water: 'half', fire: false }, gap: 'rubbleGap', glyph: { char: ',', color: 'dim-white' } },
  { key: 'flooded', lets: { body: 'medium', sight: false, light: false, sound: -1, gas: false, water: true, fire: false }, gap: 'floodedGap', glyph: { char: '~', drawing: 'water', color: 'deep-blue' } },
  { key: 'secret', lets: { body: false, sight: false, light: false, sound: false, gas: true, water: false, fire: false }, gap: 'wall' },
  { key: 'fire', lets: { body: 'large', ...ALL }, gap: 'fireGap', glyph: { char: '^', drawing: 29, color: 'red' } },
  { key: 'great', lets: { body: false, sight: false, light: false, sound: false, gas: false, water: false, fire: false } },
]);

// What a passage lets through now: a line of its row's `lets`.
export const lets = (pass, what) => (KINDS.passages[pass?.kind] ?? KINDS.passages.open).lets?.[what];

// ---- the gap squares -------------------------------------------------------------------------------
const GAP = { walk: true, sight: false, corner: false, solid: true, lie: false, fly: false, bump: true, creature: false, passage: true, enter: true };
const words = T.fixture;
defineTerrain('shutDoor', {
  ...GAP, glyph: KINDS.passages.door.glyph,
  readout: (g, room, i) => plain('shutDoor', [words.door, passOfGap(room, i)?.locked ? T.state.locked : T.state.shut]),
});
defineTerrain('bars', { ...GAP, sight: true, glyph: KINDS.passages.barred.glyph, readout: () => plain('bars', [words.bars, T.state.shut]) });
defineTerrain('rubbleGap', { ...GAP, glyph: KINDS.passages.rubble.glyph, readout: () => plain('rubbleGap', [words.rubble]) });
defineTerrain('thornGap', { ...GAP, sight: true, bump: false, glyph: KINDS.passages.thorns.glyph, readout: () => plain('thornGap', [words.thornGap]) });
defineTerrain('floodedGap', { ...GAP, bump: false, glyph: KINDS.passages.flooded.glyph, readout: () => plain('floodedGap', [words.floodedGap]) });
defineTerrain('fireGap', { ...GAP, sight: true, bump: false, glyph: KINDS.passages.fire.glyph, readout: () => plain('fireGap', [words.fireGap]) });

// The side of a room a gap square is on, and its passage.
export function sideOfGap(room, i) {
  return DIRS.find((d) => idx(...gapOf(d)) === i) ?? null;
}
export const passOfGap = (room, i) => room.pass?.[sideOfGap(room, i)] ?? null;

// Both rooms' gap squares as the passage stands now. The golden door and the great door are the
// core's and the lords'; a gap already something else (a wall the loader left) is left.
export function setGap(level, pass) {
  const row = KINDS.passages[pass.kind];
  const t = pass.kind === 'door' && !pass.shut ? 'door' : row?.gap ?? 'door';
  for (const [place, side] of [[pass.a, pass.side], [pass.b, OPP[pass.side]]]) {
    const room = level.places[place];
    if (!room) continue;
    const i = idx(...gapOf(side));
    if (['golddoor', 'opendoor', 'greatDoor'].includes(room.t[i])) continue;
    if (room.t[i] !== t) setTerrain(room, i, t);
  }
}

// A passage's kind changed (a door opened, bars raised, rubble cleared): its gaps follow.
export function changePassage(level, pass, kind, ev) {
  pass.kind = kind;
  setGap(level, pass);
  if (ev) emit('environment.passage', level, pass, ev);
}

// A level as made: every passage's gaps as its kind stands; doors shut (a placer may say open).
on('levelBuilt', (g, level) => {
  for (const pass of level.passages) {
    if (pass.kind === 'door' && pass.shut === undefined) pass.shut = true;
    if (pass.kind === 'door' && !pass.shut) pass.kind = 'openDoor';
    const rooms = [level.places[pass.a], level.places[pass.b]];
    if (pass.kind === 'door' && rooms.some((r) => KINDS.rooms[r?.kind]?.sealed)) pass.seals = rooms.find((r) => KINDS.rooms[r?.kind]?.sealed).id;
    setGap(level, pass);
  }
});

// ---- placers: a passage's state, from a level file ---------------------------------------------
// { door: 'n', locked: true, key: 'kitchenKey', opens: 'inside' | 'both', open: true }: the door on
// that side of this room: locked (a thing of that key opens it), opened only from this room, open
// as the level begins.
definePlacer('door', (level, room, put) => {
  const pass = room.pass?.[put.door];
  if (!pass || pass.kind !== 'door') throw new Error(`level ${level.depth}: no door on side ${put.door} of place ${room.id}`);
  if (put.locked) pass.locked = true;
  if (put.key) pass.key = put.key;
  if (put.opens === 'inside') pass.opensFrom = room.id;
  if (put.open) pass.shut = false;
});
// { bars: 's' }: the bars on that side of this room are raised from this room only.
definePlacer('bars', (level, room, put) => {
  const pass = room.pass?.[put.bars];
  if (!pass || pass.kind !== 'barred') throw new Error(`level ${level.depth}: no bars on side ${put.bars} of place ${room.id}`);
  pass.raisesFrom = room.id;
});

// ---- walking into a shut door, bars, rubble ----------------------------------------------------
const sideFrom = ([dx, dy]) => DIRS.find((d) => STEP[d][0] === dx && STEP[d][1] === dy) ?? null;

// The door on side d of the room you are in: its page, with what you can do to it from here.
function openDoorPage(g, room, d, ev) {
  openEvent(g, { id: 'environment.door', title: T.title.door, passages: [], side: d }, ev);
}
const mayOpen = (g, room, pass) => !pass.opensFrom || pass.opensFrom === room.id;
const hasKey = (g, pass) => !!pass.key && g.items.some((it) => it.key === pass.key);

defineBump('shutDoor', (g, room, x, y, ev, dir) => {
  const d = sideFrom(dir);
  const pass = room.pass?.[d];
  if (!d || !pass) return;
  // locked with no key for it, or opened only from the other side: it does not give
  if ((pass.locked && !hasKey(g, pass)) || !mayOpen(g, room, pass)) {
    say(g, T.log.locked, 'plain');
    return;
  }
  openDoorPage(g, room, d, ev);
});
definePage('environment.door', {
  options: (g, e) => {
    const room = currentRoom(g);
    const pass = room.pass?.[e.side];
    if (!pass || pass.kind !== 'door') return [];
    if (pass.locked) return hasKey(g, pass) ? [{ label: T.choice.unlock, kind: 'action', run: 'environment.openDoor' }] : [];
    return mayOpen(g, room, pass) ? [{ label: T.choice.open, kind: 'action', run: 'environment.openDoor' }] : [];
  },
});
defineRun('environment.openDoor', (g, e, o, ev) => {
  g.event = null;
  const room = currentRoom(g);
  const pass = room.pass?.[e.side];
  if (!pass || pass.kind !== 'door') return;
  pass.locked = false;
  openDoor(g, levelOf(g, room), pass, ev);
  noise(g, { room: room.id, x: g.x, y: g.y, loud: CONFIG.environment.noise.soft }, ev);
  for (let k = 0; k < P().door; k++) if (endTurn(g, ev).died) return;
});

// A door opened (by hand, or burst by water or a blast): open from now on, until shut. A sealed
// room opened the first time breathes out its stale air (rule 43).
export function openDoor(g, level, pass, ev) {
  pass.shut = false;
  changePassage(level, pass, 'openDoor', ev);
  if (pass.seals != null) {
    const sealed = level.places[pass.seals];
    delete pass.seals;
    emit('environment.unsealed', g, level, sealed, ev);
  }
}

// Standing just inside an open door, you may shut it (December: the house of dream "shuts and opens
// from inside"). A door shut from inside that opens only from inside stays as it was made.
function doorBeside(g) {
  const room = currentRoom(g);
  return DIRS.find((d) => {
    const [ax, ay] = arrivalOf(d);
    return ax === g.x && ay === g.y && room.pass?.[d]?.kind === 'openDoor';
  }) ?? null;
}
defineAbility({
  id: 'environment.door',
  color: 'deep-blue', // open to the earth; its bad face tyranny: a way shut
  order: 65,
  offered: (g) => !!doorBeside(g),
  label: () => T.choice.shut,
  run: (g, ev) => {
    const room = currentRoom(g);
    const pass = room.pass[doorBeside(g)];
    pass.shut = true;
    changePassage(levelOf(g, room), pass, 'door', ev);
    say(g, T.log.shut, 'plain');
    endTurn(g, ev);
  },
});

// Bars: raised from the side the level names (either, where it names none), and then they stay up.
defineBump('bars', (g, room, x, y, ev, dir) => {
  const d = sideFrom(dir);
  if (!d || !room.pass?.[d]) return;
  openEvent(g, { id: 'environment.bars', title: T.title.bars, passages: [], side: d }, ev);
});
definePage('environment.bars', {
  options: (g, e) => {
    const room = currentRoom(g);
    const pass = room.pass?.[e.side];
    if (!pass || pass.kind !== 'barred') return [];
    return pass.raisesFrom == null || pass.raisesFrom === room.id ? [{ label: T.choice.raise, kind: 'action', run: 'environment.raise' }] : [];
  },
});
defineRun('environment.raise', (g, e, o, ev) => {
  g.event = null;
  const room = currentRoom(g);
  const pass = room.pass?.[e.side];
  if (!pass || pass.kind !== 'barred') return;
  for (let k = 0; k < P().bars; k++) if (endTurn(g, ev).died) return;
  changePassage(levelOf(g, room), pass, 'raised', ev);
  noise(g, { room: room.id, x: g.x, y: g.y, loud: CONFIG.environment.noise.loud }, ev);
  makeRoom(g, T.log.raised); // over what its turns said (two lines an action: wave A merge)
  say(g, T.log.raised, 'plain');
});

// Rubble: cleared by hand, or faster with a pickaxe in your hands.
export const pickaxeInHand = (g) => {
  const it = held(g);
  return !!it && (it.key === 'pickaxe' || KINDS.items[it.key]?.digs === true);
};
defineBump('rubbleGap', (g, room, x, y, ev, dir) => {
  const d = sideFrom(dir);
  if (!d || !room.pass?.[d]) return;
  openEvent(g, { id: 'environment.rubble', title: T.title.rubble, passages: [], side: d }, ev);
});
definePage('environment.rubble', {
  options: (g, e) => (currentRoom(g).pass?.[e.side]?.kind === 'rubble' ? [{ label: T.choice.clear, kind: 'action', run: 'environment.clear' }] : []),
});
defineRun('environment.clear', (g, e, o, ev) => {
  g.event = null;
  const room = currentRoom(g);
  const pass = room.pass?.[e.side];
  if (!pass || pass.kind !== 'rubble') return;
  const R = P().rubble;
  const turns = pickaxeInHand(g) ? R.pickaxe : R.turns;
  spend(g, g, R.energy, 'clear');
  for (let k = 0; k < turns; k++) {
    const t = endTurn(g, ev);
    if (t.died || g.event) return;
  }
  changePassage(levelOf(g, room), pass, 'open', ev);
  noise(g, { room: room.id, x: g.x, y: g.y, loud: CONFIG.environment.noise.loud }, ev);
  if (canSay(g, T.log.cleared)) say(g, T.log.cleared, 'plain');
});

// ---- your size at a passage ---------------------------------------------------------------------
// Carrying something large (not worn) you are large: a narrow passage will not have you (rule 16).
const LARGE = new Set(['large', 'extra large']);
on('size', (g, who) => {
  if (who !== g) return null;
  return g.items?.some((it) => atOf(it) !== 'worn' && LARGE.has(sizeOf(it.key))) ? 'large' : null;
});
// Turned back at a narrow passage for what you carry: said (review fixes).
on('tooBig', (g) => {
  const it = g.items?.find((t) => atOf(t) !== 'worn' && LARGE.has(sizeOf(t.key)));
  return it ? T.log.tooBig(nameOf(it)) : null;
});

// The room a passage leads to from `room`, on its level.
export const across = (level, room, d) => beyond(level, room, d);
