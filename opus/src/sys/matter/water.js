// Water that holds an essence (part 04 rules 22 and 3.2's fountain). A pool a dose was poured into
// is tainted 200 turns (running water 50; deep blue lies on the bottom three times as long):
// whatever is in it takes its weight on entering and every 20 turns; drinking from it is one dose;
// a vessel filled from it holds one dose, a step weaker. The fountain's three spouts, the same in
// every game: the first runs flesh, plain; the second black, plain; the third lunaria's water,
// which turns a dose held under it into its sibling (lunaria at its full). A drink from a spout is
// a dose, and a vessel filled at one holds one. Claude's, provisional.

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { defineAbility, on } from '../../core/hooks.js';
import { say } from '../../core/log.js';
import { endTurn } from '../../core/turn.js';
import { currentRoom, around } from '../../core/world.js';
import { everything, isVessel } from '../items/api.js';
import { waterAt } from '../environment/api.js';
import { idx, ms } from './state.js';
import { dose } from './dose.js';
import { essenceLiquid, isEssence, mix } from './potions.js';
import { weaker } from './colours.js';
import { learn } from './record.js';

const C = () => CONFIG.matter;
const T = () => TEXT.matter;

// The fountain's spout on square i of a room, by its picture's character (1, 2, 3), or null.
export function spoutOf(room, i) {
  if (room?.t?.[i] !== 'spout') return null;
  const ch = room.picture?.[Math.floor(i / 7)]?.[i % 7];
  return { 1: { color: 'flesh', strength: 'plain' }, 2: { color: 'black', strength: 'plain' }, 3: { lun: 'full' } }[ch] ?? null;
}
// The essence in the water on square i: a spout's, or the room's taint where it is water.
export function waterEssence(g, room, i) {
  const s = spoutOf(room, i);
  if (s) return s;
  const w = room.sys?.matter?.water;
  if (!w || waterAt(room, i) === 'dry') return null;
  return { color: w.color, strength: w.strength };
}
// The water on or beside you that holds an essence: { i, essence } or null.
function waterNear(g) {
  const room = currentRoom(g);
  for (const c of [{ x: g.x, y: g.y }, ...around(room, g.x, g.y)]) {
    const i = idx(c.x, c.y);
    const e = waterEssence(g, room, i);
    if (e) return { i, e };
  }
  return null;
}

// > drink, from the water on or beside you that holds something.
defineAbility({
  id: 'matter.drink',
  color: 'white', // clean, cold: water (wait has light blue)
  order: 78,
  offered: (g) => !!g.level && !!waterNear(g) && !(ms(g).drankAt === g.turn),
  label: () => T().ability.drink,
  run: (g, ev) => {
    const w = waterNear(g);
    if (!w) return;
    say(g, T().log.drinks, 'plain');
    ms(g).drankAt = g.turn;
    if (w.e.color) dose(g, g, { color: w.e.color, strength: w.e.strength }, ev);
    endTurn(g, ev);
  },
});

// A vessel filled from water that holds an essence takes it: from a pool a step weaker, from a
// spout as it runs. (The items fill a vessel with a new record of the water's; this reads each new
// record once, after the action.)
const SEEN = new WeakSet();
on('afterAct', (g, a, ev) => {
  if (!g.level) return;
  const room = currentRoom(g);
  const near = waterNear(g);
  for (const it of everything(g)) {
    const l = it.liquid;
    if (!isVessel(it.key) || !l || isEssence(l) || SEEN.has(l) || l.gas) continue;
    SEEN.add(l);
    if (!near) continue;
    const e = near.e;
    const spout = !!spoutOf(room, near.i);
    if (e.lun) {
      it.liquid = essenceLiquid('white', 'plain', l.doses, false, 'full');
      continue;
    }
    const strength = spout ? e.strength : weaker(e.strength);
    if (!strength) continue;
    it.liquid = mix(g, { what: l.what, color: l.color, doses: Math.max(0, l.doses - 1) }, essenceLiquid(e.color, strength, 1), ev);
  }
});

// Whatever is in tainted water takes its weight on entering and every 20 turns (rule 22).
on('stepped', (g, room, x, y, ev) => {
  const i = idx(x, y);
  const e = room.sys?.matter?.water && waterEssence(g, room, i);
  if (e?.color && !spoutOf(room, i)) {
    ms(g).inWaterSince = g.turn;
    dose(g, g, { color: e.color, strength: e.strength }, ev);
    learn(g, 'colour', e.color, 'place', e.color, ev);
  }
});
on('turn.world', (g, ev, t) => {
  if (!g.level || t.clock % C().pool.every !== 0) return;
  for (const room of g.level.rooms) {
    const w = room.sys?.matter?.water;
    if (!w) continue;
    for (const a of room.animals ?? []) if (waterAt(room, idx(a.x, a.y)) !== 'dry') dose(g, a, { color: w.color, strength: w.strength }, ev);
    if (room === currentRoom(g) && waterAt(room, idx(g.x, g.y)) !== 'dry') dose(g, g, { color: w.color, strength: w.strength }, ev);
  }
});

