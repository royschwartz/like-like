// Level 6, the soft grass with the dark mirror (spec/opus-levels.md section 3, calibrated by
// spec/opus-fill/level-06.md): every room as designed, the level's economy (opus-levels 4.1, 4.2),
// every way out landing where it should, the sleeper across the way to the stairs, the lake and the
// pool that stay deep, every room joined, and a long run of play on it.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { act } from '../src/game.js';
import { goToLevel } from '../src/core/ways.js';
import { waterAt } from '../src/sys/environment/api.js';
import { idx } from './helpers.mjs';
import { game, roomOf, checkRoom, economy, census, checkJoined, downStairs, downHole, longRun, holdings, lordPlaces, guideComes, checkBooks, takeFrom, keep, PLACES } from './level-04.kit.mjs';
import { view } from '../src/game.js';
import { TEXT } from '../src/text.js';
import { abilityIds } from '../src/core/abilities.js';
import * as magic from '../src/sys/magic/api.js';

test('level 6: every room as designed and calibrated', () => {
  const g = game();
  // the hole: the pause, its hole alone, where the draught goes out
  checkRoom(g, 6, 'nw', { kind: 'hole', ground: [['hole', 3, 3], ['nostril', 0, 2], ['grass', 1, 1]], empty: true });
  // the deep water: the lake, the island, the seals hauled out on it, the plain crystal, the vest
  const lake = checkRoom(g, 6, 'n', {
    kind: 'deepWater',
    ground: [['deepWater', 1, 1], ['deepWater', 3, 4], ['floor', 3, 1], ['floor', 2, 2], ['floor', 3, 2], ['floor', 4, 2], ['floor', 5, 3]],
    fx: [['crystal', 3, 3, { size: 'plain' }]],
    animals: [['seal', 3, 1, { asleep: true }], ['seal', 2, 2, { asleep: true }], ['seal', 4, 2, { asleep: true }]],
    bodies: 3,
    things: [['lifeVest', 5, 3], ['redBranch', 5, 4]],
    stocks: ['fish', 'constantFish'],
    plants: [],
  });
  assert.equal(holdings(lake).find((it) => it.key === 'redBranch').where, 'sunk', 'dive for the red branch');
  assert.ok(!lake.animals.some((a) => a.x === 3 && a.y === 2), 'the landing on the island clear');
  // the soft grass: the stairs up, glowing grass, the lantern, the cock and two hens, the pack
  const grass = checkRoom(g, 6, 'ne', {
    kind: 'softGrass',
    ground: [['upstairs', 4, 0], ['nostril', 6, 2]],
    animals: [['solarBird', 1, 5]],
    bodies: 3,
    things: [['backpack', 1, 1], ['lantern', 5, 5]],
  });
  assert.equal(grass.grassAt[idx(2, 1)], 'glowing');
  assert.deepEqual(grass.lanterns.map((l) => [l.x, l.y]), [[6, 4]]);
  assert.ok(!holdings(grass).some((it) => it.x === 4 && it.y === 1) && !grass.animals.some((a) => a.x === 4 && a.y === 1), 'the foot of the stairs clear');
  assert.ok(grass.animals.every((a) => a.kind === 'solarBird' && a.sys.animals.group === grass.animals[0].id), 'one flock: a cock and two hens');
  assert.deepEqual(lordPlaces(grass, 'impersonalGuide'), [[5, 1], [3, 1], [4, 2], [5, 2], [3, 2]], 'the Guide beside the foot of the stairs');
  // the hole over the rift: the fox, remains dressed for the wet, the box with its stick
  const hole = checkRoom(g, 6, 'w', {
    kind: 'hole',
    ground: [['hole', 3, 3], ['bones', 1, 5]],
    animals: [['fox', 5, 1, { asleep: true }]],
    bodies: 1,
    remains: [[1, 5]],
    things: [['pants', 1, 4, { ruin: 1 }], ['raincoat', 1, 4, { ruin: 1 }], ['rubberBoots', 1, 4, { ruin: 1 }], ['hatchet', 2, 4, { ruin: 1 }], ['box', 2, 5], ['dynamite', 2, 5], ['torch', 1, 1]],
  });
  assert.deepEqual(hole.animals[0].roam.map((p) => PLACES[p]), ['w', 'nw', 'c', 'n', 'ne'], 'the fox roams to the hens');
  // the dark mirror: the pool, the beasts of the tower, the line and the net
  const pool = checkRoom(g, 6, 'c', {
    kind: 'darkMirror',
    ground: [['shallowWater', 2, 2], ['deepWater', 3, 3], ['reeds', 1, 1], ['reeds', 5, 5]],
    animals: [['beastOfTower', 1, 4, { asleep: true }], ['beastOfTower', 3, 5, { asleep: true }]],
    bodies: 2,
    things: [['fishingLine', 1, 2], ['handNet', 5, 2]],
    stocks: ['fish', 'leeches', 'mosquitoes', 'ephemeralFlies'],
    plants: [['caspetres', 5, 4]],
  });
  assert.deepEqual(pool.lanterns.map((l) => [l.x, l.y]), [[2, 0]]);
  // the fertile ground, the rich room: the hive, the flesh flower, the pool, its small things
  const garden = checkRoom(g, 6, 'e', {
    kind: 'fertileGround',
    ground: [['gardenPlants', 1, 1], ['shallowWater', 1, 5], ['shallowWater', 2, 5], ['grass', 3, 3]],
    fx: [['hive', 5, 1, { honey: 2, left: 6 }]],
    animals: [['fleshFlower', 4, 4]],
    bodies: 1,
    things: [['sickle', 2, 1]],
    stocks: ['bees', 'amorousBeetles', 'leafWorms', 'cicadas'],
    plants: [['redGrass', 2, 4], ['birdFlower', 3, 3], ['kingHerb', 5, 5], ['fortuneHerb', 5, 3]],
  });
  assert.equal(garden.pass.s.kind, 'door');
  // the kitchen: the refrigerator on 3 with cheese and leftovers, the table, the chest, the pot
  const kitchen = checkRoom(g, 6, 'sw', {
    kind: 'kitchen',
    fx: [['refrigerator', 1, 2, { battery: { charges: 3 } }], ['table', 3, 3], ['chest', 5, 2]],
    things: [['pot', 4, 3]],
    bodies: 0,
  });
  assert.deepEqual(kitchen.fx[idx(1, 2)].items.map((it) => it.key), ['cheese', 'leftovers']);
  assert.deepEqual(kitchen.fx[idx(5, 2)].items.map((it) => it.key), ['pamphletAwareGaze', 'firstPrayerBook', 'cooler', 'knife', 'matches', 'vial', 'plasticBag']);
  // the tower: the stairs down, one who got past the sleeper, the rope ladder; the step-in clear
  const tower = checkRoom(g, 6, 's', {
    kind: 'tower',
    ground: [['stairs', 3, 6], ['bones', 2, 4]],
    remains: [[2, 4]],
    things: [['woodenShield', 1, 4], ['mailShirt', 2, 5], ['staff', 1, 5, { ruin: 1 }], ['belt', 1, 3, { ruin: 1 }], ['bottle', 2, 3], ['ropeLadder', 5, 5]],
    bodies: 0,
  });
  assert.ok(!holdings(tower).some((it) => it.x === 3 && it.y === 5), 'the step-in clear');
  // the house of health: the healing machine on 4, the chest of cures, the flute
  const health = checkRoom(g, 6, 'se', {
    kind: 'houseOfHealth',
    fx: [['healingMachine', 2, 2, { battery: { charges: 4 } }], ['chest', 4, 4]],
    things: [['flute', 4, 2]],
    bodies: 0,
  });
  const cures = health.fx[idx(4, 4)].items;
  assert.deepEqual(cures.map((it) => it.key), ['secondVitalBook', 'bandage', 'pills', 'sewingKit', 'jar', 'flask', 'candle', 'vial']);
  assert.ok(cures.find((it) => it.key === 'jar').holes, 'a jar with holes in its lid');
});

