// One form for every effect (spec 00-frame 5.4; ARCHITECTURE.md 2.14): { line, does, much, long,
// kind, color, source, hold } and apply(g, who, effect), the one place a line's meaning lives.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, act, currentRoom } from '../src/game.js';
import { CONFIG } from '../src/config.js';
import { apply, statOf, defineLine, defineModifier, amountOf, shares, topHp, weaknessOf, topEnergy } from '../src/sys/body/api.js';
import { putToad } from './helpers.mjs';

function landed(seed = 1) {
  const g = newGame({ seed });
  currentRoom(g).animals = [];
  return g;
}
const wait = (g, n = 1) => {
  for (let k = 0; k < n; k++) act(g, { type: 'wait' });
};

test('sizes are read on each line’s scale (A10)', () => {
  assert.equal(amountOf({ line: 'hp', much: 'plain' }), CONFIG.body.sizes.amount.plain);
  assert.equal(amountOf({ line: 'mood', much: 'heavy' }), 0.5);
  assert.equal(amountOf({ line: 'taint', much: 'plain' }), 3);
  assert.equal(amountOf({ line: 'energy', much: 'heavy' }), 4);
  assert.equal(amountOf({ line: 'strength', much: 2 }), 2);
});

test('a dose on a stat holds for its time; from the same source it renews, from another it adds', () => {
  const g = landed();
  assert.equal(statOf(g, g, 'strength'), 10);
  const potion = { line: 'strength', does: 'adds', much: 2, long: { dose: 20 }, source: 'potion' };
  assert.ok(apply(g, g, potion).took);
  assert.equal(statOf(g, g, 'strength'), 12);
  wait(g, 10);
  apply(g, g, potion);
  assert.equal(statOf(g, g, 'strength'), 12, 'renewed, not added');
  apply(g, g, { ...potion, source: 'other' });
  assert.equal(statOf(g, g, 'strength'), 14);
  wait(g, 25);
  assert.equal(statOf(g, g, 'strength'), 10, 'both ran out');
  // for good, and lifted
  // (content adds 1 to will, J12: read from what it was)
  const will = statOf(g, g, 'will');
  apply(g, g, { line: 'will', does: 'takes', much: 3, long: 'good', source: 'scar' });
  assert.equal(statOf(g, g, 'will'), will - 3);
  apply(g, g, { line: 'will', does: 'lifts', source: 'scar' });
  assert.equal(statOf(g, g, 'will'), will);
  // sets wins, and stats stay 0 to 20
  apply(g, g, { line: 'speed', does: 'sets', much: 25, long: { dose: 5 } });
  assert.equal(statOf(g, g, 'speed'), 20);
});

test('weakness and the top of hp are lines too: a poison’s weakness lowers the top of energy', () => {
  const g = landed(2);
  apply(g, g, { line: 'weakness', does: 'adds', much: 2, long: { dose: 100 }, source: 'venom' });
  assert.equal(weaknessOf(g, g), 2);
  assert.equal(topEnergy(g, g), CONFIG.body.energy.max - 2);
  apply(g, g, { line: 'topHp', does: 'adds', much: 2, long: 'good', source: 'armour' });
  assert.equal(topHp(g, g), 12);
});

test('stores change at once: hp takes is harm and kills an animal for love; love, energy, belly, rest, mood', () => {
  const g = landed(3);
  apply(g, g, { line: 'hp', does: 'takes', much: 'plain', kind: 'sharp' });
  assert.equal(g.hp, 8);
  apply(g, g, { line: 'hp', does: 'adds', much: 50 });
  assert.equal(g.hp, 10, 'never past the top');
  const toad = putToad(g, 1, 1, true);
  const love = g.love;
  apply(g, toad, { line: 'hp', does: 'takes', much: 99 }, { by: g });
  assert.equal(g.love, love + 2, 'killed by your doing');
  apply(g, g, { line: 'love', does: 'takes', much: 100 });
  assert.equal(g.love, 0);
  apply(g, g, { line: 'energy', does: 'takes', much: 'plain' });
  assert.equal(g.energy, 6);
  apply(g, g, { line: 'belly', does: 'adds', much: 0.5 });
  assert.equal(g.body.belly, 1.5);
  const was = g.wokeAt;
  apply(g, g, { line: 'rest', does: 'takes', much: 50 });
  assert.equal(g.wokeAt, Math.min(g.turn, was + 50));
  g.mood = 0.1;
  apply(g, g, { line: 'mood', does: 'adds', much: 'plain' });
  assert.ok(Math.abs(g.mood - 0.35) < 1e-9);
});

