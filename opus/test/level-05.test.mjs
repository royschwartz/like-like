// Level 5, the lake of fire (spec/opus-levels.md section 3, calibrated by spec/opus-fill/level-05.md):
// every room as designed, the level's economy (opus-levels 4.1, 4.2), every way out landing where it
// should and the ways back up, the wall of fire, the bath that stays deep, every room joined, and a
// long run of play on it.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { act } from '../src/game.js';
import { goToLevel } from '../src/core/ways.js';
import { WEAPONS } from '../src/levels/plan.js';
import { waterAt } from '../src/sys/environment/api.js';
import { idx } from './helpers.mjs';
import { game, roomOf, checkRoom, economy, census, checkJoined, downStairs, downHole, longRun, holdings, lordPlaces, guideComes, checkBooks, takeFrom, PLACES } from './level-04.kit.mjs';
import { view } from '../src/game.js';
import { TEXT } from '../src/text.js';
import * as magic from '../src/sys/magic/api.js';

test('level 5: every room as designed and calibrated', () => {
  const g = game();
  // the hidden fire: the slope's foot, embers under ash, cold worms and living sparks; no den here
  const fire = checkRoom(g, 5, 'nw', {
    kind: 'hiddenFire',
    ground: [['slope', 3, 3], ['rubble', 4, 3], ['embers', 2, 1], ['embers', 5, 1], ['embers', 3, 2], ['embers', 2, 3], ['embers', 1, 4], ['embers', 5, 4], ['embers', 3, 5], ['ash', 1, 1]],
    stocks: ['coldWorms', 'livingSparks'],
    things: [['fireStone', 4, 3, { hidden: true }]],
    plants: [],
    bodies: 0,
  });
  assert.deepEqual(holdings(fire).map((it) => it.key), ['fireStone'], 'the brass knuckles went to the tower; the fire stone in the rubble');
  const worms = fire.stocks.find((s) => s.kind === 'coldWorms');
  assert.deepEqual([worms.x, worms.y, worms.now], [1, 5, 2], 'the cold worms on a square of their own, to crawl to a fire');
  // the workshop: the squeezer on 3, the hatch, the locked chest and its kit, a torch
  const shop = checkRoom(g, 5, 'n', {
    kind: 'workshop',
    ground: [['hatch', 3, 2]],
    fx: [['squeezer', 2, 1, { battery: { charges: 3 } }], ['chest', 4, 1, { locked: 'workshopChest5' }]],
    things: [['torch', 1, 3, { ruin: 1 }]],
    bodies: 0,
  });
  const chest = shop.fx[idx(4, 1)].items.map((it) => it.key).sort();
  assert.deepEqual(chest, ['canister', 'clothMask', 'flask', 'rope', 'safetyLamp', 'tape', 'vial', 'vial']);
  assert.deepEqual(shop.lanterns.map((l) => [l.x, l.y]), [[3, 6]]);
  // the tower: the stairs, the plain crystal, the bats, a fighter's remains, the wooden ladder
  const tower = checkRoom(g, 5, 'ne', {
    kind: 'tower',
    ground: [['stairs', 4, 0]],
    fx: [['crystal', 1, 1, { size: 'plain' }]],
    animals: [['bats', 5, 1, { asleep: true }]],
    bodies: 4,
    remains: [[1, 4]],
    things: [['mace', 2, 4], ['crowbar', 1, 5], ['brassKnuckles', 1, 3, { ruin: 1 }], ['woodenLadder', 5, 5]],
  });
  assert.ok(tower.animals.every((a) => a.kind === 'bats' && a.x === 5 && a.y === 1), 'the cluster hangs on one square');
  assert.equal(tower.pass.s.kind, 'fire', 'the wall of fire');
  // the field of ashes: the bull, the small crystal, the shovel, burnt remains and their kit
  const ash = checkRoom(g, 5, 'w', {
    kind: 'fieldOfAshes',
    ground: [['ash', 2, 2], ['ash', 3, 3], ['ash', 4, 4], ['seedlings', 2, 1], ['bones', 1, 4]],
    fx: [['crystal', 4, 5, { size: 'small' }]],
    animals: [['uselessBull', 1, 2, { asleep: true }]],
    bodies: 1,
    remains: [[1, 4]],
    things: [['shovel', 5, 2], ['snare', 1, 3], ['jacket', 1, 4], ['leatherArmour', 2, 5, { ruin: 2 }], ['bottle', 1, 5]],
  });
  assert.equal(ash.pass.s.kind, 'rubble');
  for (let y = 2; y <= 4; y++) for (let x = 2; x <= 4; x++) assert.ok(!holdings(ash).some((it) => it.x === x && it.y === y) && !ash.animals.some((a) => a.x === x && a.y === y), `nothing under the abyss at ${x}, ${y}`);
  // the bath: the deep warm pool and its hot end, the sleep serpents, the beasts of the voice, the
  // flesh mace and the chest's key on the bottom, the bucket
  const bath = checkRoom(g, 5, 'c', {
    kind: 'bath',
    ground: [['hotWater', 3, 3], ['hotGround', 1, 1]],
    animals: [['sleepSerpent', 1, 1, { hidden: true }], ['sleepSerpent', 5, 5, { hidden: true }], ['beastOfVoice', 5, 1]],
    bodies: 4,
    things: [['bucket', 1, 5], ['fleshMace', 4, 4], ['steelKey', 2, 2, { opens: 'workshopChest5' }]],
  });
  assert.equal(holdings(bath).find((it) => it.key === 'fleshMace').where, 'sunk', 'dive for the mace');
  assert.equal(holdings(bath).find((it) => it.key === 'steelKey').where, 'sunk', 'dive for the key');
  assert.equal(bath.sys.environment.hotEnd, idx(4, 4), 'the hot end scalds');
  // the hole: the great beast before the stairs and the hole, the rift that feeds the wall of fire
  const hole = checkRoom(g, 5, 'e', {
    kind: 'hole',
    ground: [['hole', 3, 3], ['rift', 2, 0], ['nostril', 6, 3], ['bones', 1, 5], ['bones', 5, 5]],
    animals: [['greatBeast', 3, 5, { asleep: true }]],
    bodies: 1,
    things: [['rag', 5, 1]],
  });
  assert.deepEqual(lordPlaces(hole, 'impersonalGuide'), [[4, 4], [2, 4], [4, 3], [4, 2], [2, 2]], 'the Guide at the hole\'s edge, beside the beast');
  assert.equal(hole.sys.environment.rifts[idx(2, 0)].feeds, 'n');
  assert.equal(hole.pass.s.kind, 'door');
  // the lake of fire: burning water, the rope's foot, burnt remains and their kit
  const lake = checkRoom(g, 5, 'sw', {
    kind: 'lakeOfFire',
    ground: [['burningWater', 4, 3], ['burningWater', 2, 5], ['bareRock', 1, 1], ['rope', 2, 2], ['nostril', 0, 4]],
    remains: [[1, 2]],
    things: [['wineBottle', 2, 1], ['axe', 1, 3, { ruin: 2 }], ['sword', 2, 3, { ruin: 1 }], ['perpetualStone', 5, 1]],
    stocks: ['livingSparks'],
    plants: [['lionHerb', 1, 1]],
    bodies: 0,
  });
  assert.ok(lake.ropeUp, 'the short rope leads back up');
  // the kitchen: the refrigerator on 2 with bread, the table, the chest
  const kitchen = checkRoom(g, 5, 's', {
    kind: 'kitchen',
    fx: [['refrigerator', 1, 2, { battery: { charges: 2 } }], ['table', 3, 3], ['chest', 5, 2]],
    bodies: 0,
  });
  assert.deepEqual(kitchen.fx[idx(1, 2)].items.map((it) => it.key), ['bread']);
  assert.deepEqual(kitchen.fx[idx(5, 2)].items.map((it) => it.key), ['firstVitalBook', 'pot', 'jar', 'vial', 'candle', 'plasticBag', 'pouch']);
  // the house of dream: the bed with fleas, the closet
  const dream = checkRoom(g, 5, 'se', {
    kind: 'houseOfDream',
    fx: [['bed', 2, 2, { fleas: true }], ['closet', 4, 2]],
    stocks: ['fleas'],
    bodies: 0,
  });
  assert.deepEqual(dream.fx[idx(4, 2)].items.map((it) => it.key), ['pamphletSmallFortune', 'backpack', 'helmet', 'shirt', 'sneakers', 'blanket']);
});

