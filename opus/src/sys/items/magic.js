// The magic weapons (part 07 rules 28, 81 to 85; join rulings 2): eleven, one of each colour, the
// same in every game; only they harm a lord (Roy, December 6). Each has its colour's element and
// that element's power: one small thing more that each blow that lands does (rule 81, which is
// part 04's rule 44), written as effects in the one form (spec 5.4) and applied through body's
// `apply`, so a line or a condition not yet defined (bleeding, blind, confused, poisoned, cold,
// festering: body's and the creatures' to define) does nothing until it is, and then works with no
// change here. What this system does itself: the struck held through its next turn (light green;
// light blue's lost turn, read the same way), thrown back a square (deep blue), one more harm
// (red). What a power does where it lands (lighting what burns, drying a square, killing small
// life, rotting the dead, chilling water) is said to the `items.power` hook, for environment and
// matter.
//
// Against a lord (rule 82, part 06's rule 58, join ruling 2): its bane's weapon does double; its
// own colour's or its kin's half, rounded down, never less than 1; any other plain; the element
// not counted. A blow that lands on a lord wears the weapon a step one time in five; broken, its
// power is gone for good (rule 84). The lords are wave B's: they call `againstLord`, `lordHarm`
// and `wearOnLord` from this system's api.

import { CONFIG } from '../../config.js';
import { float } from '../../rng.js';
import { emit } from '../../core/hooks.js';
import { rngOf } from '../../core/state.js';
import { terrainGrid } from '../../grid.js';
import { mayStand } from '../../core/world.js';
import { apply, harm, strength } from '../body/api.js';
import { rowOf } from './carry.js';
import { gone, wearStep } from './condition.js';
import { holdAnimal } from './traps.js';

// Each colour's power: `chance` that it comes on a blow that lands (1: every one), its `effects`
// on the struck in the one form, and what this system does itself (`hold`: turns held; `push`:
// thrown back a square; `more`: one more harm of a kind).
export const POWERS = {
  red: { element: 'fire', chance: 1, more: { much: 1, kind: 'burning' }, place: 'burns' },
  flesh: { element: 'blood', chance: 1, effects: [{ line: 'bleeding', does: 'sets', long: 'healed', source: 'magic.flesh' }], place: 'blood' },
  'deep-green': { element: 'sleep', chance: 1, effects: [{ line: 'energy', does: 'takes', much: 1 }] },
  'light-green': { element: 'thorn', chance: 1 / 3, hold: 1, place: 'thorns' },
  'light-yellow': { element: 'light', chance: 1 / 4, effects: [{ line: 'blind', does: 'sets', long: { dose: 2 }, source: 'magic.light-yellow' }], place: 'dries' },
  'deep-yellow': { element: 'madness', chance: 1 / 4, effects: [{ line: 'confused', does: 'sets', long: { dose: 3 }, source: 'magic.deep-yellow' }] },
  'deep-blue': { element: 'weight', chance: 1 / 3, push: 1 },
  'light-blue': { element: 'lightning', chance: 1 / 4, hold: 1, place: 'lightning' },
  violet: { element: 'venom', chance: 1, effects: [{ line: 'poisoned', does: 'sets', much: 'slight', long: { dose: 100 }, source: 'magic.violet' }], place: 'venom' },
  black: { element: 'rot', chance: 1, effects: [{ line: 'festering', does: 'sets', long: 'healed', source: 'magic.black' }], place: 'rot' },
  white: { element: 'frost', chance: 1, effects: [{ line: 'cold', does: 'sets', long: { dose: 100 }, source: 'magic.white' }], place: 'frost' },
};

