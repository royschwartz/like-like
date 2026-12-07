// What small things make, which is seen (part 05 rule 85, table 3.4): the hive, the hornets' nest
// and the ant heap, fixtures on one square each. The bees, hornets and ants themselves are hidden.
//
// The hive (`X` in the level pictures; or arisen from a grazer's carcass killed without blood):
// walked into, its page, `> take honey` while it has some. It holds 8 helpings in all, a helping
// back every 60 turns with flowers in its room or the next, a quarter as fast without, on a healthy
// level. Taken with no smoke (a lit torch in your hand, fire in the room), the bees sting the hand
// that takes it: 1 hp.
//
// The hornets' nest (arisen from a hunter's carcass left whole): it stays where it is. Whatever comes
// within one square takes 1 hp six turns in ten, unless smoke keeps them off. Its room is fouled for
// the animals (habitat.js).
//
// The ant heap (`I`): every 20 turns the ants carry off a thing of food left lying in its room or
// the next (food gone from the floor is the sign of them); dug (3 turns), the heap gives back a
// quarter of what they took.

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { chebyshev } from '../../path.js';
import { chance } from '../../rng.js';
import { defineBump, defineKinds, definePage, defineRun, on } from '../../core/hooks.js';
import { rngOf } from '../../core/state.js';
import { say, canSay, makeRoom } from '../../core/log.js';
import { currentRoom, fxAt, DIRS } from '../../core/world.js';
import { readout, one } from '../../core/observe.js';
import { openEvent } from '../../core/pages.js';
import { canCarry, gain, layDown, looseIn, heldTorch, nameOf } from '../items/api.js';
import { harm } from '../body/api.js';
import { job } from './clock.js';
import { isHealthy } from './health.js';
import { foodOf } from './food.js';
import { quietTurns } from './busy.js';

const FIXTURE = { walk: false, sight: true, corner: true, solid: false, lie: false, fly: false, bump: true, creature: false, meet: true, fixture: true };
const H = () => CONFIG.life.hive;

// Holding on one: "hive, humming", the ground it stands on after (part 05 3.8).
const humming = (key) => (g, room, i) => {
  const fx = room.fx?.[i];
  const ground = fx?.under ? groundWordUnder(room, i, fx.under) : null;
  return one(key, readout(`readout.${key}`, [TEXT.life.fixture[key], key === 'antHeap' ? null : TEXT.life.humming, ground]));
};
// The word for the ground a fixture stands on, as the square would read with it gone: grass or dirt
// (plain tile in a built room); else none.
function groundWordUnder(room, i, under) {
  const w = TEXT.readout.ground;
  if (under === 'grass') return w.grass;
  if (under === 'floor') return room.style === 'tiled' ? w.plainTile : w.floor;
  return null;
}

defineKinds('terrain', [
  { key: 'hive', ...FIXTURE, glyph: { char: '#', color: 'light-yellow' }, readout: humming('hive'), fx: { honey: 2, left: 6, since: 0 } },
  { key: 'nest', ...FIXTURE, glyph: { char: '#', color: 'red' }, readout: humming('nest'), fx: {} },
  { key: 'antHeap', ...FIXTURE, glyph: { char: ':', color: 'deep-blue' }, readout: humming('antHeap'), fx: { took: [] } },
]);

// Smoke keeps the fliers off: a lit torch in your hand, or fire in the room (part 05 rule 62).
export const smoky = (g, room = currentRoom(g)) => !!heldTorch(g)?.lit || Object.values(room.fire ?? {}).some((n) => n > 0);

// ---- the hive -----------------------------------------------------------------------------------

const atOf = (e) => e?.at ?? null;
const hiveOf = (g, e) => (atOf(e) ? fxAt(currentRoom(g), e.at.x, e.at.y) : null);

defineBump('hive', (g, room, x, y, ev) => openEvent(g, { id: 'hive', title: TEXT.life.fixture.hive, passages: [], at: { x, y } }, ev));
definePage('hive', {
  options: (g, e) => ((hiveOf(g, e)?.honey ?? 0) >= 1 ? [{ label: TEXT.life.choice.takeHoney, kind: 'action', run: 'life.takeHoney' }] : []),
});
defineRun('life.takeHoney', (g, e, o, ev) => {
  const hive = hiveOf(g, e);
  if (!hive || !(hive.honey >= 1)) return say(g, TEXT.life.log.noHoney, 'plain');
  if (!canCarry(g, 'honey')) return say(g, TEXT.items.log.handsFull, 'plain');
  hive.honey -= 1;
  g.event = null;
  gain(g, { key: 'honey' }, TEXT.life.log.takeHoney, 'good');
  // with no smoke, the bees sting the hand that takes it
  if (!smoky(g)) {
    if (canSay(g, TEXT.life.log.beesSting)) say(g, TEXT.life.log.beesSting, 'bad');
    harm(g, g, { much: H().sting, kind: 'sharp', by: 'world' }, ev);
  }
  ev.push({ type: 'honey' });
});

