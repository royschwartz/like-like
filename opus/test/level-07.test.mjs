// Level 7, the empty lake (spec/opus-levels.md section 3, calibrated by spec/opus-fill/level-07.md):
// every room as designed, the economy of opus-levels 4.1 and 4.2, every way landing where it should,
// every room joined from each passage to every way and fixture, the bed's locked door opened by the
// key in the strong water (or forced by the crowbar of the dead), and 3000 turns of the level. Since
// wave B: the three books, the four plants, the desert herb that lowers the strong water, and the
// Guide's crossing and goods.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { act, view } from '../src/game.js';
import { TEXT } from '../src/text.js';
import { goToLevel } from '../src/core/ways.js';
import { draughtOf } from '../src/sys/environment/api.js';
import { roomLight } from '../src/core/sight.js';
import { placesIn } from '../src/sys/lords/api.js';
import { WEAPONS } from '../src/levels/plan.js';
import {
  P, at, levelOf, roomOf, thingAt, fxItems, animalAt, kindsIn, economy, life, assertConnected, walkable, takeWay, longRun, ascend, plantsOf,
} from './level-07.helpers.mjs';

test('level 7: every room as the design draws and the calibration fills it', () => {
  const { level } = levelOf(7);
  const r = (p) => roomOf(level, p);
  assert.deepEqual(level.rooms.map((room) => room.kind), ['thirstySand', 'lowRoom', 'hole', 'breathingRift', 'emptyLake', 'houseOfDream', 'workshop', 'strongWater', 'whiteField']);
  // [0,0] the thirsty sand: the weakened warren, a dance spider, dynamite and arrows buried
  const sand = r('nw');
  assert.equal(at(sand, 3, 3), 'sand', 'the landing');
  assert.deepEqual(kindsIn(sand), ['rabbit', 'rabbit', 'rabbit']);
  assert.ok(sand.animals.every((a) => a.vigour === -1), 'weakened');
  assert.ok(thingAt(sand, 'dynamite', 2, 4)?.hidden && thingAt(sand, 'arrows', 4, 4)?.hidden, 'buried');
  assert.equal(thingAt(sand, 'arrows', 4, 4).count, 6);
  assert.ok(sand.stocks.some((s) => s.kind === 'danceSpiders' && s.x === 5 && s.y === 5));
  assert.equal(at(sand, 0, 2), 'nostril');
  // [1,0] the low room: the bow on the lowest square, the dead bird by the door
  const low = r('n');
  assert.ok(thingAt(low, 'lightBlueBow', 3, 3));
  assert.ok(low.corpses.some((c) => c.kind === 'bird' && c.x === 2 && c.y === 2));
  assert.equal(low.pass.e.kind, 'narrow');
  // [2,0] the hole: the beast of the face and the glutton, the armoury round the remains
  const hole = r('ne');
  assert.ok(animalAt(hole, 'beastOfFace', 5, 5) && animalAt(hole, 'glutton', 1, 5));
  assert.equal(hole.hole.x, 3);
  for (const [key, x, y, ruin] of [['crowbar', 4, 1, 1], ['longSword', 4, 2, 1], ['steelShield', 1, 3, 1], ['gauntlets', 2, 3, 1], ['boots', 4, 3, 2], ['wineBottle', 1, 2, undefined]]) {
    assert.equal(thingAt(hole, key, x, y)?.ruin, ruin, `${key} at ${x}, ${y}`);
  }
  assert.deepEqual([at(hole, 2, 2), at(hole, 3, 2)], ['bones', 'bones'], 'the remains');
  // [0,1] the breathing rift: fume, four puffs every sixty turns; the hanged ox; the rag
  const rift = r('w');
  assert.equal(at(rift, 0, 3), 'rift');
  assert.deepEqual(rift.sys.environment.rifts[3 * 7 + 0], { air: 'fume', breath: 4, every: 60 });
  assert.ok(animalAt(rift, 'hangedOx', 4, 4));
  assert.ok(thingAt(rift, 'rag', 1, 1));
  assert.ok(!rift.loose.some((it) => it.key === 'pouch'), 'the pouch went to the bed\'s closet');
  // [1,1] the empty lake: the pause, its crust alone
  const lake = r('c');
  assert.equal(lake.animals.length + lake.loose.length, 0);
  assert.equal(at(lake, 1, 1), 'crackedMud');
  // [2,1] the house of dream: the bed, the closet and the chest, behind a locked door
  const dream = r('e');
  assert.equal(at(dream, 2, 2), 'bed');
  assert.ok(!dream.fx[2 * 7 + 2].fleas, 'no fleas');
  assert.deepEqual(fxItems(dream, 5, 2), ['pamphletVitalForce', 'vest', 'candle', 'matches', 'lampOil', 'pouch']);
  assert.deepEqual(fxItems(dream, 4, 4), ['secondPrayerBook', 'jarOfHoney', 'throwingKnife', 'whetstone']);
  assert.equal(at(dream, 3, 0), 'lockedDoor');
  assert.equal(at(hole, 3, 6), 'lockedDoor', 'drawn in both rooms');
  // [0,2] the workshop: the squeezer with no battery, the hatch, the chest
  const shop = r('sw');
  assert.equal(at(shop, 2, 1), 'squeezer');
  assert.equal(shop.fx[1 * 7 + 2].battery, null);
  assert.equal(at(shop, 3, 3), 'hatch');
  assert.deepEqual(fxItems(shop, 5, 2), ['pamphletSecretTaste', 'canister', 'flask', 'vial', 'vial', 'jar', 'workGloves', 'salt']);
  // [1,2] the strong water: the key on its bottom, the ladder, the bucket; stairs up
  const strong = r('s');
  assert.equal(at(strong, 3, 2), 'strongWater');
  assert.equal(thingAt(strong, 'steelKey', 3, 2)?.opens, 'dreamDoor7');
  assert.ok(thingAt(strong, 'woodenLadder', 1, 5) && thingAt(strong, 'bucket', 5, 5));
  assert.ok(!thingAt(strong, 'whetstone', 5, 4), 'the whetstone went to the bed\'s chest');
  assert.equal(at(strong, 3, 6), 'upstairs');
  // [2,2] the white field: salt, a plain crystal, the little king, the thirst serpents (hidden)
  const salt = r('se');
  assert.equal(at(salt, 2, 2), 'crystal');
  assert.equal(salt.fx[2 * 7 + 2].size, 'plain');
  assert.ok(animalAt(salt, 'littleKing', 4, 4));
  const serpents = salt.animals.filter((a) => a.kind === 'thirstSerpent');
  assert.deepEqual(serpents.map((a) => [a.x, a.y]), [[1, 5], [5, 1]]);
  assert.ok(serpents.every((a) => a.sys.animals.hidden));
  assert.equal(at(salt, 6, 4), 'nostril');
  // the light blue bow, where the plan puts it
  const bow = WEAPONS.find((w) => w.depth === 7);
  assert.ok(thingAt(roomOf(level, bow.place), bow.weapon, ...bow.at));
  // lanterns in the sand, the strong water and the two built rooms
  assert.deepEqual(level.rooms.filter((room) => room.lanterns.length).map((room) => room.kind), ['thirstySand', 'houseOfDream', 'workshop', 'strongWater']);
  // the plants: desert herb on the sand and on the salt, illioris and lunaria at the ox's pasture
  assert.deepEqual(plantsOf(level), [['nw', 'desertHerb', 2, 2], ['w', 'illioris', 5, 5], ['w', 'lunaria', 1, 5], ['se', 'desertHerb', 1, 1]]);
  for (const [place, , x, y] of plantsOf(level)) assert.ok(!['wall', 'strongWater'].includes(at(r(place), x, y)), `${place} (${x}, ${y}) on open ground`);
  // each book in its school's cover colour, each pamphlet within a square of a lit one (part 02)
  const books = [[dream, 5, 2, 'pamphletVitalForce', 'red'], [dream, 4, 4, 'secondPrayerBook', 'light-blue'], [shop, 5, 2, 'pamphletSecretTaste', 'light-yellow']];
  for (const [room, x, y, key, color] of books) {
    assert.equal(room.fx[y * 7 + x].items.find((it) => it.key === key).color, color, key);
    const lit = roomLight(room);
    let near = false;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) near ||= !!lit[(y + dy) * 7 + x + dx];
    assert.ok(near, `${key}: read by the room's light beside its fixture`);
  }
});

