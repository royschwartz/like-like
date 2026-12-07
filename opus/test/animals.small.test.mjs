// The small things (wave B creatures; part 03 rule 1, part 04, part 05 rules 61 and 85): a light,
// cheap kind of animal kept as a patch with a count, hidden, acting on you by two or three rules, and
// found by searching, which is offered by the ground and never by what is hidden there.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, act, view } from '../src/game.js';
import { KINDS, PLACERS } from '../src/core/hooks.js';
import { goToLevel } from '../src/core/ways.js';
import { abilityIds } from '../src/core/abilities.js';
import { smallIn, onYou, groundAt } from '../src/sys/animals/api.js';
import { terrainGrid } from '../src/grid.js';

const game = (seed = 31) => {
  const g = newGame({ seed });
  g.event = null;
  return g;
};
const keep = (g) => {
  g.hp = g.maxHp;
  if (g.body) g.body.belly = 2;
};

test('every kind of small thing is a row: its colour, its ground, one rule', () => {
  const RULES = ['fasten', 'swarm', 'fleas', 'flies', 'nest', 'ants', 'web', 'glow', 'cling', 'hold', 'bite', 'stay'];
  const rows = Object.values(KINDS.small);
  assert.ok(rows.length >= 20, `${rows.length} kinds`);
  for (const r of rows) {
    assert.ok(RULES.includes(r.rule), `${r.key}.rule`);
    assert.ok(Array.isArray(r.on), `${r.key}.on`);
    assert.ok(typeof r.color === 'string', `${r.key}.color`);
  }
});

test('leeches in their water fasten on you that wade there; never drawn, never named by holding on the square', () => {
  const g = game();
  const room = g.levels[2].places[1]; // the falls: deep water in the middle
  const { idx } = terrainGrid(room.t);
  assert.equal(groundAt(room, idx(3, 2)), 'deepWater');
  room.stocks = []; // the falls' own fish and leeches out (level 2's file): these alone
  PLACERS.small(g.levels[2], room, { small: 'leeches', n: 3 });
  goToLevel(g, 2, 1, 3, 2);
  for (let k = 0; k < 80 && !onYou(g).length; k++) {
    keep(g);
    act(g, { type: 'wait' });
  }
  assert.ok(onYou(g).some((o) => o.kind === 'leeches'), 'one fastened');
  assert.ok(smallIn(room)[0].now < 3, 'from the patch');
  assert.ok(view(g).cells.every((c) => c.thing?.kind !== 'small'), 'never drawn');
});

test('the small things are daily life\'s stocks: one count a kind a room, on its ground or on one square', async () => {
  const { stockAt, livesAt } = await import('../src/sys/life/api.js');
  const g = game(32);
  const pool = g.levels[2].places[4];
  pool.stocks = []; // the pool's own fish, mosquitoes and flies out (level 2's file): these alone
  PLACERS.small(g.levels[2], pool, { small: 'hornets', at: [5, 5], n: 6 });
  PLACERS.small(g.levels[2], pool, { small: 'leeches', n: 2 });
  const nest = stockAt(pool, 'hornets');
  assert.equal(nest.now, 6);
  const { idx } = terrainGrid(pool.t);
  assert.ok(livesAt(pool, nest, idx(5, 5)) && !livesAt(pool, nest, idx(4, 4)), 'on its square alone');
  assert.equal(stockAt(pool, 'leeches').now, 2);
  assert.deepEqual(smallIn(pool).map((p) => p.kind).sort(), ['hornets', 'leeches']);
  // every kind's helping is a thing you can carry, alive, so a search can take it
  for (const row of Object.values(KINDS.small)) assert.ok(KINDS.items[row.item], `${row.key}: ${row.item}`);
});

test('a found small thing comes with you by the items\' rules: a scorpion turned up stings the hand', async () => {
  const { searchToLearn, stockAt } = await import('../src/sys/life/api.js');
  const g = game(33);
  const room = g.levels[2].places[4];
  PLACERS.small(g.levels[2], room, { small: 'scorpions', at: [2, 2], n: 2 });
  goToLevel(g, 2, 4, 2, 2);
  keep(g);
  const before = g.hp;
  const { emit } = await import('../src/core/hooks.js');
  emit('life.found', g, 'scorpions', room, terrainGrid(room.t).idx(2, 2), []);
  assert.ok(stockAt(room, 'scorpions').found, 'known to be there');
  assert.ok(g.hp < before || g.body?.conditions?.poisoned, 'stung');
  assert.equal(typeof searchToLearn, 'function');
});
