// The machines and the table as fixtures (ARCHITECTURE.md 3.3, F2.5), and things laid in a level
// by its file. Stubs until wave A items makes them work: each stands on its square, is walked into
// (its page, titled with its name, with nothing on it yet), and says its plain name when held. A
// refrigerator, a squeezer and a healing machine may hold a battery, as data, `fx.battery =
// { charges } | null`, read through batteryOf and spent through drawCharge.
//
// Their glyphs are characters of the font until his drawings are cut (join section 6: the
// refrigerator 11, the squeezer 15 under 16, the healing machine 41; the table has none), in chalk
// and steel. The characters are Claude's.

import { TEXT } from '../../text.js';
import { KINDS, defineBump, defineKinds, definePage, definePlacer } from '../../core/hooks.js';
import { readout, one } from '../../core/observe.js';
import { openEvent } from '../../core/pages.js';
import { fxAt } from '../../core/world.js';
import { layDown } from './ground.js';

const STUB = { walk: false, sight: true, corner: true, solid: false, lie: false, fly: false, bump: true, creature: false, meet: true, fixture: true };
const named = (key) => () => one(key, readout(`readout.${key}`, [TEXT.items.fixture[key]]));

// tall: the refrigerator blocks sight and light, as the closet does
const FIXTURES = [
  ['refrigerator', { sight: false, glyph: { char: 'F', drawing: 11, ink: 'chalk' }, fx: { items: [], battery: null } }],
  ['table', { glyph: { char: 'T', ink: 'wood' }, fx: {} }],
  ['squeezer', { glyph: { char: 'S', drawing: 15, ink: 'steel' }, fx: { items: [], battery: null } }],
  ['healingMachine', { glyph: { char: 'H', drawing: 41, ink: 'chalk' }, fx: { battery: null } }],
];
for (const [key, spec] of FIXTURES) {
  defineKinds('terrain', [{ key, ...STUB, readout: named(key), ...spec }]);
  // walked into: its page, its name for its title, nothing on it yet; no turn
  defineBump(key, (g, room, x, y, ev) => openEvent(g, { id: 'fixture', title: TEXT.items.fixture[key], passages: [], at: { x, y } }, ev));
}
definePage('fixture', {});

// The battery in a fixture on square i of a room: { charges }, or null.
export const batteryOf = (room, i) => room.fx?.[i]?.battery ?? null;

// Spend n charges of the battery in a fixture: true if it had them.
export function drawCharge(g, room, i, n = 1) {
  const b = batteryOf(room, i);
  if (!b || b.charges < n) return false;
  b.charges -= n;
  return true;
}

// { thing: 'dagger', at: [x, y] | in: [x, y], ...its fields }: a thing lying on the ground (clothing
// piles, anything else its own square, as anything laid down), or inside the fixture on that square.
definePlacer('thing', (level, room, put) => {
  const { thing, at, in: inside, ...fields } = put;
  if (!KINDS.items[thing]) throw new Error(`level ${level.depth}: no kind of thing "${thing}"`);
  const it = { key: thing, ...structuredClone(fields) };
  if (inside) {
    const fx = fxAt(room, inside[0], inside[1]);
    if (!fx || !Array.isArray(fx.items)) throw new Error(`level ${level.depth}: nothing at ${inside} to hold a ${thing}`);
    fx.items.push(it);
  } else layDown(room, it, at[0], at[1]);
});
