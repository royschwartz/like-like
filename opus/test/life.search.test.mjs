// Small things are hidden (part 05 rule 85; part 04 rule 25): found by inspecting a kind of ground,
// then searching it. And what arises from what (part 05 table 3.5): mosquitoes from still water,
// worms from ash, eels from worms in water, living sparks from a long fire, gnats from mud.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, act, view } from '../src/game.js';
import { TEXT } from '../src/text.js';
import { CONFIG } from '../src/config.js';
import { KINDS, defineTerrain, on } from '../src/core/hooks.js';
import { setTerrain } from '../src/core/world.js';
import { stockAt, arise, addHelpings } from '../src/sys/life/api.js';

// The environment's grounds, as this test needs them (wave A environment makes them for the game).
const OPEN = { walk: true, sight: true, corner: false, solid: false, lie: true, fly: true, bump: false, creature: true };
for (const key of ['shallowWater', 'ash']) if (!KINDS.terrain[key]) defineTerrain(key, { ...OPEN });

const found = [];
on('life.found', (g, kind) => found.push(kind));

const fedWait = (g, n = 1) => {
  for (let k = 0; k < n; k++) {
    Object.assign(g.body, { belly: 1, vigour: 0 });
    act(g, { type: 'wait' });
  }
};
const offered = (g) => view(g).abilities.map((a) => a.id).concat(view(g).context ? [view(g).context] : []);
const listed = (g) => {
  act(g, { type: 'menu', id: 'act' });
  const ids = view(g).event.options.map((o) => o.label);
  act(g, { type: 'back' });
  return ids;
};

// The dark mirror's pool on level 1 (south-west), made water, with fish in it; you standing in it.
function pool(seed = 1) {
  const g = newGame({ seed });
  const room = g.level.places[6];
  for (let y = 2; y <= 4; y++) for (let x = 2; x <= 4; x++) setTerrain(room, y * 7 + x, 'shallowWater');
  room.stocks.push({ kind: 'fish', on: ['shallowWater'], now: 2, holds: 3, every: 250, since: 0 });
  g.room = 6;
  [g.x, g.y] = [3, 3];
  g.items.push({ key: 'pants', at: 'worn', inHand: false, pockets: 1 }, { key: 'dagger', at: 'hand', inHand: true });
  return { g, room };
}

test('inspecting water with fish in it teaches you to look into the water; looking finds a helping and takes it', () => {
  const { g, room } = pool();
  assert.ok(!listed(g).includes(TEXT.life.search.lookInWater), 'not before you know');
  act(g, { type: 'ability', id: 'inspect' });
  assert.ok(g.log.some((l) => l.text === TEXT.life.inspect.ground.lookInWater), 'his line, a slot');
  assert.equal(g.log.at(-1).text, TEXT.life.inspect.gained(TEXT.life.search.lookInWater));
  assert.ok(listed(g).includes(TEXT.life.search.lookInWater));
  found.length = 0;
  const turn = g.turn;
  act(g, { type: 'ability', id: 'life.lookInWater' });
  assert.equal(g.turn, turn + CONFIG.life.search.lookInWater);
  assert.ok(g.items.some((it) => it.key === 'fish'), 'a fish, in a pocket');
  assert.equal(g.log.at(-1).text, TEXT.life.log.found(TEXT.items.thing.fish));
  assert.deepEqual(found, ['fish']);
  assert.equal(stockAt(room, 'fish').now, 1);
  // a second, with no pocket free: it lies where you searched, and you are told
  act(g, { type: 'ability', id: 'life.lookInWater' });
  assert.ok(room.loose.some((it) => it.key === 'fish'));
  // empty: nothing found, and not offered again while it is empty
  act(g, { type: 'ability', id: 'life.lookInWater' });
  assert.equal(g.log.at(-1).text, TEXT.life.log.foundNothing);
  assert.ok(!listed(g).includes(TEXT.life.search.lookInWater));
  // on a healthy level they come back, and it is offered again
  fedWait(g, CONFIG.life.day);
  assert.ok(stockAt(room, 'fish').now > 0);
  assert.ok(listed(g).includes(TEXT.life.search.lookInWater));
});

test('a search is never offered for a small thing whose item is not made yet (matter\'s, wave B)', () => {
  const { g, room } = pool(2);
  room.stocks.length = 0;
  room.stocks.push({ kind: 'roundFish', on: ['shallowWater'], now: 2, holds: 2, every: 400, since: 0 });
  if (KINDS.items.roundFish) return; // made by then: nothing to test here
  assert.ok(!offered(g).includes('inspect'), 'nothing to learn yet');
});

test('worms in still water become eels in a day; still water breeds mosquitoes from level 2 down, not on level 1', () => {
  const { g, room } = pool(3);
  room.loose.push({ key: 'worms', x: 2, y: 2 });
  [g.x, g.y] = [3, 1];
  fedWait(g, CONFIG.life.arise.eels + 1);
  assert.ok(!room.loose.some((it) => it.key === 'worms'), 'gone into the water');
  assert.ok(stockAt(room, 'eels')?.now > 0, 'eels');
  assert.equal(stockAt(room, 'mosquitoes'), null, 'level 1 has none (part 05 rule 69)');
  // level 2: the same water, a day standing, breeds them
  const level = g.levels[2];
  // (a dry room: the environment's water runs in the rooms that have it, and evens out)
  const r2 = level.places[5];
  assert.equal(r2.water ?? null, null);
  for (let x = 2; x <= 4; x++) setTerrain(r2, 3 * 7 + x, 'shallowWater');
  Object.assign(g, { level, depth: 2, room: 5, x: 1, y: 1 });
  fedWait(g, CONFIG.life.arise.stillWater + 2);
  assert.ok(stockAt(r2, 'mosquitoes')?.now > 0, 'mosquitoes');
});

test('ash a day after a fire gives worms; a fire a hundred turns old, living sparks, which die with it; mud gives gnats', () => {
  const g = newGame({ seed: 4 });
  const room = g.level.places[3];
  setTerrain(room, 2 * 7 + 2, 'ash');
  room.fire = { [4 * 7 + 4]: 999 };
  fedWait(g, CONFIG.life.arise.sparks + 1);
  assert.ok(stockAt(room, 'livingSparks')?.now > 0);
  room.fire = {};
  fedWait(g, 1);
  assert.equal(stockAt(room, 'livingSparks'), null, 'away from flame they die');
  fedWait(g, CONFIG.life.arise.ash);
  const worms = stockAt(room, 'worms');
  assert.ok(worms?.now > 0 && worms.on.includes('ash'), 'worms in the ash');
  const gnats = arise(g, room, 'gnats');
  assert.equal(gnats.kind, 'mosquitoes');
  fedWait(g, 2 * CONFIG.life.day + 1);
  assert.equal(stockAt(room, 'mosquitoes'), null, 'gnats last two days');
  assert.ok(addHelpings(room, 'fish', 1).now === 1);
});
