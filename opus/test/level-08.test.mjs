// Level 8, the sealed cavern with the luminous cave (spec/opus-levels.md section 3, calibrated by
// spec/opus-fill/level-08.md): every room as designed, the economy of opus-levels 4.1 and 4.2, every
// way landing where it should (and the poor rope back up from level 9), every room joined from each
// passage to every way and fixture, the seal opened by the key among the bones (its dead air let
// out), and 3000 turns of the level. Since wave B: the third book of vital magic, the star flower
// that only the dark shows, moly dug for 3 energy, the jealous cat's stones, lion herb, the cold
// worm's square, and the Lantern's places on its three dark walls.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { act, view } from '../src/game.js';
import { TEXT } from '../src/text.js';
import { goToLevel } from '../src/core/ways.js';
import { WEAPONS } from '../src/levels/plan.js';
import { placeNearYou } from '../src/sys/lords/api.js';
import { waterAt } from '../src/sys/environment/api.js';
import {
  P, at, levelOf, roomOf, thingAt, fxItems, animalAt, kindsIn, economy, life, assertConnected, walkable, takeWay, longRun, ascend, climbRope, plantsOf,
} from './level-07.helpers.mjs';

test('level 8: every room as the design draws and the calibration fills it', () => {
  const { level } = levelOf(8);
  const r = (p) => roomOf(level, p);
  assert.deepEqual(level.rooms.map((room) => room.kind), ['hole', 'hole', 'floorOfBones', 'sealedCavern', 'luminousCave', 'houseOfDream', 'thirstySand', 'hiddenFire', 'tower']);
  assert.equal(level.rooms.reduce((n, room) => n + room.lanterns.length, 0), 0, 'no lantern anywhere');
  // [0,0] the hole: the poor rope hanging, the starved pack, the hook, the secret passage
  const nw = r('nw');
  assert.deepEqual([nw.hole.rope, nw.hole.tiedTo.ruin, nw.hole.tiedTo.yards], ['down', 2, 3]);
  assert.deepEqual(kindsIn(nw), ['darkDog', 'darkDog', 'darkDog']);
  assert.ok(nw.animals.every((a) => a.vigour === -2), 'starved');
  assert.ok(animalAt(nw, 'darkDog', 1, 5), 'their den in the corner');
  assert.ok(thingAt(nw, 'hook', 5, 1));
  assert.equal(nw.pass.s.kind, 'secret');
  assert.ok(!nw.stocks.some((s) => s.kind === 'flies' || s.kind === 'beetles'), 'no flies or beetles on the old bones');
  // [1,0] the hole: the dark pool with leeches and mosquitoes, the beasts of the voice, the crayfish
  // holding the vial, a kit by the remains
  const n = r('n');
  assert.deepEqual([at(n, 1, 1), at(n, 2, 1), at(n, 1, 2)], ['shallowWater', 'shallowWater', 'shallowWater']);
  assert.ok(['leeches', 'mosquitoes'].every((k) => n.stocks.some((s) => s.kind === k)));
  assert.equal(n.animals.filter((a) => a.kind === 'beastOfVoice').length, 2);
  const cray = animalAt(n, 'crayfish', 1, 1);
  assert.ok(cray && !cray.asleep, 'the crayfish awake in its pool');
  assert.deepEqual(cray.carries, [{ key: 'vial' }]);
  assert.deepEqual([cray.home.x, cray.home.y], [2, 2], 'its hole in the bank');
  for (const [key, x, y, ruin] of [['axe', 4, 4, 1], ['dagger', 2, 5, 2], ['throwingKnife', 1, 5, 1]]) assert.equal(thingAt(n, key, x, y)?.ruin, ruin, key);
  // [2,0] the floor of bones: the landing, the key to the seal; the glutton gone from the level
  const ne = r('ne');
  assert.equal(at(ne, 3, 3), 'bones', 'a hard landing');
  assert.equal(thingAt(ne, 'steelKey', 5, 1)?.opens, 'sealedCavern8');
  assert.equal(ne.animals.length, 0);
  assert.ok(!level.rooms.some((room) => room.animals.some((a) => a.kind === 'glutton')));
  // [0,1] the sealed cavern: locked, ice over cold water, the frozen elk, the double serpents at the
  // ice's edge, a plain crystal, three of the dead and their kits, the large backpack
  const w = r('w');
  assert.equal(at(w, 6, 3), 'lockedDoor');
  assert.equal(at(w, 3, 2), 'ice');
  assert.ok(w.corpses.some((c) => c.kind === 'elk' && c.x === 3 && c.y === 3 && c.frozen));
  assert.deepEqual(w.animals.filter((a) => a.kind === 'doubleSerpent').map((a) => [a.x, a.y]), [[1, 3], [5, 3]]);
  assert.equal(w.fx[1 * 7 + 5].size, 'plain');
  for (const [key, x, y, ruin] of [['bow', 2, 1, 1], ['mailShirt', 1, 2, 1], ['pickaxe', 3, 1, 1], ['helmet', 4, 5, 1], ['tank', 5, 4, 1], ['coat', 5, 5, 2]]) assert.equal(thingAt(w, key, x, y)?.ruin, ruin, key);
  const pack = thingAt(w, 'largeBackpack', 2, 5);
  assert.deepEqual(pack.inside.map((it) => it.key), ['arrows', 'filter', 'flask', 'jar', 'salt', 'driedMeat', 'chocolate', 'soda']);
  // the third book of vital magic beside the traveller, red, on dry ground
  const book = thingAt(w, 'largeVitalBook', 1, 4);
  assert.equal(book?.color, 'red');
  assert.equal(waterAt(w, 4 * 7 + 1), 'dry', 'never in water');
  assert.equal(at(w, 1, 5), 'bones', 'the traveller');
  // [1,1] the luminous cave: a great crystal and a plain one, the jealous cat, lovers on the shards
  const c = r('c');
  assert.deepEqual([c.fx[3 * 7 + 3].size, c.fx[1 * 7 + 1].size], ['great', 'plain']);
  assert.ok(animalAt(c, 'jealousCat', 5, 5));
  assert.ok(c.stocks.some((s) => s.kind === 'lovers' && s.x === 1 && s.y === 4));
  // the cat's stones buried in the shards by its den, the wine stone among them
  assert.ok(thingAt(c, 'wineStone', 4, 5)?.hidden && thingAt(c, 'moonStone', 2, 5)?.hidden);
  assert.deepEqual([at(c, 4, 5), at(c, 2, 5), at(c, 5, 2)], ['shards', 'shards', 'shards']);
  assert.deepEqual([c.pass.n.kind, c.pass.e.kind, c.pass.s.kind], ['door', 'door', 'open']);
  // [2,1] the house of dream: the deep's bed, dark; the closet and the chest
  const e = r('e');
  assert.equal(at(e, 2, 2), 'bed');
  assert.ok(!e.fx[2 * 7 + 2].fleas);
  assert.deepEqual(fxItems(e, 4, 2), ['shirt', 'candle', 'candle', 'lampOil', 'tape', 'torch']);
  assert.deepEqual(fxItems(e, 4, 4), ['alcohol', 'bandage', 'vial', 'box', 'wineBottle']);
  // [0,2] the thirsty sand: the pause, empty
  const sw = r('sw');
  assert.equal(sw.animals.length + sw.loose.length + sw.stocks.length, 0);
  assert.equal(at(sw, 3, 3), 'sand', 'the soft landing');
  // [1,2] the hidden fire: embers under ash, the red axe on them, the phoenix's roost, sparks
  const s = r('s');
  assert.equal(at(s, 3, 3), 'embers');
  assert.ok(thingAt(s, 'redAxe', 3, 3));
  assert.ok(animalAt(s, 'phoenix', 2, 2));
  assert.ok(['livingSparks', 'coldWorms'].every((k) => s.stocks.some((st) => st.kind === k)));
  assert.ok(s.stocks.some((st) => st.kind === 'coldWorms' && st.x === 1 && st.y === 1), 'the cold worm on a square, to crawl to a fire');
  // [2,2] the tower: stairs down, a plain crystal, the bird of night, the sword and the jaw trap
  const se = r('se');
  assert.equal(at(se, 6, 4), 'stairs');
  assert.equal(se.fx[1 * 7 + 5].size, 'plain');
  assert.ok(animalAt(se, 'birdOfNight', 1, 1));
  assert.ok(thingAt(se, 'sword', 1, 5) && thingAt(se, 'jawTrap', 3, 5));
  // the red axe, where the plan puts it
  const axe = WEAPONS.find((wp) => wp.depth === 8);
  assert.ok(thingAt(roomOf(level, axe.place), axe.weapon, ...axe.at));
  // the plants: star flower among the bones, moly in the shards, lion herb on the ash
  assert.deepEqual(plantsOf(level), [['ne', 'starFlower', 1, 1], ['c', 'moly', 5, 2], ['s', 'lionHerb', 5, 1]]);
  assert.deepEqual([at(ne, 1, 1), at(s, 5, 1)], ['bones', 'ash']);
});