test('level 6: the economy of opus-levels 4.1 and 4.2, and the animals of the calibration', () => {
  const g = game();
  const level = g.levels[6];
  const e = economy(level);
  assert.equal(e.meals, 2, 'cheese and leftovers');
  assert.deepEqual(e.batteries, ['healingMachine 4', 'refrigerator 3']);
  assert.equal(e.ropes, 0);
  assert.deepEqual(e.hanging, []);
  assert.equal(e.ladders, 1, 'the rope ladder');
  assert.equal(e.hooks, 0);
  assert.equal(e.dynamite, 1);
  assert.deepEqual(e.crystals, ['plain'], '3 love in crystals');
  assert.deepEqual(e.machines, ['healingMachine', 'refrigerator']);
  assert.equal(e.beds, 0);
  assert.equal(e.keys, 0);
  assert.deepEqual(e.books, ['firstPrayerBook', 'pamphletAwareGaze', 'secondVitalBook'], 'the aware gaze, the first of prayer, the second of vital magic');
  assert.deepEqual(e.stones, ['redBranch']);
  assert.deepEqual(e.plants, ['birdFlower', 'caspetres', 'fortuneHerb', 'kingHerb', 'redGrass']);
  checkBooks(level);
  // lanterns in the soft grass, the pool, the garden, the tower and the two built rooms
  assert.deepEqual(level.rooms.filter((r) => r.lanterns.length).map((r) => PLACES[r.id]).sort(), ['c', 'e', 'ne', 's', 'se', 'sw']);
  assert.deepEqual(census(level), { bodies: 10, kinds: 5, whole: 20 });
});

