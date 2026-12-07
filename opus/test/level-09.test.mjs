// Level 9, the golden garden (spec/opus-levels.md section 3, calibrated by spec/opus-fill/level-09.md):
// every room as designed, the economy of opus-levels 4.1 and 4.2, every way landing where it should
// (the hanged tree's root both ways), every room joined from each passage to every way and fixture,
// the kitchen opened by the key in the third spout, and 3000 turns of the level. Since wave B: the
// third book of prayer at the table's side, read there at half the time; the fountain's three waters;
// the garden's plants, its glowing grass and its heavy small life; the guardian stone; and the
// Lantern's place on the villi cave's north wall.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { act, view } from '../src/game.js';
import { TEXT } from '../src/text.js';
import { goToLevel } from '../src/core/ways.js';
import { CONFIG } from '../src/config.js';
import { WEAPONS, BATTERIES } from '../src/levels/plan.js';
import { roomLight } from '../src/core/sight.js';
import { grassOf } from '../src/core/world.js';
import { placeNearYou, placesIn } from '../src/sys/lords/api.js';
import { knownOf } from '../src/sys/magic/api.js';
import { spoutOf } from '../src/sys/matter/water.js';
import { abilityIds } from '../src/core/abilities.js';
import {
  P, at, levelOf, roomOf, thingAt, fxItems, animalAt, kindsIn, economy, life, assertConnected, walkable, takeWay, longRun, climbRope, plantsOf,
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
  // the third book of prayer at the table's side, light blue, off the landing
  assert.equal(thingAt(n, 'largePrayerBook', 4, 2)?.color, 'light-blue');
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
  // all that grows carries a heavy weight (part 05 rule 58): the worms of its wood and leaves
  for (const k of ['treeWorms', 'leafWorms']) assert.deepEqual(w.stocks.find((s) => s.kind === k).taint, { color: 'deep-green', weight: 'heavy' }, k);
  // the garden: glowing grass at (4, 4) and (4, 5), plain grass where the red grass was (2, 4)
  assert.deepEqual([[2, 4], [4, 4], [4, 5]].map(([x, y]) => [at(w, x, y), grassOf(w, y * 7 + x)]), [['grass', null], ['grass', 'glowing'], ['grass', 'glowing']]);
  // fortune herb in the dark corner, tedorixe, the high branch beside the trunk; the guardian stone
  // buried among the roots
  assert.deepEqual(plantsOf(level), [['w', 'fortuneHerb', 1, 2], ['w', 'tedorixe', 5, 3], ['w', 'highBranch', 2, 2]]);
  assert.ok(!roomLight(w)[2 * 7 + 1], 'the fortune herb\'s corner is dark');
  assert.ok(thingAt(w, 'guardianStone', 2, 3)?.hidden);
  assert.equal(at(w, 2, 3), 'gardenPlants');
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
  // the three waters, the same in every game: flesh, black, lunaria's
  assert.deepEqual([1, 3, 5].map((x) => spoutOf(se, 2 * 7 + x)), [{ color: 'flesh', strength: 'plain' }, { color: 'black', strength: 'plain' }, { lun: 'full' }]);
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
  // wave B: one book, three plants, the guardian stone; the Lantern's place on the villi cave's wall
  assert.deepEqual(ec.books, ['largePrayerBook']);
  assert.deepEqual(ec.plants, ['fortuneHerb', 'highBranch', 'tedorixe']);
  assert.deepEqual(ec.stones, ['guardianStone']);
  assert.deepEqual(ec.lordPlaces, [['e', 'awareLantern', 4, 1], ['e', 'awareLantern', 5, 1]]);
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

test('level 9: the third book of prayer is read at the table\'s side, by the five lanterns, at half the time', () => {
  const { g } = levelOf(9, 4);
  roomOf(g.levels[9], 'n').animals = [];
  goToLevel(g, 9, P.n, 4, 3);
  g.items = [];
  act(g, { type: 'move', dir: 'n' });
  const k = g.items.findIndex((it) => it.key === 'largePrayerBook');
  assert.ok(k >= 0, 'picked up beside the table');
  act(g, { type: 'menu', id: 'inv' });
  act(g, { type: 'choose', index: k });
  const t0 = g.turn;
  act(g, { type: 'choose', index: view(g).event.options.findIndex((o) => o.label === TEXT.magic.choice.read) });
  assert.equal(g.turn - t0, CONFIG.magic.read.act * CONFIG.magic.read.table, 'half a night at the table');
  assert.equal(knownOf(g, 'greatHelp'), 'dim');
});

test('level 9: the garden: fortune herb comes up fresh from its dark corner; the high branch wants a ladder', () => {
  const { g } = levelOf(9, 5);
  const w = roomOf(g.levels[9], 'w');
  w.animals = [];
  goToLevel(g, 9, P.w, 1, 3);
  g.items = [];
  act(g, { type: 'move', dir: 'n' });
  act(g, { type: 'ability', id: 'matter.pick' });
  const herb = g.items.find((it) => it.key === 'fortuneHerb');
  assert.ok(herb && !herb.dry, 'picked in the dark, fresh');
  // the high branch: no ladder, no cut; the aluminium ladder carried, it is cut with a blade
  goToLevel(g, 9, P.w, 2, 2);
  g.items = [{ key: 'pants', at: 'worn' }, { key: 'machete', at: 'hand', inHand: true }];
  assert.ok(!abilityIds(g).includes('matter.cut'), 'out of reach');
  g.items.push({ key: 'aluminiumLadder', at: 'hand', inHand: true });
  assert.ok(abilityIds(g).includes('matter.cut'));
  act(g, { type: 'ability', id: 'matter.cut' });
  assert.ok(g.items.some((it) => it.key === 'highBranch'), 'cut from the ladder');
});

test('level 9: the Lantern comes to the villi cave\'s north wall', () => {
  const { g } = levelOf(9);
  const lantern = g.lords.find((L) => L.kind === 'awareLantern');
  goToLevel(g, 9, P.e, 3, 5);
  const spot = placeNearYou(g, lantern);
  assert.deepEqual([spot.depth, spot.room, spot.x, spot.y], [9, P.e, 4, 1]);
  // the lit rooms are none of its places
  for (const place of ['n', 'w', 'se']) assert.deepEqual(placesIn(g, lantern, roomOf(g.levels[9], place)), [], place);
});

test('level 9: 3000 turns of the level, nothing throws', () => {
  const run = longRun(9, 'se', 3, 3, 3000);
  assert.ok(run.turns >= 3000, `${run.turns} turns`);
  const run2 = longRun(9, 'w', 4, 5, 3000, 2);
  assert.ok(run2.turns >= 3000, `${run2.turns} turns`);
});