test('level 8: the economy of opus-levels 4.1 and 4.2, and its animals', () => {
  const { level } = levelOf(8);
  const e = economy(level);
  assert.equal(e.meals, 1, 'dried meat, chocolate and soda, in the large backpack');
  assert.equal(e.batteries, 0);
  assert.equal(e.ropes, 0);
  assert.deepEqual(e.hanging, [{ place: 'nw', what: null, ruin: 2, yards: 3 }], 'the poor short rope');
  assert.deepEqual(e.ladders, []);
  assert.equal(e.hooks, 1);
  assert.equal(e.dynamite, 0);
  assert.deepEqual(e.crystals, ['great', 'plain', 'plain', 'plain']);
  assert.equal(e.crystalLove, 15);
  assert.deepEqual(e.machines, []);
  assert.equal(e.beds, 1);
  assert.deepEqual(e.keys, ['sealedCavern8']);
  assert.deepEqual(e.locks, ['sealedCavern8']);
  // wave B: one book, three plants, two of the cat's stones; the Lantern's places on three walls
  assert.deepEqual(e.books, ['largeVitalBook']);
  assert.deepEqual(e.plants, ['lionHerb', 'moly', 'starFlower']);
  assert.deepEqual(e.stones, ['moonStone', 'wineStone']);
  assert.deepEqual(e.lordPlaces, [
    ['n', 'awareLantern', 4, 1], ['n', 'awareLantern', 5, 1], ['n', 'awareLantern', 3, 1],
    ['ne', 'awareLantern', 5, 3], ['ne', 'awareLantern', 5, 4],
    ['se', 'awareLantern', 1, 4], ['se', 'awareLantern', 1, 1],
  ]);
  const l = life(level);
  assert.equal(l.bodies, 11);
  assert.deepEqual(l.kinds, ['beastOfVoice', 'birdOfNight', 'crayfish', 'darkDog', 'doubleSerpent', 'jealousCat', 'phoenix']);
  assert.equal(l.whole, 19);
});

