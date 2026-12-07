// A level's health (part 05 rules 86 and 87), and what it decides: stocks coming back, even from
// nothing, and spreading; the ground gone still on a barren level.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, act } from '../src/game.js';
import { TEXT } from '../src/text.js';
import { CONFIG } from '../src/config.js';
import { on } from '../src/core/hooks.js';
import { harm } from '../src/sys/body/api.js';
import { healthOf, isHealthy, lifeOn, stockAt, addHelpings, timeOf } from '../src/sys/life/api.js';
import { bareLevelOne } from './helpers.mjs';

const fedWait = (g, n = 1) => {
  for (let k = 0; k < n; k++) {
    Object.assign(g.body, { belly: 1, vigour: 0 });
    act(g, { type: 'wait' });
  }
};

// The lords answer whether one sleeps on a level; for a test, a level marked so.
on('life.barren', (g, level) => !!level.sys?.testLord);
const changes = [];
on('life.health', (g, level, now, was) => changes.push([level.depth, now, was]));

test('a level\'s whole is its life as made; it is healthy while half lives and no lord sleeps there', () => {
  const g = newGame({ seed: 1 });
  const level = g.levels[1];
  // level 1 as its file makes it (December 7): the golden toad and the blue animal, medium; the
  // hare, the bird and the blind animal, small
  assert.equal(level.whole, 7);
  assert.equal(lifeOn(level), 7);
  assert.equal(healthOf(g, level), 'healthy');
  assert.equal(healthOf(g, g.levels[2]), 'healthy', 'as made, all its life');
  level.sys.testLord = true;
  assert.equal(healthOf(g, level), 'barren', 'a living lord sleeping on it');
  delete level.sys.testLord;
  // killing takes its points for good: the toad, and the level is still healthy (5 of 7); the blue
  // animal too, and it is barren (3 of 7), and says so
  const toad = level.places[5].animals.find((a) => a.kind === 'goldenToad');
  const blue = level.places[7].animals.find((a) => a.kind === 'blueAnimal');
  changes.length = 0;
  harm(g, toad, { much: 99, kind: 'sharp', by: g }, []);
  assert.equal(lifeOn(level), 5);
  assert.equal(healthOf(g, level), 'healthy');
  harm(g, blue, { much: 99, kind: 'sharp', by: 'world' }, []); // (bare hands from you would knock it out)
  assert.equal(lifeOn(level), 3);
  assert.equal(healthOf(g, level), 'barren');
  assert.deepEqual(changes, [[1, 'barren', 'healthy']]);
});

test('on a barren level nothing comes back; the worm ground dug out has gone still', () => {
  // the toad alone on level 1 (its other animals out, as the test was written on): its death leaves
  // the level barren
  const g = bareLevelOne(newGame({ seed: 2 }));
  const level = g.level;
  const room = level.places[5];
  const toad = room.animals[0];
  harm(g, toad, { much: 99, kind: 'sharp', by: g }, []);
  const worms = stockAt(room, 'worms');
  worms.now = 0;
  fedWait(g, 200);
  assert.equal(worms.now, 0, 'nothing comes back');
  assert.ok(!isHealthy(g, level));
  // inspected, the ground says it has gone still (part 05 rule 85)
  g.room = 5;
  [g.x, g.y] = [3, 3];
  act(g, { type: 'ability', id: 'inspect' });
  assert.ok(g.log.some((l) => l.text === TEXT.life.inspect.purple.barren));
  // and knowing it, you are not offered to dig it
  assert.deepEqual(act(g, { type: 'ability', id: 'dig' }), []);
  // dug, knowing worms but not yet this: the same
  const h = bareLevelOne(newGame({ seed: 2 }));
  harm(h, h.level.places[5].animals[0], { much: 99, kind: 'sharp', by: h }, []);
  stockAt(h.level.places[5], 'worms').now = 0;
  h.known.worms = true;
  h.room = 5;
  [h.x, h.y] = [3, 3];
  const from = h.nextLogId;
  act(h, { type: 'ability', id: 'dig' });
  assert.ok(h.log.some((l) => l.id >= from && l.text === TEXT.life.inspect.purple.barren));
});

test('a stock taken to nothing comes back from nothing on a healthy level after its kind\'s wait; spreading seeds the next room', () => {
  const g = newGame({ seed: 3 });
  const room = g.level.places[4];
  // a stock of a kind with no wait of its own: a day from nothing, then its pace
  const s = addHelpings(room, 'nakedSnails', 0, { on: ['grass'] });
  assert.equal(s.now, 0);
  fedWait(g, CONFIG.life.day - 1);
  assert.equal(s.now, 0, 'not yet');
  fedWait(g, 1);
  assert.equal(s.now, 1, 'a day after');
  fedWait(g, s.every);
  assert.equal(s.now, 2, 'then at its pace');
  // a crawling stock at half or more of what it holds may put a helping into a room next door that
  // has its ground and none of it, once a day, one time in three
  const full = addHelpings(room, 'worms', 4, { on: ['grass'] });
  full.now = full.holds;
  const before = g.level.rooms.filter((r) => stockAt(r, 'worms')).length;
  for (let day = 0; day < 12; day++) fedWait(g, CONFIG.life.day);
  const after = g.level.rooms.filter((r) => stockAt(r, 'worms')).length;
  assert.ok(after > before, `the worms spread: ${before} rooms, then ${after}`);
  assert.ok(timeOf(g.level) >= 12 * CONFIG.life.day);
});

test('a sleep\'s hundred turns are counted by the level\'s clocks too', () => {
  const g = newGame({ seed: 4 });
  const t = timeOf(g.level);
  g.turn += 100; // as a sleep in a bed moves it
  fedWait(g);
  assert.equal(timeOf(g.level) - t, 101);
});
