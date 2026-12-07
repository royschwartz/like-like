// Level 4, the black sand (spec/opus-levels.md section 3, calibrated by spec/opus-fill/level-04.md):
// every room as designed, the level's economy (opus-levels 4.1, 4.2), every way into it and out of it
// landing where it should, every room joined, and a long run of play on it.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { act, view } from '../src/game.js';
import { TEXT } from '../src/text.js';
import { goToLevel } from '../src/core/ways.js';
import { game, roomOf, checkRoom, economy, census, checkJoined, downStairs, downHole, downSlope, longRun, holdings, lordPlaces, guideComes, PLACES } from './level-04.kit.mjs';
import { abilityIds } from '../src/core/abilities.js';
import { plantAt } from '../src/sys/matter/plants.js';

test('level 4: every room as designed and calibrated', () => {
  const g = game();
  // the ruin: the slope, the jealous cat on the rubble, scorpions, a miner's kit by his remains
  checkRoom(g, 4, 'nw', {
    kind: 'ruin',
    ground: [['slope', 3, 3], ['bones', 1, 3], ['rubble', 1, 1]],
    animals: [['jealousCat', 5, 1, { asleep: true }]],
    bodies: 1,
    remains: [[1, 3]],
    things: [
      ['jawTrap', 1, 2, { ruin: 1 }], ['hardHat', 2, 2, { ruin: 1 }], ['pickaxe', 1, 4, { ruin: 1 }],
      ['moonStone', 1, 5, { hidden: true }], ['magneticStone', 5, 5, { hidden: true }],
    ],
    stocks: ['scorpions'],
    plants: [],
  });
  // the floor of bones, the cache: the pack, the battery, two sets of remains and their kit
  const bones = checkRoom(g, 4, 'n', {
    kind: 'floorOfBones',
    animals: [['darkDog', 3, 2, { asleep: true }]],
    bodies: 3,
    remains: [[3, 5], [1, 3]],
    things: [
      ['battery', 2, 1, { charges: 8 }], ['dagger', 3, 4], ['throwingKnife', 2, 5], ['throwingKnife', 4, 5],
      ['steelSpear', 2, 4, { ruin: 1 }], ['club', 4, 4, { ruin: 1 }], ['flask', 1, 2], ['sledgehammer', 1, 4],
      ['filter', 2, 2], ['gasMask', 2, 3, { ruin: 1 }],
    ],
    stocks: ['beetles', 'fleas'],
    plants: [['deadFlower', 5, 4], ['blackCap', 1, 1]],
  });
  assert.ok(bones.animals.every((a) => a.kind === 'darkDog' && a.sys.animals.group === bones.animals[0].id), 'one pack');
  assert.equal(bones.pass.s.kind, 'secret', 'the thin wall to the snare');
  // the narrow room: the pause, its stairs alone
  const narrow = checkRoom(g, 4, 'ne', { kind: 'narrowRoom', ground: [['upstairs', 6, 3]], empty: true });
  assert.equal(narrow.pass.s.kind, 'narrow');
  // the abyss: the ledge, the plain crystal, a light-bearer's leavings
  checkRoom(g, 4, 'w', {
    kind: 'abyss',
    ground: [['abyss', 2, 2], ['abyss', 4, 4], ['floor', 1, 1]],
    fx: [['crystal', 1, 5, { size: 'plain' }]],
    remains: [[5, 2]],
    things: [['torch', 4, 1, { burnt: 200, ruin: 1 }], ['boots', 5, 3, { ruin: 1 }], ['lampOil', 5, 1]],
    plants: [['illioris', 1, 4]],
    bodies: 0,
  });
  // the snare: webs, and what they hold
  const snare = checkRoom(g, 4, 'c', {
    kind: 'snare',
    ground: [['web', 1, 1], ['web', 3, 3], ['floor', 3, 1]],
    things: [['candle', 1, 1], ['box', 3, 2], ['dynamite', 3, 2], ['workGloves', 5, 3]],
    stocks: ['hangedSpiders', 'flies', 'poorMoths'],
    bodies: 0,
  });
  assert.equal(holdings(snare).find((it) => it.key === 'dynamite').where, 'inside', 'the stick in the box');
  // the thirsty sand: the pair of thirst serpents hidden, a dance spider, what the sand swallowed
  checkRoom(g, 4, 'e', {
    kind: 'thirstySand',
    ground: [['sand', 3, 3], ['sand', 1, 1]],
    animals: [['thirstSerpent', 1, 5, { hidden: true }], ['thirstSerpent', 5, 1, { hidden: true }]],
    bodies: 2,
    things: [['lid', 4, 2, { hidden: true }], ['matches', 2, 4, { hidden: true }]],
    stocks: ['danceSpiders'],
    plants: [['fullRoot', 1, 1]],
  });
  // the hole: the short rope hanging, the pigs, the ant heap and its small lion, the hook
  const hole = checkRoom(g, 4, 'sw', {
    kind: 'hole',
    ground: [['hole', 2, 2], ['antHeap', 3, 4]],
    animals: [['earthlyPig', 5, 5]],
    bodies: 2,
    things: [['hook', 4, 1]],
    stocks: ['ants', 'smallLions'],
    plants: [],
  });
  assert.deepEqual(lordPlaces(hole, 'impersonalGuide'), [[3, 2], [2, 1], [3, 3], [3, 1], [1, 1]], 'the Guide at the edge of the hole');
  assert.equal(hole.hole.rope, 'down');
  assert.deepEqual([hole.hole.tiedTo.yards, hole.hole.tiedTo.ruin], [3, 1], 'the short rope, fair');
  // the white field: salt, the remains it kept, their food in a sack, vessels to carry salt in
  const salt = checkRoom(g, 4, 's', {
    kind: 'whiteField',
    ground: [['saltCrust', 1, 1], ['bones', 3, 3]],
    remains: [[3, 3]],
    things: [['sack', 3, 4], ['bottle', 2, 2], ['pants', 4, 3], ['rag', 2, 4], ['plasticBag', 3, 2], ['jar', 4, 2], ['vial', 2, 3]],
    plants: [['desertHerb', 1, 5]],
    bodies: 0,
  });
  const sack = holdings(salt).find((it) => it.key === 'sack');
  assert.deepEqual(sack.inside.map((it) => it.key), ['canOfBeans', 'crackers', 'crackers', 'chocolate', 'soda', 'driedMeat']);
  assert.equal(salt.pass.e.kind, 'rubble', 'the rubble-choked way to the villi');
  // the villi: the small crystal, the dormouse asleep at its nest, the bow and its arrows
  checkRoom(g, 4, 'se', {
    kind: 'villi',
    ground: [['villi', 3, 3]],
    fx: [['crystal', 5, 5, { size: 'small' }]],
    animals: [['dormouse', 5, 1, { asleep: true }]],
    bodies: 1,
    things: [['bow', 1, 1], ['arrows', 2, 1, { count: 6 }]],
    plants: [],
  });
  // no room of the level holds a book: no square of it is lit (part 02's rule)
  assert.deepEqual(economy(g.levels[4]).books, []);
});