test('level 8: every way lands where it should; the poor rope leads back up from level 9', () => {
  assert.deepEqual([20, 21].map((n) => { const w = takeWay(n); return [w.depth, w.place, w.x, w.y]; }), [[8, 'ne', 3, 3], [8, 'sw', 3, 3]]);
  assert.deepEqual([22, 23, 24].map((n) => { const w = takeWay(n); return [w.depth, w.place, w.x, w.y]; }), [[9, 'se', 5, 4], [9, 'nw', 3, 3], [9, 'n', 3, 3]]);
  // down the rope and back up it; poor, it parts one climb in four, and then lies broken below
  let up = 0;
  let parted = 0;
  for (let seed = 1; seed <= 12; seed++) {
    const { g } = takeWay(23, seed);
    assert.deepEqual([g.depth, g.room, g.x, g.y], [9, P.nw, 3, 3]);
    if (at(g.level.places[P.nw], 3, 3) !== 'rope') {
      parted++;
      assert.ok(g.level.places[P.nw].loose.some((it) => it.key === 'rope'), 'the broken rope lies where it fell');
      continue;
    }
    climbRope(g, []);
    if (g.depth === 8) {
      up++;
      assert.deepEqual([g.room, g.x, g.y], [P.nw, 2, 3], 'out beside the hole');
    }
  }
  assert.ok(up > 0 && parted > 0, `${up} back up, ${parted} parted`);
  // up the stairs from the fountain
  const s = takeWay(22).g;
  ascend(s, [], 6, 4);
  assert.deepEqual([s.depth, s.room, s.x, s.y], [8, P.se, 5, 4]);
});

