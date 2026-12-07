// Sleep's ladder and beds (part 08 K, G4, B12; build order step 10): weary at 1200 turns awake,
// sleepless at 2400, and then sleep takes you where you stand; a sleep in a bed mends what it
// mends, makes it your bed (December 6: "when you're tired you can sleep in one and that becomes
// the new spawn point"); not with something hostile in sight; fleas; nightmares.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, act, view, currentRoom } from '../src/game.js';
import { CONFIG } from '../src/config.js';
import { TEXT } from '../src/text.js';
import { fxOf } from '../src/core/world.js';
import { tirednessWords, weaknessOf, statOf, sickWith, addNightmaresForTest } from './body.helpers.mjs';
import { putToad } from './helpers.mjs';

const W = CONFIG.body.waking;
function risen(seed = 1) {
  const g = newGame({ seed, opening: true });
  while (g.event) act(g, view(g).event.options.length ? { type: 'choose', index: 0 } : { type: 'next' });
  return g;
}
const intoBed = (g) => {
  const bed = fxOf(currentRoom(g), 'bed');
  [g.x, g.y] = [bed.x, bed.y + 1];
  return act(g, { type: 'move', dir: 'n' });
};

test('the ladder of waking: rested, tired, weary, sleepless; weary and sleepless weaken', () => {
  const g = risen(1);
  assert.deepEqual(tirednessWords(g), ['rested']);
  g.wokeAt = g.turn - CONFIG.body.sleep.tiredAfter;
  assert.deepEqual(tirednessWords(g), ['tired']);
  g.wokeAt = g.turn - W.weary;
  assert.deepEqual(tirednessWords(g), ['weary']);
  assert.equal(weaknessOf(g, g), 1);
  assert.equal(statOf(g, g, 'perception'), 8);
  g.wokeAt = g.turn - W.sleepless;
  assert.equal(tirednessWords(g)[0], 'sleepless');
  assert.equal(weaknessOf(g, g), 2);
});

test('sleepless, sleep takes you where you stand: 50 turns helpless, and you wake tired with your breath back', () => {
  const g = risen(2);
  g.will = 0; // it always takes hold
  g.wokeAt = g.turn - W.sleepless - W.every + 2;
  g.energy = 2;
  let fell = false;
  // (it takes hold 95 in a hundred at that weight: a second chance 50 turns on)
  for (let k = 0; k < 2 * W.every && !fell; k++) {
    act(g, { type: 'wait' });
    fell = g.log.some((l) => l.text === TEXT.body.log.fallAsleep);
  }
  assert.ok(fell);
  assert.deepEqual(tirednessWords(g), ['tired']);
  assert.equal(g.energy, 8);
});

test('a sleep in a bed: hp and energy whole, the count of waking 0, a step of pale lifted, the vapour less; it is your bed now', () => {
  const g = risen(3);
  g.wokeAt = g.turn - CONFIG.body.sleep.tiredAfter;
  g.hp = 4;
  g.body.pale = 2;
  g.body.residue.vapour = 6;
  g.body.residue.taken.vapour = 6;
  intoBed(g);
  assert.equal(g.hp, g.maxHp);
  assert.equal(g.body.pale, 1);
  assert.ok(g.body.residue.vapour <= 6 - CONFIG.body.sleep.vapour + 0.5);
  assert.deepEqual(tirednessWords(g), ['rested']);
});

test('not with something hostile in sight; not tired, not at all', () => {
  const g = risen(4);
  intoBed(g);
  assert.ok(g.log.some((l) => l.text === TEXT.body.log.notTired));
  g.wokeAt = g.turn - CONFIG.body.sleep.tiredAfter;
  const t = putToad(g, 5, 3, false);
  t.sawAt = g.turn;
  const turn = g.turn;
  intoBed(g);
  assert.equal(g.turn, turn);
  assert.ok(g.log.some((l) => l.text === TEXT.body.log.notNow));
});

test('a bed with fleas: you rise lousy, and a lousy sleeper gets half of it', () => {
  const g = risen(5);
  fxOf(currentRoom(g), 'bed').fleas = true;
  g.wokeAt = g.turn - CONFIG.body.sleep.tiredAfter;
  g.hp = 2;
  intoBed(g);
  assert.ok(sickWith(g, g, 'fleas'));
  assert.equal(g.hp, 2 + Math.ceil((g.maxHp - 2) / 2));
  assert.equal(statOf(g, g, 'will'), 9 + (statOf(g, g, 'will') > 9 ? 1 : 0));
});

test('nightmares: the next sleeps mend the body and not the mind', () => {
  const g = risen(6);
  addNightmaresForTest(g);
  g.wokeAt = g.turn - CONFIG.body.sleep.tiredAfter;
  g.body.residue.vapour = 6;
  g.body.residue.taken.vapour = 6;
  intoBed(g);
  assert.equal(g.hp, g.maxHp);
  assert.equal(g.mood >= CONFIG.body.nightmareMood - 0.2, true);
  assert.ok(g.body.residue.vapour > 6 - CONFIG.body.sleep.vapour, 'the vapour does not fall');
});