// Flowers in the room or the next (part 04 3.2's flowering plants grow in gardens): a hook may say
// more (matter's plants, `life.flowers`, `(g, room) => true`).
const FLOWERS = new Set(['gardenPlants']);
function flowersNear(g, level, room) {
  const near = [room, ...DIRS.map((d) => room.nb[d]).filter((n) => n != null).map((n) => level.places[n])];
  return near.some((r) => r && r.t.some((t) => FLOWERS.has(t)));
}

// Its honey comes back on a healthy level, a helping at a time, until it has given all it has.
job('hives', (g, level, turns) => {
  if (!isHealthy(g, level)) return;
  for (const room of level.rooms) {
    for (const fx of Object.values(room.fx ?? {})) {
      if (fx.kind !== 'hive' || !(fx.left > 0)) continue;
      fx.since = (fx.since ?? 0) + turns;
      const every = H().every * (flowersNear(g, level, room) ? 1 : H().noFlowers);
      while (fx.since >= every && fx.left > 0) {
        fx.since -= every;
        fx.honey = (fx.honey ?? 0) + 1;
        fx.left--;
      }
    }
  }
}, { order: 60 });

// ---- the hornets' nest ---------------------------------------------------------------------------

defineBump('nest', (g, room, x, y, ev) => openEvent(g, { id: 'nest', title: TEXT.life.fixture.nest, passages: [], at: { x, y } }, ev));
definePage('nest', {});

// You within one square of a nest, with no smoke: stung, six turns in ten.
on('turn.you', (g, ev, t) => {
  if (t.died) return;
  const room = currentRoom(g);
  const nests = Object.values(room.fx ?? {}).filter((fx) => fx.kind === 'nest' && chebyshev(fx.x, fx.y, g.x, g.y) <= 1);
  if (!nests.length || smoky(g, room)) return;
  const N = CONFIG.life.hornets;
  if (!chance(rngOf(g, 'life.hornets'), N.chance)) return;
  if (canSay(g, TEXT.life.log.hornetsSting)) say(g, TEXT.life.log.hornetsSting, 'bad');
  harm(g, g, { much: N.harm, kind: 'sharp', by: 'world' }, ev);
}, { order: 30 });

// ---- the ant heap --------------------------------------------------------------------------------

defineBump('antHeap', (g, room, x, y, ev) => openEvent(g, { id: 'antHeap', title: TEXT.life.fixture.antHeap, passages: [], at: { x, y } }, ev));
definePage('antHeap', {
  options: (g, e) => ((hiveOf(g, e)?.took?.length ?? 0) ? [{ label: TEXT.life.choice.digHeap, kind: 'action', run: 'life.digHeap' }] : []),
});
// Dug: a quarter of what they took, at least one thing, at your feet or in your hands.
defineRun('life.digHeap', (g, e, o, ev) => {
  const heap = hiveOf(g, e);
  if (!heap?.took?.length) return;
  g.event = null;
  if (!quietTurns(g, CONFIG.life.ants.dig, TEXT.life.log.digStopped, ev)) return;
  const n = Math.max(1, Math.floor(heap.took.length * CONFIG.life.ants.back));
  const back = heap.took.splice(0, n);
  heap.took = [];
  makeRoom(g, TEXT.life.log.digHeap);
  say(g, TEXT.life.log.digHeap, 'plain');
  // what comes back is said only if it fits (two lines an action)
  for (const it of back) {
    if (canCarry(g, it.key) && canSay(g, TEXT.items.log.take(nameOf(it)))) gain(g, it, TEXT.items.log.take(nameOf(it)));
    else layDown(currentRoom(g), it, g.x, g.y);
  }
});

// Every so often, the ants carry off a thing of food lying in the heap's room or the next, the
// smallest first, into the heap.
job('ants', (g, level, turns) => {
  for (const room of level.rooms) {
    for (const heap of Object.values(room.fx ?? {})) {
      if (heap.kind !== 'antHeap') continue;
      heap.since = (heap.since ?? 0) + turns;
      if (heap.since < CONFIG.life.ants.every) continue;
      heap.since = 0;
      const near = [room, ...DIRS.map((d) => room.nb[d]).filter((n) => n != null).map((n) => level.places[n])].filter(Boolean);
      const food = near.flatMap((r) => looseIn(r).filter((it) => foodOf(it.key)).map((it) => ({ r, it })));
      if (!food.length) continue;
      food.sort((a, b) => (foodOf(a.it.key).meals ?? 1) - (foodOf(b.it.key).meals ?? 1));
      const { r, it } = food[0];
      looseIn(r).splice(looseIn(r).indexOf(it), 1);
      const { x, y, ...kept } = it;
      (heap.took ??= []).push(kept);
    }
  }
}, { order: 65 });

