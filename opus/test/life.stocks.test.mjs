// Stocks (part 05 rule 1; F2): small things kept as counts under a room's ground, the built worms
// the first: how many helpings now, how many the ground holds, how many turns one takes to come
// back. Read through life's api; never drawn.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, act, view } from '../src/game.js';
import { CONFIG } from '../src/config.js';
import { PLACERS } from '../src/core/hooks.js';
import { stockAt, takeHelping, wormsIn, FOODS, defineFood } from '../src/sys/life/api.js';

test('a stock: stockAt and takeHelping; it comes back a helping every so many turns, up to what its ground holds', () => {
  const g = newGame({ seed: 3 });
  const room = g.levels[1].places[5];
  const worms = stockAt(room, 'worms');
  assert.deepEqual(worms, { kind: 'worms', on: 'grass', now: 4, holds: 4, every: 60, since: 0 });
  assert.equal(stockAt(room, 'snails'), null);
  assert.equal(stockAt(g.levels[1].places[4], 'worms'), null, 'only the worm ground keeps worms');
  assert.equal(wormsIn(room), 4);
  for (let k = 0; k < 4; k++) assert.equal(takeHelping(g, room, 'worms'), true);
  assert.equal(takeHelping(g, room, 'worms'), false, 'none left');
  assert.equal(wormsIn(room), 0);
  // on the level you are on, it comes back: from nothing after 60 turns, as built (the toad, which
  // would eat them, kept full; it is the level's life, and the level stays healthy with it)
  g.levels[1].places[5].animals[0].hungryAt = Infinity;
  for (let k = 0; k < 60; k++) act(g, { type: 'wait' });
  assert.equal(worms.now, 1);
  // a stock placed by a level file with its numbers left out takes its kind's
  const other = { stocks: [] };
  PLACERS.stock({ depth: 2 }, other, { stock: 'worms' });
  const W = CONFIG.life.stocks.worms;
  assert.deepEqual(other.stocks, [{ kind: 'worms', on: W.on, now: W.holds, holds: W.holds, every: W.every, since: 0 }], 'what a file leaves out is its kind\'s as a rule');
  assert.ok(view(g));
  // a level's whole: the points of the animals it is made with (part 05 rule 86)
  // level 1: the golden toad and the blue animal, medium; the hare, the bird and the blind animal,
  // small (its file, December 7); level 2: three rabbits, the urchin, two small toads, the thief
  assert.equal(g.levels[1].whole, 7);
  assert.equal(g.levels[2].whole, 7);
});

test('foods are a table any kind\'s day reads: the toad\'s three, and a new one defined from outside', () => {
  // the toad's three, and meat lying at home (a scavenger's)
  assert.deepEqual(Object.keys(FOODS).sort(), ['carcass', 'grass', 'worms', 'wormsLying']);
  for (const f of Object.values(FOODS)) {
    assert.ok(['fill', 'gorge'].includes(f.limit));
    for (const fn of ['here', 'at', 'take']) assert.equal(typeof f[fn], 'function');
  }
  defineFood('stocks.test', { limit: 'fill', here: () => false, at: () => [], take: () => {} });
  assert.throws(() => defineFood('worms', {}), /twice/);
});