test('a mood held by a dose stays at least there while it lasts (J3)', () => {
  const g = landed(4);
  apply(g, g, { line: 'mood', does: 'sets', much: 0.5, long: { dose: 30 }, source: 'red' });
  wait(g, 10);
  assert.ok(g.mood >= 0.5, `${g.mood}`);
  wait(g, 100);
  assert.ok(g.mood < 0.3, `${g.mood}`);
});

test('a taint’s weight goes to the seats by its colour (I2), and a fifth of it stays for good (I9)', () => {
  assert.deepEqual(shares('red', 3), { tartar: 3 });
  assert.deepEqual(shares('deep-green', 3), { gall: 3 });
  assert.deepEqual(shares('light-blue', 3), { vapour: 3 });
  assert.deepEqual(shares('deep-yellow', 4), { tartar: 2, gall: 2 });
  assert.deepEqual(shares('violet', 4), { tartar: 2, vapour: 2 });
  assert.deepEqual(shares('flesh', 4), { tartar: 2 });
  assert.deepEqual(shares('black', 5, { tartar: 0, gall: 3, vapour: 1 }), { gall: 5 });
  const g = landed(5);
  apply(g, g, { line: 'taint', does: 'adds', much: 'heavy', color: 'red' });
  assert.equal(g.body.residue.tartar, 5);
  wait(g, 3000);
  assert.ok(Math.abs(g.body.residue.tartar - 1) < 1e-9, `never below a fifth: ${g.body.residue.tartar}`);
  // an animal keeps one taint
  const toad = putToad(g, 1, 1, true);
  apply(g, toad, { line: 'taint', does: 'adds', much: 'plain', color: 'deep-blue' });
  assert.deepEqual(toad.body.taint, { color: 'deep-blue', weight: 3 });
});

test('a condition by its word, for a dose or until lifted; a bad thing takes hold against will', () => {
  const g = landed(6);
  apply(g, g, { line: 'hungry', does: 'adds', long: { dose: 5 } });
  assert.ok(g.body.conditions.hungry);
  wait(g, 6);
  assert.ok(!g.body.conditions.hungry);
  // a weight far over your will nearly always takes hold; far under, nearly never
  let over = 0;
  let under = 0;
  for (let k = 0; k < 400; k++) {
    if (apply(g, g, { line: 'empty', does: 'adds', hold: 20 }).took) over++;
    if (apply(g, g, { line: 'empty', does: 'adds', hold: 1 }).took) under++;
  }
  assert.ok(over > 340 && under < 60, `${over} ${under}`);
  // an unknown line does nothing
  assert.deepEqual(apply(g, g, { line: 'nope', does: 'adds', much: 1 }), { took: false });
});

test('modifiers are read live; a line is defined once', () => {
  const g = landed(7);
  let wearing = true;
  defineModifier((game, who) => (who === game && wearing ? [{ line: 'perception', does: 'takes', much: 2 }] : []));
  assert.equal(statOf(g, g, 'perception'), 8);
  wearing = false;
  assert.equal(statOf(g, g, 'perception'), 10);
  assert.throws(() => defineLine('hp', { apply() {} }), /twice/);
  // a new line from another part's own file
  defineLine('effects.test.glow', { apply: (game, who, e, n) => ((who.glow = n), true) });
  apply(g, g, { line: 'effects.test.glow', does: 'adds', much: 3 });
  assert.equal(g.glow, 3);
});

test('an observed animal shows the body’s first two words: dying at a third of its hp, else wounded; spent; weakened', () => {
  const g = landed(8);
  const toad = putToad(g, g.x + 1, g.y, true);
  const seen = () => {
    act(g, { type: 'observe', x: toad.x, y: toad.y });
    return g.log.at(-1).text;
  };
  toad.hp = 7;
  assert.match(seen(), /^wounded toad, sleeping/);
  toad.hp = 2;
  assert.match(seen(), /^dying toad, sleeping/);
  toad.vigour = -1;
  toad.hp = 3;
  assert.match(seen(), /^wounded weakened toad/);
  toad.energy = 0;
  toad.asleep = false;
  toad.sawAt = Infinity;
  assert.match(seen(), /^wounded spent toad/);
});