test('level 7: the economy of opus-levels 4.1 and 4.2, and its animals', () => {
  const { level } = levelOf(7);
  const e = economy(level);
  assert.equal(e.meals, 2, 'the jar of honey');
  assert.equal(e.batteries, 0, 'its loose battery is the Guide\'s');
  assert.equal(e.ropes, 0, 'its rope is the Guide\'s');
  assert.deepEqual(e.hanging, []);
  assert.deepEqual(e.ladders, ['woodenLadder']);
  assert.equal(e.hooks, 0);
  assert.equal(e.dynamite, 1);
  assert.deepEqual(e.crystals, ['plain']);
  assert.equal(e.crystalLove, 3);
  assert.deepEqual(e.machines, ['squeezer']);
  assert.equal(e.beds, 1);
  assert.deepEqual(e.keys, ['dreamDoor7']);
  assert.deepEqual(e.locks, ['dreamDoor7']);
  // wave B: three books of three schools, four plants, no stone, no lord's place pinned
  assert.deepEqual(e.books, ['pamphletSecretTaste', 'pamphletVitalForce', 'secondPrayerBook']);
  assert.deepEqual(e.plants, ['desertHerb', 'desertHerb', 'illioris', 'lunaria']);
  assert.deepEqual(e.stones, []);
  assert.deepEqual(e.lordPlaces, []);
  // held back for the Guide: the level's loose battery of 6 and its fair rope are among its goods
  const g7 = levelOf(7).g;
  const guide = g7.lords.find((L) => L.kind === 'impersonalGuide');
  assert.ok(guide.goods.some((it) => it.key === 'battery' && it.charges === 6), 'the battery of 6');
  assert.ok(guide.goods.some((it) => it.key === 'rope' && it.ruin === 1), 'the fair rope');
  const l = life(level);
  assert.equal(l.bodies, 9);
  assert.deepEqual(l.kinds, ['beastOfFace', 'glutton', 'hangedOx', 'littleKing', 'rabbit', 'thirstSerpent']);
  assert.equal(l.whole, 16);
  // the strong draught: in at the white field, through the strong water, the lake and the rift
  const g = levelOf(7).g;
  const d = draughtOf(g, g.levels[7]);
  assert.deepEqual(d.path, [P.se, P.s, P.c, P.w, P.nw]);
});

