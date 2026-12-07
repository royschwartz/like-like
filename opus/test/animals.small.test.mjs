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
  PLACERS.small(g.levels[2], room, { small: 'leeches', n: 3 });
  goToLevel(g, 2, 1, 3, 2);
  for (let k = 0; k < 80 && !onYou(g).length; k++) {
    keep(g);
    act(g, { type: 'wait' });
  }
  assert.ok(onYou(g).some((o) => o.kind === 'leeches'), 'one fastened');
  assert.ok(smallIn(room)[0].n < 3, 'from the patch');
  assert.ok(view(g).cells.every((c) => c.thing?.kind !== 'small'), 'never drawn');
});

test('search is offered by the ground, once for each ground of a room, whether or not anything is there; it finds what is', () => {
  const g = game(32);
  const room = g.levels[2].places[1];
  goToLevel(g, 2, 1, 3, 2);
  assert.ok(abilityIds(g).includes('animals.search'), 'offered in the water, though nothing is placed there');
  act(g, { type: 'ability', id: 'animals.search' });
  assert.ok(!abilityIds(g).includes('animals.search'), 'not again on this ground of this room');
  // a patch on the square beside you, in another room's water: found by searching
  const pool = g.levels[2].places[4];
  PLACERS.small(g.levels[2], pool, { small: 'nakedSnails', at: [1, 1], n: 2 });
  goToLevel(g, 2, 4, 2, 2);
  const here = groundAt(pool, terrainGrid(pool.t).idx(2, 2));
  if (here !== 'floor' && here !== 'grass') {
    act(g, { type: 'ability', id: 'animals.search' });
    assert.ok(smallIn(pool)[0].found, 'found');
  }
});
