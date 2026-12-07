import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, act, view } from '../src/game.js';
import { randomActions, putToad } from './helpers.mjs';

test('same seed and same actions give the same views and events', () => {
  for (const seed of [1, 42, 9999]) {
    const actions = randomActions(seed + 5, 1500);
    const a = newGame({ seed });
    const b = newGame({ seed });
    assert.deepEqual(view(a), view(b));
    for (const action of actions) {
      assert.deepEqual(act(a, action), act(b, action));
      assert.deepEqual(view(a), view(b));
    }
  }
});

test('the same seed begins in bed the same way, on the song', () => {
  const a = newGame({ seed: 7, opening: true });
  const b = newGame({ seed: 7, opening: true });
  assert.deepEqual(view(a), view(b));
  assert.equal(view(a).event.id, 'waking');
});

test('different seeds give the same dungeon and different moment-to-moment play', () => {
  // the levels are made by hand (F2): a seed changes no level
  const dungeons = [1, 2, 3, 4, 5].map((seed) => JSON.stringify(newGame({ seed }).levels.map((l) => l.rooms.map((r) => r.t))));
  assert.equal(new Set(dungeons).size, 1, 'one dungeon for every seed');
  // what happens as you play does change: a toad beside you, the same waits, other bites
  const runs = [1, 2, 3, 4, 5].map((seed) => {
    const g = newGame({ seed });
    putToad(g, g.x + 1, g.y);
    for (let k = 0; k < 12; k++) act(g, { type: 'wait' });
    return JSON.stringify(g.log.map((l) => l.text));
  });
  assert.ok(new Set(runs).size > 1, 'seeds play differently');
});

test('newGame without a seed still works, and look defaults to paper', () => {
  const v = view(newGame());
  assert.equal(typeof v.seed, 'number');
  assert.equal(v.look, 'paper');
  assert.equal(view(newGame({ seed: 1, look: 'dark' })).look, 'dark');
});