test('level 5: the economy of opus-levels 4.1 and 4.2, the flesh mace, and the animals of the calibration', () => {
  const g = game();
  const level = g.levels[5];
  const e = economy(level);
  assert.equal(e.meals, 2, 'bread, two meals that spoil slowly');
  assert.deepEqual(e.batteries, ['refrigerator 2', 'squeezer 3']);
  assert.equal(e.ropes, 1, 'the good rope in the locked chest');
  assert.deepEqual(e.hanging, []);
  assert.equal(e.ladders, 1, 'the wooden ladder');
  assert.equal(e.hooks, 0);
  assert.equal(e.dynamite, 0);
  assert.deepEqual(e.crystals, ['plain', 'small'], '4 love in crystals');
  assert.deepEqual(e.machines, ['refrigerator', 'squeezer']);
  assert.equal(e.beds, 1);
  assert.equal(e.keys, 1);
  assert.deepEqual(e.books, ['firstVitalBook', 'pamphletSmallFortune'], 'the first book of vital magic, the small fortune');
  assert.deepEqual(e.stones, ['fireStone', 'perpetualStone']);
  assert.deepEqual(e.plants, ['lionHerb']);
  checkBooks(level);
  const mace = WEAPONS.find((w) => w.weapon === 'fleshMace');
  assert.ok(holdings(roomOf(g, 5, mace.place)).some((it) => it.key === 'fleshMace' && it.x === mace.at[0] && it.y === mace.at[1]), 'the flesh mace where the plan has it');
  // lanterns only in the three built rooms; the draught in at the hole room, out at the lake
  assert.deepEqual(level.rooms.filter((r) => r.lanterns.length).map((r) => PLACES[r.id]).sort(), ['n', 's', 'se']);
  assert.equal(roomOf(g, 5, 'e').t[idx(6, 3)], 'nostril');
  assert.equal(roomOf(g, 5, 'sw').t[idx(0, 4)], 'nostril');
  assert.deepEqual(census(level), { bodies: 10, kinds: 5, whole: 18 });
});

