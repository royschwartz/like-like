// Rooms that work on a body: the 'body.aura' placement (part 08 section 4; the frame's "rooms
// where you will be hurt"), for the level agents and the environment.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, act, currentRoom } from '../src/game.js';
import { PLACERS } from '../src/core/hooks.js';
import { statOf, aurasOf, addAura, sickWith, hasCondition } from '../src/sys/body/api.js';

function landed(seed = 1) {
  const g = newGame({ seed });
  currentRoom(g).animals = [];
  return g;
}

test('a level file places an aura with { "body.aura": effect }', () => {
  assert.equal(typeof PLACERS['body.aura'], 'function');
  const room = { sys: {} };
  PLACERS['body.aura']({ depth: 1 }, room, { 'body.aura': { line: 'perception', does: 'takes', much: 2 } });
  assert.deepEqual(aurasOf(room), [{ line: 'perception', does: 'takes', much: 2 }]);
});

test('held while you are in the room: a stat, the mood; landing each turn or every so many: hp, a sickness, cold', () => {
  const g = landed(1);
  const room = currentRoom(g);
  addAura(room, { line: 'perception', does: 'takes', much: 2 });
  addAura(room, { line: 'mood', does: 'adds', much: 0.4 });
  addAura(room, { line: 'hp', does: 'takes', much: 1, kind: 'sharp', every: 5, low: true });
  addAura(room, { line: 'cold', does: 'adds', long: { dose: 60 } });
  addAura(room, { sickness: 'cough' });
  assert.equal(statOf(g, g, 'perception'), 8);
  const hp = g.hp;
  for (let k = 0; k < 20; k++) act(g, { type: 'wait' });
  assert.ok(g.mood > 0.3, `${g.mood}`);
  assert.ok(g.hp < hp + 2);
  assert.ok(hasCondition(g, g, 'cold'));
  assert.ok(sickWith(g, g, 'cough'));
});