test('level 6: every way out lands where it should; the stairs lead back up', () => {
  const g = game();
  assert.deepEqual(downStairs(g, 6, 's', 3, 6), [7, 's', 3, 5], 'down to the strong water');
  act(g, { type: 'move', dir: 's' });
  assert.deepEqual([g.depth, PLACES[g.room], g.x, g.y], [6, 's', 3, 5], 'back up them');
  const nw = roomOf(g, 6, 'nw').hole.out;
  assert.deepEqual(downHole(g, 6, 'nw', 3, 3, [nw.x, nw.y]), [7, 'nw', 3, 3], 'onto level 7\'s sand');
  const w = roomOf(g, 6, 'w').hole.out;
  assert.deepEqual(downHole(g, 6, 'w', 3, 3, [w.x, w.y]), [7, 'w', 3, 3], 'beside level 7\'s rift');
});

test('level 6: the beast of the tower sleeps across the way to the stairs; the lake and the pool stay deep', () => {
  const g = game();
  // from the reed bank, the way into the south passage is through the sleeper
  goToLevel(g, 6, PLACES.indexOf('c'), 2, 5);
  act(g, { type: 'move', dir: 'e' });
  assert.deepEqual([g.room, g.x, g.y], [PLACES.indexOf('c'), 2, 5], 'not past it');
  assert.ok(g.event, 'its page');
  g.event = null;
  // waiting on the level, the deep water keeps its level beside the dry rooms
  goToLevel(g, 6, PLACES.indexOf('sw'), 2, 4);
  for (let k = 0; k < 120; k++) {
    g.hp = g.maxHp;
    act(g, { type: 'wait' });
  }
  const lake = roomOf(g, 6, 'n');
  const pool = roomOf(g, 6, 'c');
  assert.equal(lake.water.level, 2);
  assert.equal(waterAt(lake, idx(3, 4)), 'deep', 'the lake deep');
  assert.equal(waterAt(pool, idx(3, 3)), 'deep', 'the pool deep at the middle');
  assert.equal(waterAt(pool, idx(2, 2)), 'shallow', 'and shallow round it');
  for (const p of ['nw', 'ne', 'w', 's']) assert.ok(roomOf(g, 6, p).t.every((t, i) => waterAt(roomOf(g, 6, p), i) === 'dry'), `${p} stays dry`);
});