// The bane of each colour: the colour of the weapon that undoes it (part 04's rule 5, part 07's
// table B), and each colour's kin (the other shade: the two blues, yellows and greens, red with
// flesh).
export const BANE = {
  'light-blue': 'red', 'light-green': 'white', red: 'light-blue', 'deep-yellow': 'deep-blue', flesh: 'violet',
  white: 'black', 'light-yellow': 'deep-green', black: 'light-green', 'deep-blue': 'deep-yellow',
  'deep-green': 'light-yellow', violet: 'flesh',
};
export const KIN = {
  'light-blue': 'deep-blue', 'deep-blue': 'light-blue', 'light-yellow': 'deep-yellow', 'deep-yellow': 'light-yellow',
  'light-green': 'deep-green', 'deep-green': 'light-green', red: 'flesh', flesh: 'red',
};

// The magic of a thing: { color, ordinary } from its row, or null (an ordinary thing, or one whose
// power is gone).
export const magicOf = (it) => (it && !gone(it) ? rowOf(it.key)?.magic ?? null : null);
export const isMagic = (it) => !!magicOf(it);

// How a magic weapon's blow counts against a lord of `lordColor` (and the colours it resists, if
// part 06 gives them): 2 its bane, 0.5 its own colour or its kin's, 1 any other; 0 an ordinary
// weapon (rule 28).
export function againstLord(it, lordColor, resists = null) {
  const m = magicOf(it);
  if (!m) return 0;
  if (BANE[lordColor] === m.color) return CONFIG.items.magic.bane;
  const own = resists ?? [lordColor, KIN[lordColor]].filter(Boolean);
  if (own.includes(m.color)) return CONFIG.items.magic.own;
  return 1;
}
// The harm a blow of `it` does a lord: its blow at your strength, as worn, by againstLord; half
// rounded down but never less than 1; nothing for an ordinary weapon.
export function lordHarm(g, it, lordColor, resists = null) {
  const k = againstLord(it, lordColor, resists);
  if (!k) return 0;
  const per = (rowOf(it.key).blow?.per ?? 0.1) * CONFIG.items.wears.damage[it.ruin ?? 0];
  const blow = Math.max(1, Math.round(strength(g) * per));
  return Math.max(1, Math.floor(blow * k));
}
// A blow that landed on a lord wears the weapon a step one time in five (rule 84).
export function wearOnLord(g, it) {
  if (!isMagic(it)) return false;
  if (float(rngOf(g, 'items.magic')) >= CONFIG.items.magic.lordWear) return false;
  return wearStep(g, it, 1, false);
}

// A blow of magic weapon `it` has landed on `animal` (alive or not) in `room`: its power, by
// chance where it has one. The first time a colour's power is seen it is kept as known
// (g.sys.items.powers), for divination and the record (parts 02, 04).
export function landPower(g, it, room, animal, ev = []) {
  const m = magicOf(it);
  if (!m) return null;
  const P = POWERS[m.color];
  if (!P) return null;
  if (P.chance < 1 && float(rngOf(g, 'items.magic')) >= P.chance) return null;
  ((g.sys.items ??= {}).powers ??= {})[m.color] = true;
  emit('items.power', g, { color: m.color, element: P.element, place: P.place ?? null, room, x: animal?.x, y: animal?.y, animal }, ev);
  if (!animal || animal.hp <= 0) return P;
  for (const e of P.effects ?? []) apply(g, animal, e, { ev, by: g });
  if (P.more) harm(g, animal, { much: P.more.much, kind: P.more.kind, by: g }, ev);
  if (P.hold && animal.hp > 0) holdAnimal(g, animal, P.hold);
  if (P.push && animal.hp > 0) pushBack(g, room, animal, ev);
  return P;
}

// Thrown back a square, straight away from you; into a wall, 1 harm more (rule 81, deep blue).
function pushBack(g, room, a, ev) {
  const [dx, dy] = [Math.sign(a.x - g.x), Math.sign(a.y - g.y)];
  const [x, y] = [a.x + dx, a.y + dy];
  const { size } = terrainGrid(room.t);
  if (x >= 0 && y >= 0 && x < size && y < size && mayStand(g, room, x, y, a)) {
    [a.x, a.y] = [x, y];
    ev.push({ type: 'pushed', x, y });
  } else harm(g, a, { much: 1, kind: 'blunt', by: g }, ev);
}
