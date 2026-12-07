// Level 3, the dark mirror with the soft grass, as spec/opus-levels.md section 3 draws it and
// spec/opus-fill/level-03.md calibrates it (the level agents, December 7): every room, its economy,
// its connections, its ways, and a long run of play on it.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, act, view } from '../src/game.js';
import { TEXT } from '../src/text.js';
import { KINDS } from '../src/core/hooks.js';
import { goToLevel } from '../src/core/ways.js';
import { draughtOf, waterAt } from '../src/sys/environment/api.js';
import { readyMealsOn, stockAt } from '../src/sys/life/api.js';
import { keyFor } from '../src/sys/items/api.js';
import { animalsIn, animalsOf } from '../src/sys/animals/api.js';
import { idx } from './helpers.mjs';
import { roomAt, at, thingsOn, countOf, fixturesOf, assertConnected, downHole, longRun, place } from './level-01.helpers.mjs';

const game = (seed = 1) => newGame({ seed });
const level3 = (g) => g.levels[3];
const keysOf = (list) => (list ?? []).map((it) => it.key);
const looseAt = (room, x, y) => room.loose.filter((it) => it.x === x && it.y === y);

test('level 3: nine rooms of the dark mirror and the soft grass; the mire and the lake dark; water in four; the draught through five', () => {
  const g = game();
  const L = level3(g);
  assert.deepEqual(L.tendency, ['darkMirror', 'softGrass']);
  assert.deepEqual(L.places.map((r) => r.kind), ['stagnantMire', 'kitchen', 'tower', 'darkMirror', 'softGrass', 'hole', 'deepWater', 'houseOfHealth', 'hole']);
  assert.deepEqual(L.places.map((r) => KINDS.rooms[r.kind].color), ['light-green', 'flesh', 'deep-blue', 'light-blue', 'light-green', 'deep-blue', 'deep-blue', 'flesh', 'deep-blue']);
  // lanterns but in the mire, the soft grass (glowing grass) and the lake
  assert.deepEqual(L.places.map((r) => r.lanterns.length > 0), [false, true, true, true, false, true, false, true, true]);
  assert.ok(Object.values(roomAt(L, 'c').grassAt).includes('glowing'));
  // the calibration's four squares: the ant heap into the tower, the drinking pool made grass, the
  // hole's floor bare, the island's remains
  assert.equal(at(roomAt(L, 'ne'), 1, 1), 'antHeap');
  assert.deepEqual([at(roomAt(L, 'c'), 4, 5), at(roomAt(L, 'c'), 5, 5)], ['grass', 'grass']);
  assert.equal(at(roomAt(L, 'e'), 5, 1), 'floor');
  assert.equal(at(roomAt(L, 'sw'), 4, 4), 'bones');
  // water: the mire pooled, the pool and the foul lake awash, the puddle round the hole
  assert.deepEqual(L.rooms.filter((r) => r.water).map((r) => [r.kind, r.water.level, r.water.kind]), [['stagnantMire', 1, 'plain'], ['darkMirror', 2, 'plain'], ['deepWater', 2, 'foul'], ['hole', 1, 'plain']]);
  assert.equal(waterAt(roomAt(L, 'sw'), idx(4, 4)), 'dry', 'the island stands out of the lake');
  assert.equal(waterAt(roomAt(L, 'w'), idx(3, 3)), 'deep');
  // the mire's thin marsh air, its kind's
  assert.equal(KINDS.rooms.stagnantMire.air, 'marshAir');
  // the door from the hole to the tower: shut, not locked
  const door = L.passages.find((p) => p.a === place('ne') && p.b === place('e'));
  assert.deepEqual([door.kind, door.shut, !!door.locked], ['door', true, false]);
  // the draught: in at the second hole's nostril, out at the mire's
  goToLevel(g, 3, place('w'), 1, 3);
  act(g, { type: 'wait' });
  assert.deepEqual(draughtOf(g, L).path, [8, 5, 4, 3, 0]);
});