test('level 6: every room joined: from every passage and arrival, every room, way and fixture', () => {
  const g = game();
  const n = checkJoined(g.levels[6], [
    { place: PLACES.indexOf('ne'), x: 4, y: 1 },
    { place: PLACES.indexOf('e'), x: 3, y: 3 },
    { place: PLACES.indexOf('n'), x: 3, y: 2 },
  ]);
  assert.equal(n, 11, `${n} ways and fixtures`);
});

test('level 6: three thousand turns of play break nothing', () => {
  const { turns } = longRun(6, 1, 3000, { kit: [{ key: 'shirt', at: 'worn', inHand: false }, { key: 'knife', at: 'hand', inHand: true }] });
  assert.ok(turns >= 3000, `${turns} turns`);
});

test('level 6: the books read where they lie: the aware gaze at the kitchen table, the second book of vital magic in its school\'s red', () => {
  const g = game();
  g.items = [{ key: 'pants', at: 'worn', inHand: false }];
  takeFrom(g, 6, 'sw', [5, 2], [4, 2], 'pamphletAwareGaze');
  goToLevel(g, 6, PLACES.indexOf('sw'), 3, 2);
  g.event = null;
  act(g, { type: 'menu', id: 'inv' });
  act(g, { type: 'choose', index: view(g).event.options.findIndex((o) => o.label === TEXT.items.thing.pamphletAwareGaze) });
  const t0 = g.turn;
  act(g, { type: 'choose', index: view(g).event.options.findIndex((o) => o.label === 'read') });
  assert.equal(magic.knownOf(g, 'awareGaze'), 'dim', 'its act read');
  assert.ok(g.turn > t0, 'a night (half at the table) gone');
  const g2 = game();
  g2.items = [{ key: 'pants', at: 'worn', inHand: false }];
  const book = takeFrom(g2, 6, 'se', [4, 4], [4, 3], 'secondVitalBook');
  assert.equal(book.color, 'red');
});

test('level 6: the Guide comes to the foot of the stairs up; the fortune herb picked whole only with the garden\'s lantern out', () => {
  const { L, room } = guideComes(6, 'ne', [1, 3]);
  assert.equal(L.depth, 6);
  assert.equal(L.room, room.id);
  assert.deepEqual([L.x, L.y], [5, 1], 'beside the foot of the stairs');
  // the fortune herb, picked in the lantern's light: dry
  const g = game();
  g.items = [{ key: 'pants', at: 'worn', inHand: false }];
  goToLevel(g, 6, PLACES.indexOf('e'), 5, 3);
  assert.ok(abilityIds(g).includes('matter.pick'));
  act(g, { type: 'ability', id: 'matter.pick' });
  assert.ok(g.items.find((it) => it.key === 'fortuneHerb')?.dry, 'picked in the light, it comes up dry');
  // with the lantern beside it put out, a fresh one (the other picked plant has not borne again)
  const g2 = game();
  g2.items = [{ key: 'pants', at: 'worn', inHand: false }];
  goToLevel(g2, 6, PLACES.indexOf('e'), 5, 3);
  keep(g2);
  act(g2, { type: 'ability', id: 'environment.lantern' });
  assert.equal(roomOf(g2, 6, 'e').lanterns[0].lit, false, 'the lantern put out');
  act(g2, { type: 'ability', id: 'matter.pick' });
  const herb = g2.items.find((it) => it.key === 'fortuneHerb');
  assert.ok(herb && !herb.dry, 'picked in the dark, it is whole');
});