test('level 7: every way lands where it should, and the stairs lead back up', () => {
  assert.deepEqual([17, 18, 19].map((n) => { const w = takeWay(n); return [w.depth, w.place, w.x, w.y]; }), [[7, 's', 3, 5], [7, 'nw', 3, 3], [7, 'w', 3, 3]]);
  assert.deepEqual([20, 21].map((n) => { const w = takeWay(n); return [w.depth, w.place, w.x, w.y]; }), [[8, 'ne', 3, 3], [8, 'sw', 3, 3]]);
  const { g } = takeWay(17);
  ascend(g, [], 3, 6);
  assert.deepEqual([g.depth, g.room, g.x, g.y], [6, P.s, 3, 5], 'up the stairs to level 6\'s tower');
});

test('level 7: from every passage every way and fixture is reached; the key lies on this side of its lock', () => {
  assertConnected(7);
  // the key in the strong water, and the crowbar of the dead, are reached with the bed's door shut
  for (const [place, x, y] of [['nw', 3, 3], ['w', 3, 3], ['s', 3, 5]]) {
    assert.ok(walkable(7, place, x, y, 's', 3, 2, [['e', 'n']]), `the key from ${place}`);
    assert.ok(walkable(7, place, x, y, 'ne', 4, 1, [['e', 'n']]), `the crowbar from ${place}`);
    assert.ok(walkable(7, place, x, y, 'ne', 3, 3, [['e', 'n']]), `the hole from ${place}`);
    assert.ok(walkable(7, place, x, y, 'sw', 3, 3, [['e', 'n']]), `the hatch from ${place}`);
  }
});