test('level 8: from every passage every way and fixture is reached; the seal\'s key lies outside it', () => {
  assertConnected(8);
  for (const [place, x, y] of [['ne', 3, 3], ['sw', 3, 3]]) {
    assert.ok(walkable(8, place, x, y, 'ne', 5, 1, [['w', 'e']]), `the key from ${place}`);
    for (const [p, wx, wy] of [['nw', 3, 3], ['n', 3, 3], ['se', 6, 4], ['e', 2, 2]]) {
      assert.ok(walkable(8, place, x, y, p, wx, wy, [['w', 'e']]), `${p} (${wx}, ${wy}) from ${place}, the seal shut`);
    }
  }
});

test('level 8: the key from the floor of bones opens the sealed cavern, and its dead air comes out', () => {
  const { g } = levelOf(8, 5);
  goToLevel(g, 8, P.ne, 4, 1);
  g.items = [];
  act(g, { type: 'move', dir: 'e' });
  assert.ok(g.items.some((it) => it.key === 'steelKey' && it.opens === 'sealedCavern8'));
  roomOf(g.levels[8], 'c').animals = [];
  goToLevel(g, 8, P.c, 1, 3);
  act(g, { type: 'move', dir: 'w' });
  const page = view(g).event;
  act(g, { type: 'choose', index: page.options.findIndex((o) => o.label === TEXT.items.item.unlock) });
  assert.equal(at(roomOf(g.levels[8], 'w'), 6, 3), 'shutDoor', 'unlocked: a shut door');
  act(g, { type: 'move', dir: 'w' });
  act(g, { type: 'choose', index: 0 });
  const cave = roomOf(g.levels[8], 'c');
  const sealed = roomOf(g.levels[8], 'w');
  assert.ok((cave.gas?.deadAir ?? 0) + (sealed.gas?.deadAir ?? 0) > 0, 'its dead air let out');
});

test('level 8: the Lantern comes to its dark walls: the north of [1,0], the east of [2,0], the west of [2,2]', () => {
  const { g } = levelOf(8);
  const lantern = g.lords.find((L) => L.kind === 'awareLantern');
  for (const [place, x, y, want] of [['n', 3, 5, [4, 1]], ['ne', 1, 3, [5, 3]], ['se', 3, 3, [1, 4]]]) {
    goToLevel(g, 8, P[place], x, y);
    const spot = placeNearYou(g, lantern);
    assert.deepEqual([spot.depth, spot.room, spot.x, spot.y], [8, P[place], ...want], place);
    // its two squares against the wall, on open ground, clear of every way and landing
    for (const yy of [want[1], want[1] + 1]) assert.ok(!['wall', 'hole', 'shallowWater'].includes(at(roomOf(g.levels[8], place), want[0], yy)));
  }
  // with the owl at its roost, the Lantern does not stand on it
  const se = roomOf(g.levels[8], 'se');
  assert.ok(animalAt(se, 'birdOfNight', 1, 1));
});

test('level 8: the star flower shows only in the dark; moly is dug for 3 energy', () => {
  const { g } = levelOf(8, 3);
  goToLevel(g, 8, P.ne, 2, 2);
  g.items = [];
  assert.ok(view(g).cells[1 * 7 + 1].over?.length, 'seen in the dark');
  g.items = [{ key: 'torch', at: 'hand', inHand: true, lit: true }];
  assert.ok(!view(g).cells[1 * 7 + 1].over?.length, 'gone where light falls');
  // moly in the luminous cave, the cat taken away
  roomOf(g.levels[8], 'c').animals = [];
  goToLevel(g, 8, P.c, 5, 3);
  g.items = [];
  g.energy = 8;
  act(g, { type: 'move', dir: 'n' });
  assert.deepEqual([g.x, g.y], [5, 2]);
  act(g, { type: 'ability', id: 'matter.dig' });
  assert.ok(g.items.some((it) => it.key === 'moly'), 'dug');
  assert.ok(g.energy <= 5, `3 energy spent: ${g.energy}`);
});

test('level 8: 3000 turns of the level, nothing throws', () => {
  const run = longRun(8, 'sw', 3, 3, 3000);
  assert.ok(run.turns >= 3000, `${run.turns} turns`);
  const run2 = longRun(8, 'ne', 3, 3, 3000, 2);
  assert.ok(run2.turns >= 3000, `${run2.turns} turns`);
});