test('level 4: the economy of opus-levels 4.1 and 4.2, and the animals of the calibration', () => {
  const g = game();
  const level = g.levels[4];
  const e = economy(level);
  assert.equal(e.meals, 3, 'three ready-made meals, in the sack');
  assert.deepEqual(e.batteries, ['loose 8']);
  assert.equal(e.ropes, 0);
  assert.deepEqual(e.hanging, [{ yards: 3, ruin: 1 }], 'the short rope, fair, hanging');
  assert.equal(e.ladders, 0);
  assert.equal(e.hooks, 1);
  assert.equal(e.dynamite, 1);
  assert.deepEqual(e.crystals, ['plain', 'small'], '4 love in crystals');
  assert.deepEqual(e.machines, []);
  assert.equal(e.beds, 0);
  assert.equal(e.keys, 0);
  assert.deepEqual(e.books, [], 'no book: no lit square');
  assert.deepEqual(e.stones, ['magneticStone', 'moonStone'], 'the cat\'s two');
  assert.deepEqual(e.plants, ['blackCap', 'deadFlower', 'desertHerb', 'fullRoot', 'illioris']);
  // no lantern, no glowing plant, no water, no draught, no stairs down
  for (const room of level.rooms) {
    assert.equal(room.lanterns.length, 0, `${PLACES[room.id]}: no lantern`);
    assert.ok(!room.t.includes('nostril'), `${PLACES[room.id]}: no draught`);
    assert.ok(!room.water || !room.water.level, `${PLACES[room.id]}: no water`);
    assert.ok(!Object.values(room.grassAt ?? {}).includes('glowing'));
  }
  assert.equal(level.stairs.filter((s) => s.way === 'down').length, 0, 'no stairs down');
  assert.deepEqual(census(level), { bodies: 9, kinds: 5, whole: 15 });
});

