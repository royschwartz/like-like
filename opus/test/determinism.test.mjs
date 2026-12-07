import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, act, view } from '../src/game.js';
import { randomActions } from './helpers.mjs';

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

test('different seeds give different games', () => {
  // (F2 makes the levels by hand: then seeds change only moment-to-moment play)
  const games = [1, 2, 3, 4, 5].map((seed) => JSON.stringify(newGame({ seed }).level.rooms.map((r) => r.t)));
  assert.ok(new Set(games).size > 1);
});

test('newGame without a seed still works, and look defaults to paper', () => {
  const v = view(newGame());
  assert.equal(typeof v.seed, 'number');
  assert.equal(v.look, 'paper');
  assert.equal(view(newGame({ seed: 1, look: 'dark' })).look, 'dark');
});