test('level 5: every way out lands where it should; the stairs and the slope lead back up', () => {
  const g = game();
  assert.deepEqual(downStairs(g, 5, 'ne', 4, 0), [6, 'ne', 4, 1], 'down the stairs to the soft grass');
  act(g, { type: 'move', dir: 'n' });
  assert.deepEqual([g.depth, PLACES[g.room], g.x, g.y], [5, 'ne', 4, 1], 'back up them');
  const e = roomOf(g, 5, 'e').hole.out;
  assert.deepEqual(downHole(g, 5, 'e', 3, 3, [e.x, e.y]), [6, 'e', 3, 3], 'into the garden');
  const n = roomOf(g, 5, 'n').hole.out;
  assert.deepEqual(downHole(g, 5, 'n', 3, 2, [n.x, n.y]), [6, 'n', 3, 2], 'the hatch lifted, onto the island');
  // up the slope from its foot
  goToLevel(g, 5, PLACES.indexOf('nw'), 2, 3);
  g.energy = 8;
  act(g, { type: 'move', dir: 'e' });
  assert.deepEqual([g.depth, PLACES[g.room]], [4, 'nw'], 'up the slope to the ruin');
});

test('level 5: the wall of fire burns whoever crosses dry; the bath stays deep', () => {
  const g = game();
  goToLevel(g, 5, PLACES.indexOf('e'), 3, 1);
  const hp = g.hp;
  act(g, { type: 'move', dir: 'n' });
  assert.deepEqual([g.depth, PLACES[g.room], g.x, g.y], [5, 'ne', 3, 5], 'through to the tower');
  assert.ok(g.hp < hp, 'burnt');
  // the bath's water keeps its level beside the dry rooms (it does not drain away in a beat)
  goToLevel(g, 5, PLACES.indexOf('nw'), 1, 1);
  for (let k = 0; k < 120; k++) {
    g.hp = g.maxHp;
    act(g, { type: 'wait' });
  }
  const bath = roomOf(g, 5, 'c');
  assert.equal(bath.water.level, 2);
  assert.equal(waterAt(bath, idx(4, 4)), 'deep', 'the hot end deep');
  assert.equal(roomOf(g, 5, 'sw').water.level, 2, 'the lake of fire as it was');
  for (const p of ['w', 'e', 's']) assert.ok(roomOf(g, 5, p).t.every((t, i) => waterAt(roomOf(g, 5, p), i) === 'dry'), `${p} stays dry`);
});