test('level 3, room by room: what lies where, and who lives where', () => {
  const L = level3(game());
  // [0,0] the stagnant mire: the moon's pair at their den on the reed bank, one group; leeches,
  // mosquitoes and snails; a bottle sunk in the mud
  const nw = roomAt(L, 'nw');
  const [blue, flesh] = animalsIn(nw);
  assert.deepEqual([blue.kind, blue.x, blue.y, at(nw, 1, 3)], ['blueDog', 1, 3, 'reeds']);
  assert.equal(flesh.kind, 'fleshDog');
  assert.equal(flesh.sys.animals.group, blue.id, 'the moon\'s pair, one group');
  assert.deepEqual(blue.roam, [place('w'), place('sw')]);
  assert.deepEqual(['leeches', 'mosquitoes', 'nakedSnails'].map((k) => !!stockAt(nw, k)), [true, true, true]);
  assert.deepEqual(looseAt(nw, 5, 4).map((it) => [it.key, it.hidden, at(nw, 5, 4)]), [['bottle', true, 'mud']]);
  // [1,0] the kitchen: the refrigerator on 6 charges with bread and two sandwiches; the empty cooler;
  // the table; the chest, locked, its key on the island
  const n = roomAt(L, 'n');
  const fridge = n.fx[idx(1, 1)];
  assert.deepEqual([fridge.kind, fridge.battery, keysOf(fridge.items)], ['refrigerator', { charges: 6 }, ['bread', 'sandwich', 'sandwich']]);
  assert.deepEqual(looseAt(n, 2, 1).map((it) => [it.key, (it.inside ?? []).length]), [['cooler', 0]]);
  assert.equal(at(n, 3, 3), 'table');
  const chest = n.fx[idx(5, 5)];
  assert.equal(chest.locked, 'kitchenChest3');
  assert.deepEqual(keysOf(chest.items), ['dynamite', 'matches', 'candle', 'lampOil', 'salt', 'whetstone', 'clothMask']);
  // [2,0] the tower, the cache: the ant heap and a small lion in the loose ground; by the bones at
  // the stairs, one who went down armed and laden
  const ne = roomAt(L, 'ne');
  assert.equal(at(ne, 5, 3), 'bones');
  assert.deepEqual([stockAt(ne, 'smallLions').x, stockAt(ne, 'smallLions').y], [2, 1], 'in its pit beside the heap');
  assert.deepEqual(keysOf(looseAt(ne, 5, 2)), ['belt', 'vest'], 'a pile of clothing');
  assert.deepEqual(looseAt(ne, 5, 4).map((it) => [it.key, keysOf(it.inside)]), [['backpack', ['plasticBag', 'knife', 'rag', 'wineBottle', 'pouch']]]);
  assert.deepEqual(ne.loose.map((it) => [it.key, it.ruin ?? 0]).sort(), [['backpack', 1], ['belt', 1], ['leatherArmour', 1], ['spear', 2], ['sword', 1], ['vest', 2], ['woodenShield', 2]]);
  // [0,1] the dark mirror at the stairs up: fish and mosquitoes; the dogs' ball; the line
  const w = roomAt(L, 'w');
  assert.equal(at(w, 0, 3), 'upstairs');
  assert.deepEqual(keysOf(looseAt(w, 1, 1)), ['ball']);
  assert.deepEqual(keysOf(looseAt(w, 5, 5)), ['fishingLine']);
  assert.ok(stockAt(w, 'fish') && stockAt(w, 'mosquitoes'));
  // [1,1] the soft grass: the flock asleep round its ram; the ladder; the clothes
  const c = roomAt(L, 'c');
  const flock = animalsIn(c);
  assert.deepEqual(flock.map((a) => [a.kind, a.asleep]), [['sheep', true], ['sheep', true], ['sheep', true]]);
  assert.deepEqual([flock[0].x, flock[0].y, flock[0].sys.animals.lead], [2, 2, true], 'the ram leads');
  assert.ok(flock.every((a) => a.sys.animals.group === flock[0].id));
  assert.deepEqual(keysOf(looseAt(c, 1, 4)), ['woodenLadder']);
  assert.deepEqual(keysOf(looseAt(c, 3, 5)), ['jacket', 'shirt', 'toolBelt', 'sneakers'], 'one pile');
  assert.equal(at(c, 1, 1), 'crystal');
  // [2,1] the hole, the pause: the hole and nothing else
  const e = roomAt(L, 'e');
  assert.equal(at(e, 3, 3), 'hole');
  assert.equal(e.loose.length + animalsIn(e).length + e.stocks.length, 0);
  // [0,2] the deep water: the foul lake, the drowned ram on its bottom with the leeches risen from
  // it; the sleep serpents on the island's roots; the key, the lantern and the machete with the
  // remains of one who swam to it
  const sw = roomAt(L, 'sw');
  assert.deepEqual(sw.corpses.map((cp) => [cp.kind, cp.x, cp.y, at(sw, cp.x, cp.y)]), [['sheep', 1, 5, 'foulWater']]);
  assert.deepEqual(['leeches', 'roundFish', 'fish'].map((k) => !!stockAt(sw, k)), [true, true, true]);
  assert.deepEqual(animalsIn(sw).map((a) => [a.kind, a.x, a.y, a.asleep, a.sys.animals.hidden, at(sw, a.x, a.y)]), [['sleepSerpent', 5, 4, true, true, 'roots'], ['sleepSerpent', 4, 5, true, true, 'roots']]);
  assert.deepEqual(looseAt(sw, 4, 4).map((it) => [it.key, it.opens]), [['steelKey', 'kitchenChest3']]);
  assert.deepEqual(keysOf(looseAt(sw, 5, 4)), ['lantern']);
  assert.deepEqual(looseAt(sw, 4, 5).map((it) => [it.key, it.ruin]), [['machete', 2]]);
  // [1,2] the house of health: the healing machine with no battery; the chest; the white bird
  // awake under the lantern
  const s = roomAt(L, 's');
  assert.deepEqual([s.fx[idx(2, 2)].kind, s.fx[idx(2, 2)].battery], ['healingMachine', null]);
  assert.deepEqual(keysOf(s.fx[idx(4, 4)].items), ['bandage', 'bandage', 'alcohol', 'pills', 'sewingKit', 'jar', 'vial']);
  assert.deepEqual(animalsIn(s).map((a) => [a.kind, a.x, a.y, a.asleep]), [['whiteBird', 3, 5, false]]);
  // [2,2] the hole: the puddle round it; a shovel, a torch, a crystal
  const se = roomAt(L, 'se');
  assert.deepEqual([waterAt(se, idx(2, 4)), waterAt(se, idx(3, 3)), at(se, 3, 3)], ['shallow', 'dry', 'hole']);
  assert.deepEqual([keysOf(looseAt(se, 1, 1)), keysOf(looseAt(se, 5, 5))], [['shovel'], ['torch']]);
});

