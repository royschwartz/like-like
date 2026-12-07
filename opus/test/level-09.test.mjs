// Level 9, the golden garden (spec/opus-levels.md section 3, calibrated by spec/opus-fill/level-09.md):
// every room as designed, the economy of opus-levels 4.1 and 4.2, every way landing where it should
// (the hanged tree's root both ways), every room joined from each passage to every way and fixture,
// the kitchen opened by the key in the third spout, and 3000 turns of the level.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { act, view } from '../src/game.js';
import { TEXT } from '../src/text.js';
import { goToLevel } from '../src/core/ways.js';
import { WEAPONS, BATTERIES } from '../src/levels/plan.js';
import {
  P, at, levelOf, roomOf, thingAt, fxItems, animalAt, kindsIn, economy, life, assertConnected, walkable, takeWay, longRun, climbRope,
} from './level-07.helpers.mjs';

test('level 9: every room as the design draws and the calibration fills it', () => {
  const { level } = levelOf(9);
  const r = (p) => roomOf(level, p);
  assert.deepEqual(level.rooms.map((room) => room.kind), ['wildPrison', 'lanternRoom', 'kitchen', 'tree', 'painfulPath', 'hole', 'houseOfHealth', 'workshop', 'fountain']);
  assert.equal(level.rooms.reduce((n, room) => n + room.lanterns.length, 0), 11, 'eleven wall lanterns');
  // [0,0] the wild prison: thorny walls, a plain crystal, the blood serpents, the kit of the dead
  const nw = r('nw');
  assert.equal(nw.fx[1 * 7 + 1].size, 'plain');
  assert.deepEqual(nw.animals.map((a) => [a.kind, a.x, a.y]), [['bloodSerpent', 1, 5], ['bloodSerpent', 5, 5]]);
  assert.ok(nw.animals.every((a) => a.sys.animals.hidden));
  for (const [key, x, y, ruin] of [['machete', 1, 3, 1], ['greatSword', 4, 4, 1], ['breastplate', 2, 5, 1], ['pants', 3, 5, 1], ['wineBottle', 4, 5, undefined], ['bandage', 2, 3, 1], ['alcohol', 4, 3, undefined]]) {
    assert.ok(thingAt(nw, key, x, y), `${key} at ${x}, ${y}`);
    assert.equal(thingAt(nw, key, x, y).ruin, ruin, key);
  }
  assert.equal(at(nw, 3, 3), 'rope', 'the poor rope\'s foot, the landing clear');
  assert.deepEqual([nw.pass.e.kind, nw.pass.s.kind], ['thorns', 'thornwall']);
  // [1,0] the lantern room: five lanterns, the locked door, the eternal birds awake, the lantern
  const n = r('n');
  assert.equal(n.lanterns.length, 5);
  assert.equal(at(n, 6, 3), 'lockedDoor');
  const birds = n.animals.filter((a) => a.kind === 'eternalBird');
  assert.equal(birds.length, 2);
  assert.ok(birds.every((a) => !a.asleep && a.roam.length === 3), 'awake, ranging the garden');
  assert.ok(thingAt(n, 'lantern', 5, 5));
  assert.equal(at(n, 3, 2), 'table');
  assert.ok(!n.stocks.some((s) => s.kind === 'cicadas'), 'no cicadas');
  // [2,0] the kitchen: the refrigerator with no battery and the last can; the chest
  const ne = r('ne');
  assert.equal(ne.fx[1 * 7 + 1].battery, null);
  assert.deepEqual(fxItems(ne, 1, 1), ['canOfFish']);
  assert.deepEqual(fxItems(ne, 5, 5), ['jar', 'vial', 'pills', 'vial', 'flask']);
  // [0,1] the tree: the root down the hole, the hive and its bees, the pool, the flesh animal, the
  // birds of the branch at their nest, the tree's small life
  const w = r('w');
  assert.equal(at(w, 3, 2), 'treeTrunk');
  assert.ok(w.hole.tiedTo.fixed, 'the root, which cannot be taken');
  assert.equal(at(w, 5, 1), 'hive');
  assert.deepEqual([at(w, 1, 5), at(w, 2, 5)], ['shallowWater', 'shallowWater']);
  assert.ok(animalAt(w, 'fleshAnimal', 4, 4));
  const doves = w.animals.filter((a) => a.kind === 'birdOfBranch');
  assert.equal(doves.length, 2);
  assert.ok(animalAt(w, 'birdOfBranch', 4, 2) && doves.every((a) => !a.asleep));
  for (const k of ['bees', 'leeches', 'mosquitoes', 'treeWorms', 'leafWorms', 'amorousBeetles']) assert.ok(w.stocks.some((s) => s.kind === k), k);
  // [1,1] the painful path: deep green brambles, the staff a step off the cut way, the goats, the ermine
  const c = r('c');
  assert.equal(c.sys.environment.bramble, 'deep-green');
  assert.equal(at(c, 2, 4), 'brambles');
  assert.ok(thingAt(c, 'deepGreenStaff', 2, 4));
  assert.ok(animalAt(c, 'goat', 5, 1));
  assert.equal(c.animals.filter((a) => a.kind === 'goat').length, 2);
  assert.ok(animalAt(c, 'ermine', 1, 5));
  // [2,1] the hole: villi, a plain crystal, the amorous beast asleep on the battery of 8
  const e = r('e');
  assert.equal(at(e, 1, 1), 'villi');
  assert.equal(e.fx[2 * 7 + 2].size, 'plain');
  const beast = animalAt(e, 'amorousBeast', 5, 5);
  assert.ok(beast?.asleep);
  assert.equal(thingAt(e, 'battery', 5, 5)?.charges, 8);
  // [0,2] the house of health: the pause, its machine with no charge, its chest taken out
  const sw = r('sw');
  assert.equal(at(sw, 2, 2), 'healingMachine');
  assert.equal(sw.fx[2 * 7 + 2].battery, null);
  assert.equal(at(sw, 4, 4), 'floor', 'the chest taken out');
  assert.equal(sw.loose.length + sw.animals.length, 0);
  // [1,2] the workshop: the squeezer with no battery, the hatch, the chest
  const s = r('s');
  assert.equal(s.fx[1 * 7 + 2].battery, null);
  assert.equal(at(s, 3, 3), 'hatch');
  assert.deepEqual(fxItems(s, 5, 2), ['dynamite', 'canister', 'flask', 'vial', 'vial', 'lampOil', 'whetstone']);
  // [2,2] the fountain: three spouts, the key in the third, the ladder and the rope; stairs up
  const se = r('se');
  assert.deepEqual([at(se, 1, 2), at(se, 3, 2), at(se, 5, 2)], ['spout', 'spout', 'spout']);
  assert.equal(thingAt(se, 'steelKey', 5, 2)?.opens, 'kitchen9');
  assert.ok(thingAt(se, 'aluminiumLadder', 1, 4));
  assert.equal(thingAt(se, 'rope', 2, 5)?.yards, 6);
  assert.equal(at(se, 6, 4), 'upstairs');
  assert.equal(se.animals.length, 0, 'the birds of the branch nest in the tree');
  // the staff, where the plan puts it; the battery, as the plan has it
  const staff = WEAPONS.find((wp) => wp.depth === 9);
  assert.ok(thingAt(roomOf(level, staff.place), staff.weapon, ...staff.at));
  const bat = BATTERIES.find((b) => b.depth === 9);
  assert.ok(roomOf(level, bat.place).loose.some((it) => it.key === 'battery' && it.charges === bat.charges));
});