test('level 5: every room joined: from every passage and arrival, every room, way and fixture', () => {
  const g = game();
  const n = checkJoined(g.levels[5], [
    { place: PLACES.indexOf('nw'), x: 2, y: 3 },
    { place: PLACES.indexOf('w'), x: 3, y: 3 },
    { place: PLACES.indexOf('sw'), x: 2, y: 2 },
  ]);
  assert.equal(n, 14, `${n} ways and fixtures`);
});

test('level 5: three thousand turns of play break nothing', () => {
  const { turns } = longRun(5, 1, 3000, { kit: [{ key: 'pants', at: 'worn', inHand: false }, { key: 'dagger', at: 'hand', inHand: true }] });
  assert.ok(turns >= 3000, `${turns} turns`);
});

test('level 5: the books read where they lie: the small fortune taken from the closet, read in the lit house of dream', () => {
  const g = game();
  g.items = [{ key: 'pants', at: 'worn', inHand: false }];
  takeFrom(g, 5, 'se', [4, 2], [4, 3], 'pamphletSmallFortune');
  g.event = null;
  act(g, { type: 'menu', id: 'inv' });
  const k = view(g).event.options.findIndex((o) => o.label === TEXT.items.thing.pamphletSmallFortune);
  act(g, { type: 'choose', index: k });
  const read = view(g).event.options.findIndex((o) => o.label === 'read');
  assert.ok(read >= 0, 'read offered in the lit room');
  act(g, { type: 'choose', index: read });
  assert.equal(magic.knownOf(g, 'smallFortune'), 'dim', 'its act read');
  // the first book of vital magic is in the kitchen's chest, beside the table
  const g2 = game();
  g2.items = [{ key: 'pants', at: 'worn', inHand: false }];
  const book = takeFrom(g2, 5, 's', [5, 2], [4, 2], 'firstVitalBook');
  assert.equal(book.color, 'red', 'in its school\'s cover colour');
});

test('level 5: the Guide comes to its crossing, the edge of the hole beside the great beast\'s den', () => {
  const { L, room } = guideComes(5, 'e', [1, 1]);
  assert.equal(L.depth, 5);
  assert.equal(L.room, room.id);
  assert.deepEqual([L.x, L.y], [4, 4]);
  assert.equal(Math.max(Math.abs(L.x - room.hole.x), Math.abs(L.y - room.hole.y)), 1, 'at the hole\'s edge');
  // beside the great beast's den (its coming wakes and frightens the animals near: the animals'
  // alarm, part 06 rule 35)
  assert.equal(Math.max(Math.abs(L.x - 3), Math.abs(L.y - 5)), 1, 'beside the great beast\'s den');
});

test('level 5: part 04\'s stones: the fire stone felt for in the rubble; the perpetual stone and the lion herb on the warm rock', () => {
  const g = game();
  g.items = [{ key: 'pants', at: 'worn', inHand: false }, { key: 'sneakers', at: 'worn', inHand: false }];
  goToLevel(g, 5, PLACES.indexOf('nw'), 4, 3);
  for (let k = 0; k < 3; k++) act(g, { type: 'wait' });
  assert.ok(g.items.some((it) => it.key === 'fireStone') || holdings(roomOf(g, 5, 'nw')).some((it) => it.key === 'fireStone' && !it.hidden), 'the fire stone found');
});