test('level 3\'s economy, as opus-levels 4.1 and 4.2 deal it', () => {
  const L = level3(game());
  // food: 3 meals, all spoiling, in the refrigerator
  assert.equal(readyMealsOn(L), 3);
  assert.equal(fixturesOf(L, 'refrigerator')[0].fx.items.length, 3);
  // one battery of 6, the refrigerator's; the healing machine has none
  assert.deepEqual(L.rooms.flatMap((r) => Object.values(r.fx)).filter((fx) => fx.battery).map((fx) => [fx.kind, fx.battery.charges]), [['refrigerator', 6]]);
  // the wooden ladder, a stick of dynamite; no rope or hook
  assert.deepEqual(['woodenLadder', 'dynamite', 'rope', 'hook', 'battery'].map((k) => countOf(L, k)), [1, 1, 0, 0, 0]);
  // three small crystals
  assert.deepEqual(fixturesOf(L, 'crystal').map(({ room, fx }) => [room.kind, fx.x, fx.y, fx.size]), [['softGrass', 1, 1, 'small'], ['deepWater', 5, 5, 'small'], ['hole', 5, 1, 'small']]);
  // the refrigerator and the healing machine; no bed, no squeezer
  assert.deepEqual(['refrigerator', 'squeezer', 'healingMachine', 'bed'].map((k) => fixturesOf(L, k).length), [1, 0, 1, 0]);
  // one key, the kitchen chest's
  assert.deepEqual(thingsOn(L).filter((it) => it.key === 'steelKey' || it.key === 'key').map((it) => it.opens), ['kitchenChest3']);
  // part 07's things: the design's 45 but the two books (magic's, wave B)
  assert.equal(thingsOn(L).length, 43);
  // animals: 8 of 4 kinds (the moon's pair one kind of two); whole 13
  assert.equal(animalsOf(L).length, 8);
  assert.deepEqual([...new Set(animalsOf(L).map((a) => a.kind))].sort(), ['blueDog', 'fleshDog', 'sheep', 'sleepSerpent', 'whiteBird']);
  assert.equal(L.whole, 13);
});