test('level 9: the economy of opus-levels 4.1 and 4.2, and its animals', () => {
  const { level } = levelOf(9);
  const ec = economy(level);
  assert.equal(ec.meals, 1, 'the can of fish, the last ready-made meal');
  assert.equal(ec.batteries, 1);
  assert.equal(ec.charges, 8);
  assert.equal(ec.ropes, 1, 'the good rope');
  assert.deepEqual(ec.hanging, [], 'the root is no rope to take');
  assert.deepEqual(ec.ladders, ['aluminiumLadder']);
  assert.equal(ec.hooks, 0);
  assert.equal(ec.dynamite, 1);
  assert.deepEqual(ec.crystals, ['plain', 'plain']);
  assert.equal(ec.crystalLove, 6);
  assert.deepEqual(ec.machines, ['healingMachine', 'refrigerator', 'squeezer']);
  assert.equal(ec.beds, 0);
  assert.deepEqual(ec.keys, ['kitchen9']);
  assert.deepEqual(ec.locks, ['kitchen9']);
  const l = life(level);
  assert.equal(l.bodies, 11);
  assert.deepEqual(l.kinds, ['amorousBeast', 'birdOfBranch', 'bloodSerpent', 'ermine', 'eternalBird', 'fleshAnimal', 'goat']);
  assert.equal(l.whole, 21);
});