test('level 7: the key from the strong water opens the house of dream; the crowbar forces it', () => {
  const { g } = levelOf(7, 3);
  goToLevel(g, 7, P.s, 3, 3);
  g.items = [];
  act(g, { type: 'move', dir: 'n' });
  assert.ok(g.items.some((it) => it.key === 'steelKey' && it.opens === 'dreamDoor7'), 'picked up from the water');
  goToLevel(g, 7, P.ne, 3, 5);
  act(g, { type: 'move', dir: 's' });
  const page = view(g).event;
  assert.ok(page, 'the lock\'s page');
  const i = page.options.findIndex((o) => o.label === TEXT.items.item.unlock);
  act(g, { type: 'choose', index: i });
  assert.notEqual(at(roomOf(g.levels[7], 'ne'), 3, 6), 'lockedDoor');
  // unlocked, it is a shut door: walked into, its page opens it; then through
  act(g, { type: 'move', dir: 's' });
  act(g, { type: 'choose', index: 0 });
  for (let k = 0; k < 3 && g.room !== P.e; k++) act(g, { type: 'move', dir: 's' });
  assert.equal(g.room, P.e, 'into the house of dream');
  // the crowbar, in another game
  const h = levelOf(7, 4).g;
  goToLevel(h, 7, P.ne, 3, 5);
  // (the noise wakes the beast of the face, whose spines would end the test: it is taken away)
  roomOf(h.levels[7], 'ne').animals = [];
  h.items = [{ key: 'crowbar', at: 'hand', inHand: true, ruin: 1 }];
  h.energy = 8;
  act(h, { type: 'move', dir: 's' });
  const force = view(h).event.options.findIndex((o) => o.label === TEXT.items.item.force);
  assert.ok(force >= 0);
  act(h, { type: 'choose', index: force });
  assert.notEqual(at(roomOf(h.levels[7], 'e'), 3, 0), 'lockedDoor');
});

test('level 7: the desert herb, picked on the sand and thrown into the strong water, lowers it a step', () => {
  const { g } = levelOf(7, 3);
  goToLevel(g, 7, P.nw, 2, 3);
  g.items = [];
  act(g, { type: 'move', dir: 'n' });
  act(g, { type: 'ability', id: 'matter.pick' });
  assert.ok(g.items.some((it) => it.key === 'desertHerb'), 'picked');
  goToLevel(g, 7, P.s, 3, 4);
  const strong = roomOf(g.levels[7], 's');
  assert.equal(strong.water.level, 1);
  act(g, { type: 'menu', id: 'inv' });
  act(g, { type: 'choose', index: g.items.findIndex((it) => it.key === 'desertHerb') });
  act(g, { type: 'choose', index: view(g).event.options.findIndex((o) => o.label === TEXT.items.item.throw) });
  act(g, { type: 'travel', x: 3, y: 2 });
  act(g, { type: 'wait' });
  assert.equal(strong.water.level, 0, 'a step lower');
  assert.notEqual(at(strong, 3, 2), 'strongWater', 'the key\'s square no longer eats');
});

test('level 7: the Guide\'s crossing is the foot of the stairs in the strong water', () => {
  const { g, level } = levelOf(7);
  const guide = g.lords.find((L) => L.kind === 'impersonalGuide');
  goToLevel(g, 7, P.s, 3, 5);
  const spots = placesIn(g, guide, roomOf(level, 's'));
  assert.ok(spots.length > 0);
  assert.ok(spots.every(([x, y]) => Math.abs(x - 3) + Math.abs(y - 5) === 1), `beside the stairs' foot: ${JSON.stringify(spots)}`);
  assert.ok(!spots.some(([x, y]) => x === 3 && y === 5), 'never where you come up');
  assert.deepEqual(placesIn(g, guide, roomOf(level, 'nw')), [], 'no crossing in the sand');
});

test('level 7: 3000 turns of the level, nothing throws', () => {
  const run = longRun(7, 's', 3, 5, 3000);
  assert.ok(run.turns >= 3000, `${run.turns} turns`);
  const run2 = longRun(7, 'nw', 2, 2, 3000, 2);
  assert.ok(run2.turns >= 3000, `${run2.turns} turns`);
});