test('level 4: every way in lands where it should, and every way out', () => {
  const g = game();
  // in: the stairs from level 3, and level 3's two holes
  assert.deepEqual(downStairs(g, 3, 'ne', 6, 3), [4, 'ne', 5, 3]);
  const l3e = roomOf(g, 3, 'e').hole.out;
  assert.deepEqual(downHole(g, 3, 'e', 3, 3, [l3e.x, l3e.y]), [4, 'e', 3, 3], 'onto the sand');
  const l3se = roomOf(g, 3, 'se').hole.out;
  assert.deepEqual(downHole(g, 3, 'se', 3, 3, [l3se.x, l3se.y]), [4, 'se', 3, 3], 'onto the villi');
  // back up the stairs
  goToLevel(g, 4, PLACES.indexOf('ne'), 5, 3);
  act(g, { type: 'move', dir: 'e' });
  assert.deepEqual([g.depth, PLACES[g.room], g.x, g.y], [3, 'ne', 5, 3]);
  // out: the slope, down and up again, loud
  const [d, p, x, y] = downSlope(g, 4, 'nw', 3, 3, [2, 3]);
  assert.deepEqual([d, p], [5, 'nw'], 'down the slope to the hidden fire');
  assert.ok(Math.max(Math.abs(x - 3), Math.abs(y - 3)) <= 1, 'beside the slope\'s foot');
  act(g, { type: 'move', dir: x < 3 ? 'e' : x > 3 ? 'w' : y < 3 ? 's' : 'n' });
  if (g.depth === 5) {
    // a diagonal start: step straight beside the foot first
    goToLevel(g, 5, PLACES.indexOf('nw'), 2, 3);
    act(g, { type: 'move', dir: 'e' });
  }
  assert.deepEqual([g.depth, PLACES[g.room]], [4, 'nw'], 'back up the slope');
  // the abyss: over the ledge from any side, onto the same square of the field of ashes
  assert.deepEqual(downHole(g, 4, 'w', 2, 2, [1, 2]), [5, 'w', 2, 2]);
  assert.deepEqual(downHole(g, 4, 'w', 4, 4, [5, 4]), [5, 'w', 4, 4]);
  assert.deepEqual(downHole(g, 4, 'w', 3, 4, [3, 5]), [5, 'w', 3, 4]);
  // the bare hole with the short rope: down it, onto the bare rock by the lake of fire, and up
  const sw = roomOf(g, 4, 'sw');
  assert.equal(sw.hole.out.x + 1, 2);
  goToLevel(g, 4, PLACES.indexOf('sw'), 1, 2);
  act(g, { type: 'move', dir: 'e' });
  assert.equal(g.event?.id, 'hole');
  assert.ok(view(g).event.options.some((o) => o.label === TEXT.hole.climb), 'the rope to climb down');
  act(g, { type: 'choose', index: view(g).event.options.findIndex((o) => o.label === TEXT.hole.climb) });
  assert.deepEqual([g.depth, PLACES[g.room], g.x, g.y], [5, 'sw', 2, 2], 'at the rope\'s foot');
  g.energy = 8;
  act(g, { type: 'ability', id: 'climb' });
  assert.deepEqual([g.depth, PLACES[g.room], g.x, g.y], [4, 'sw', 1, 2], 'back up the rope');
});

test('level 4: every room joined: from every passage and arrival, every room, way and fixture', () => {
  const g = game();
  const n = checkJoined(g.levels[4], [
    { place: PLACES.indexOf('ne'), x: 5, y: 3 },
    { place: PLACES.indexOf('e'), x: 3, y: 3 },
    { place: PLACES.indexOf('se'), x: 3, y: 3 },
  ]);
  assert.equal(n, 15, `${n} ways and fixtures`);
});

test('level 4: three thousand turns of play break nothing', () => {
  const { turns } = longRun(4, 1, 3000, { kit: [{ key: 'torch', at: 'hand', inHand: true, lit: true }, { key: 'pants', at: 'worn', inHand: false }] });
  assert.ok(turns >= 3000, `${turns} turns`);
});

test('level 4: part 04\'s things where they lie: the cat\'s stones felt for in the rubble, the full root dug, villi by the handful', () => {
  const g = game();
  g.items = [{ key: 'pants', at: 'worn', inHand: false }];
  // the moon stone, buried at the ruin's (1, 5): three turns standing on it bring it up
  goToLevel(g, 4, PLACES.indexOf('nw'), 1, 5);
  for (let k = 0; k < 3; k++) act(g, { type: 'wait' });
  assert.ok(g.items.some((it) => it.key === 'moonStone') || holdings(roomOf(g, 4, 'nw')).some((it) => it.key === 'moonStone' && !it.hidden), 'the moon stone found');
  // the full root, dug where it grows in the sand
  g.items = [{ key: 'pants', at: 'worn', inHand: false }];
  goToLevel(g, 4, PLACES.indexOf('e'), 1, 1);
  assert.ok(abilityIds(g).includes('matter.dig'), 'dig is offered on the full root');
  g.energy = 8;
  act(g, { type: 'ability', id: 'matter.dig' });
  for (let k = 0; k < 10 && !g.items.some((it) => it.key === 'fullRoot'); k++) act(g, { type: 'wait' });
  assert.ok(g.items.some((it) => it.key === 'fullRoot'), 'the full root in hand');
  assert.ok(!plantAt(roomOf(g, 4, 'e'), 1, 1), 'dug: gone until it comes up again');
  // the villi give a handful (violet, slight)
  g.items = [{ key: 'pants', at: 'worn', inHand: false }];
  goToLevel(g, 4, PLACES.indexOf('se'), 3, 3);
  assert.ok(abilityIds(g).includes('matter.handful'), 'a handful of villi offered');
  act(g, { type: 'ability', id: 'matter.handful' });
  assert.ok(g.items.some((it) => it.key === 'villi' && it.color === 'violet'));
});

test('level 4: the Guide comes to its crossing, the edge of the rope hole, and stands where the file says', () => {
  const { L, room } = guideComes(4, 'sw', [5, 4]);
  assert.equal(L.depth, 4);
  assert.equal(L.room, room.id);
  assert.deepEqual([L.x, L.y], [3, 2], 'east of the hole');
  assert.equal(Math.max(Math.abs(L.x - room.hole.x), Math.abs(L.y - room.hole.y)), 1, 'at its edge');
});