test('level 9: every way lands where it should; the root goes both ways', () => {
  assert.deepEqual([22, 23, 24].map((n) => { const w = takeWay(n); return [w.depth, w.place, w.x, w.y]; }), [[9, 'se', 5, 4], [9, 'nw', 3, 3], [9, 'n', 3, 3]]);
  assert.deepEqual([25, 26, 27].map((n) => { const w = takeWay(n); return [w.depth, w.place, w.x, w.y]; }), [[10, 'w', 3, 3], [10, 'e', 3, 3], [10, 's', 3, 3]]);
  const { g } = takeWay(25);
  climbRope(g, []);
  assert.deepEqual([g.depth, g.room], [9, P.w], 'up the root to the tree');
});

test('level 9: from every passage every way and fixture is reached; the kitchen\'s key lies outside it', () => {
  assertConnected(9);
  for (const [place, x, y] of [['se', 5, 4], ['nw', 3, 3], ['n', 3, 3]]) {
    assert.ok(walkable(9, place, x, y, 'se', 5, 2, [['n', 'e']]), `the key from ${place}`);
    for (const [p, wx, wy] of [['w', 3, 3], ['e', 3, 3], ['s', 3, 3], ['sw', 2, 2], ['c', 2, 4]]) {
      assert.ok(walkable(9, place, x, y, p, wx, wy, [['n', 'e']]), `${p} (${wx}, ${wy}) from ${place}, the kitchen shut`);
    }
  }
});

test('level 9: the key from the third spout opens the kitchen', () => {
  const { g } = levelOf(9, 6);
  goToLevel(g, 9, P.se, 4, 2);
  g.items = [];
  act(g, { type: 'move', dir: 'e' });
  assert.ok(g.items.some((it) => it.key === 'steelKey' && it.opens === 'kitchen9'), 'picked up from the spout');
  roomOf(g.levels[9], 'n').animals = [];
  goToLevel(g, 9, P.n, 5, 3);
  act(g, { type: 'move', dir: 'e' });
  const page = view(g).event;
  act(g, { type: 'choose', index: page.options.findIndex((o) => o.label === TEXT.items.item.unlock) });
  act(g, { type: 'move', dir: 'e' });
  act(g, { type: 'choose', index: 0 });
  for (let k = 0; k < 3 && g.room !== P.ne; k++) act(g, { type: 'move', dir: 'e' });
  assert.equal(g.room, P.ne, 'into the kitchen');
});

test('level 9: 3000 turns of the level, nothing throws', () => {
  const run = longRun(9, 'se', 3, 3, 3000);
  assert.ok(run.turns >= 3000, `${run.turns} turns`);
  const run2 = longRun(9, 'w', 4, 5, 3000, 2);
  assert.ok(run2.turns >= 3000, `${run2.turns} turns`);
});