test('level 3: from every passage of every room, every way and every fixture can be reached', () => {
  assertConnected(level3(game()));
});

test('level 3\'s ways: the stairs down and up, the two holes onto level 4', () => {
  const g = game(2);
  g.hp = g.maxHp = 1000;
  // the tower's stairs, down to just inside level 4's stairs up, and back
  goToLevel(g, 3, place('ne'), 5, 3);
  act(g, { type: 'move', dir: 'e' });
  assert.deepEqual([g.depth, g.room, g.x, g.y], [4, place('ne'), 5, 3]);
  act(g, { type: 'move', dir: 'e' });
  assert.deepEqual([g.depth, g.room, g.x, g.y], [3, place('ne'), 5, 3]);
  // the stairs up, to level 2's tower
  goToLevel(g, 3, place('w'), 1, 3);
  act(g, { type: 'move', dir: 'w' });
  assert.deepEqual([g.depth, g.room, g.x, g.y], [2, place('w'), 1, 3]);
  // the two holes, onto level 4's thirsty sand and its villi
  downHole(g, 3, place('e'), TEXT);
  assert.deepEqual([g.depth, g.room, g.x, g.y], [4, place('e'), 3, 3]);
  g.hp = 1000;
  downHole(g, 3, place('se'), TEXT);
  assert.deepEqual([g.depth, g.room, g.x, g.y], [4, place('se'), 3, 3]);
  assert.ok(view(g));
});

test('level 3: the key on the island opens the kitchen\'s chest', () => {
  const g = game(3);
  const L = level3(g);
  const n = roomAt(L, 'n');
  // locked without it
  goToLevel(g, 3, place('n'), 4, 5);
  act(g, { type: 'move', dir: 'e' });
  g.event = null;
  assert.equal(n.fx[idx(5, 5)].locked, 'kitchenChest3');
  // with it
  const key = roomAt(L, 'sw').loose.find((it) => it.key === 'steelKey');
  g.items.push({ key: 'steelKey', opens: key.opens, at: 'hand', inHand: true });
  assert.ok(keyFor(g, 'kitchenChest3'));
  act(g, { type: 'move', dir: 'e' });
  for (let k = 0; k < 3 && g.event && n.fx[idx(5, 5)].locked; k++) {
    const i = view(g).event.options.findIndex((o) => o.kind === 'action');
    if (i < 0) break;
    act(g, { type: 'choose', index: i });
  }
  assert.ok(!n.fx[idx(5, 5)].locked, 'unlocked');
});

test('level 3: 3000 turns of play from the stairs up, nothing breaks', () => {
  const g = game(33);
  longRun(g, 3, { place: place('w'), x: 1, y: 3 }, 3000);
  assert.ok(g.levels[3].clock >= 3000);
});
