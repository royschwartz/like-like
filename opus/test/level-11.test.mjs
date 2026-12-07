// Level 11, the domain with the luminous cave, as spec/opus-levels.md section 3 builds it and
// spec/opus-fill/level-11.md calibrates it: every room's key placements, the level's economy and
// bodies, its ways in and down, every room joined within itself, and 3000 turns of play on it.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { act } from '../src/game.js';
import { buildDungeon } from '../src/levels/load.js';
import { KINDS } from '../src/core/hooks.js';
import { goToLevel } from '../src/core/ways.js';
import { stockAt } from '../src/sys/life/api.js';
import { animalsIn } from '../src/sys/animals/api.js';
import { senseColor, landingOf, youAreWet } from '../src/sys/environment/api.js';
import { game, roomOf, at, idx, thingAt, thingsIn, animalsOfKind, economy, bodies, roomsJoined, jumpDown, longRun, place, S } from './level-10.kit.mjs';

const D = 11;
const empty = (a) => !!a.sys?.animals?.empty;

test('level 11: crystal walls everywhere, no lantern, no stairs down; its tendency the domain, with the luminous cave', () => {
  const level = game().levels[D];
  assert.deepEqual(level.tendency, ['domain', 'luminousCave']);
  assert.equal(level.stairs.filter((s) => s.way === 'down').length, 0);
  for (const room of level.rooms) {
    assert.equal(room.lanterns.length, 0);
    room.picture.forEach((row, y) => [...row].forEach((c, x) => {
      if (x === 0 || y === 0 || x === S - 1 || y === S - 1) assert.ok('C+n<'.includes(c), `${room.kind} (${x}, ${y}): ${c}`);
    }));
  }
});

test('level 11 [0,0] the frozen lake: ice over black water; the great crystal with lovers on it; a dark dog frozen in the ice; a gas mask by the remains; no double serpents', () => {
  const g = game();
  const r = roomOf(g, D, 'nw');
  for (let y = 2; y <= 4; y++) for (let x = 2; x <= 4; x++) assert.equal(at(r, x, y), 'ice');
  assert.equal(r.water?.under, 'black', 'black water under the ice');
  assert.equal(r.fx[idx(2, 1)]?.size, 'great');
  const lovers = stockAt(r, 'lovers');
  assert.deepEqual([lovers.x, lovers.y], [2, 1]);
  const [dog] = r.corpses;
  assert.deepEqual([dog.kind, dog.x, dog.y, dog.frozen], ['darkDog', 3, 3, true]);
  assert.equal(at(r, 3, 5), 'bones');
  assert.equal(thingAt(r, 'gasMask', 2, 5)?.ruin, 1);
  assert.equal(animalsIn(r).length, 0, 'the double serpents left the level (calibration)');
});

test('level 11 [1,0] the echo: the stairs up at (3, 0); a cock and a hen of the eternal birds, awake, starved and drained, ranging the echo and the hole', () => {
  const g = game();
  const r = roomOf(g, D, 'n');
  assert.equal(r.kind, 'echo');
  assert.equal(at(r, 3, 0), 'upstairs');
  const birds = animalsOfKind(r, 'eternalBird');
  assert.equal(birds.length, 2);
  assert.equal(birds[0].sys.animals.group, birds[1].sys.animals.group, 'a pair');
  for (const b of birds) {
    assert.ok(!b.asleep, 'awake by day');
    assert.equal(b.vigour, -2, 'starved');
    assert.ok(empty(b), 'drained by the Lantern');
    assert.deepEqual(b.roam, [place('n'), place('ne')]);
    assert.ok(b.x >= 4 && b.y >= 4, 'at the room\'s south-east, clear of the stairs\' landing');
  }
  assert.equal(thingsIn(r).length, 0);
});

test('level 11 [2,0] the hole to the dead water: the pause, its hole alone', () => {
  const g = game();
  const r = roomOf(g, D, 'ne');
  assert.deepEqual([r.hole.x, r.hole.y], [3, 3]);
  assert.equal(r.pass.s.kind, 'narrow');
  assert.deepEqual([thingsIn(r).length, animalsIn(r).length, r.stocks.length], [0, 0, 0]);
});

test('level 11 [0,1] the floor of bones: bones wall to wall; the dark dogs\' pack of three asleep at their den, drained; a mail shirt among the bones', () => {
  const g = game();
  const r = roomOf(g, D, 'w');
  for (let y = 1; y <= 5; y++) for (let x = 1; x <= 5; x++) assert.equal(at(r, x, y), 'bones');
  const dogs = animalsOfKind(r, 'darkDog');
  assert.equal(dogs.length, 3);
  assert.deepEqual([dogs[0].x, dogs[0].y], [3, 3], 'the den');
  assert.ok(dogs.every((d) => d.asleep && empty(d) && d.sys.animals.group === dogs[0].sys.animals.group));
  assert.equal(thingAt(r, 'mailShirt', 1, 1)?.ruin, 1);
});

test('level 11 [1,1] the luminous cave over the throne room: no hole; the great crystal with shards round it and lovers thick on it; the black birds roosting; the remains gone to the narrow room', () => {
  const g = game();
  const r = roomOf(g, D, 'c');
  assert.equal(r.hole, null);
  assert.equal(r.fx[idx(3, 3)]?.size, 'great');
  for (const [x, y] of [[3, 2], [2, 3], [4, 3], [3, 4]]) assert.equal(at(r, x, y), 'shards');
  assert.ok(stockAt(r, 'lovers').now >= 5, 'lovers thick');
  const birds = animalsOfKind(r, 'blackBird');
  assert.equal(birds.length, 2);
  assert.ok(birds.every((b) => b.asleep && !empty(b)));
  assert.equal(at(r, 3, 5), 'bareRock', 'no remains (calibration)');
  assert.equal(thingsIn(r).length, 0, 'the mace went with them');
});

test('level 11 [2,1] the narrow room: one square wide; the little king awake in its den of sand, the west arm\'s living gate; the remains of one who carried a light, a mace; hanged spiders in the strip', () => {
  const g = game();
  const r = roomOf(g, D, 'e');
  assert.equal(at(r, 2, 3), 'sand', 'its den (calibration)');
  assert.equal(at(r, 3, 2), 'bones', 'the remains (calibration)');
  const [king] = animalsOfKind(r, 'littleKing');
  assert.deepEqual([king.x, king.y, king.asleep], [2, 3, false]);
  assert.ok(!empty(king));
  assert.equal(thingAt(r, 'mace', 3, 1)?.ruin, 1);
  const webs = stockAt(r, 'hangedSpiders');
  assert.ok(webs && webs.now > 0);
  // nothing large comes in: its passages narrow or one square wide
  const open = r.t.filter((t, i) => KINDS.terrain[t]?.walk && !KINDS.terrain[t]?.passage).length;
  assert.equal(open, 7, 'the strip and the west arm');
});

test('level 11 [0,2] the room of light: bare rock and sand on high ground; the great crystal with lovers; lantern worms thick where the Lantern lies; the landing from level 10 clear', () => {
  const g = game();
  const r = roomOf(g, D, 'sw');
  assert.ok([[1, 1], [5, 1], [1, 5]].every(([x, y]) => at(r, x, y) === 'sand'));
  for (let y = 1; y <= 5; y++) for (let x = 1; x <= 5; x++) assert.equal(r.height[idx(x, y)], 'high');
  assert.equal(r.fx[idx(5, 5)]?.size, 'great');
  assert.ok(stockAt(r, 'lovers'));
  const worms = stockAt(r, 'lanternWorms');
  assert.deepEqual([worms.x, worms.y, worms.now >= 5], [3, 3, true]);
  assert.deepEqual([animalsIn(r).length, thingsIn(r).length], [0, 0]);
});

test('level 11 [1,2] the hole onto the Shell: the pause, its hole alone', () => {
  const g = game();
  const r = roomOf(g, D, 's');
  assert.deepEqual([r.hole.x, r.hole.y], [3, 3]);
  assert.deepEqual([thingsIn(r).length, animalsIn(r).length, r.stocks.length], [0, 0, 0]);
});

test('level 11 [2,2] the crossing: bare rock, swept; the great crystal with lovers; nothing else', () => {
  const g = game();
  const r = roomOf(g, D, 'se');
  assert.equal(r.fx[idx(5, 5)]?.size, 'great');
  assert.ok(stockAt(r, 'lovers'));
  assert.deepEqual([animalsIn(r).length, thingsIn(r).length], [0, 0]);
  assert.ok(r.t.every((t) => !KINDS.terrain[t]?.walk || KINDS.terrain[t]?.passage || t === 'bareRock'));
});

test('level 11\'s economy: four great crystals (24 love), and nothing else of the economy', () => {
  const e = economy(game().levels[D]);
  assert.deepEqual(e.crystals, { small: 0, plain: 0, great: 4 });
  assert.equal(e.love, 24);
  assert.deepEqual([e.meals, e.batteries, e.rope, e.ropesHanging, e.ladders, e.hooks, e.dynamite, e.books], [0, 0, 0, 0, 0, 0, 0, 0]);
  assert.deepEqual([e.refrigerators, e.squeezers, e.healingMachines, e.computers, e.beds, e.keys, e.locks], [0, 0, 0, 0, 0, 0, 0]);
  // three things only, of those who came before
  const things = game().levels[D].rooms.flatMap((r) => thingsIn(r)).map((it) => it.key).sort();
  assert.deepEqual(things, ['gasMask', 'mace', 'mailShirt']);
});

test('level 11\'s bodies (calibration): 8 of 4 kinds, whole 13; only kinds that do not fear the lords', () => {
  const level = game().levels[D];
  assert.deepEqual(bodies(level), { bodies: 8, kinds: 4, whole: 13 });
  for (const room of level.rooms) for (const a of animalsIn(room)) assert.ok(KINDS.creatures[a.kind].lordProof, a.kind);
});

test('level 11: the sense page of each empty room in its kind\'s colour', () => {
  const g = game();
  for (const name of ['ne', 'sw', 's', 'se']) {
    const r = roomOf(g, D, name);
    assert.equal(senseColor(r), KINDS.rooms[r.kind].color, name);
  }
});

test('level 11\'s ways: in by the stairs from level 10 and its two holes; down the hole onto the Shell\'s ash and the hole into the dead water, where a fall does not hurt', () => {
  const levels = buildDungeon();
  for (const name of ['sw', 'se']) assert.deepEqual(levels[10].places[place(name)].hole.below, { depth: D, room: place(name), x: 3, y: 3 });
  assert.ok(levels[D].stairs.some((s) => s.way === 'up' && s.place === place('n') && s.x === 3 && s.y === 0));
  // down onto the Shell's ash
  const g = game(2);
  jumpDown(g, D, 's');
  assert.deepEqual([g.depth, g.room, g.x, g.y], [12, place('s'), 3, 3]);
  assert.equal(at(roomOf(g, 12, 's'), 3, 3), 'ash');
  // down into the dead water: deep water, the soft way down (the environment's landing says no
  // injury; the body's fall does not read it yet: NOTES.md, "Level 11")
  const h = game(3);
  jumpDown(h, D, 'ne');
  assert.deepEqual([h.depth, h.room, h.x, h.y], [12, place('ne'), 3, 3]);
  assert.equal(at(roomOf(h, 12, 'ne'), 3, 3), 'foulWater');
  assert.equal(landingOf(h), 0, 'deep water: a fall with no injury');
  assert.ok(youAreWet(h), 'and you are wet in foul water');
  // the stairs back up to level 10's tower
  const k = game(4);
  goToLevel(k, D, place('n'), 3, 1);
  act(k, { type: 'move', dir: 'n' });
  assert.deepEqual([k.depth, k.room, k.x, k.y], [10, place('n'), 3, 1]);
});

test('level 11: every room joined within itself, from each way in to every passage, way and fixture', () => {
  roomsJoined(game().levels[D], { sw: [[3, 3]], se: [[3, 3]] });
});

test('level 11: 3000 turns of play on it, every room in turn, a blade, a lit torch and empty hands, break nothing', () => {
  const seen = longRun(D, 3000);
  assert.ok(seen.rooms.size >= 7, `rooms played: ${seen.rooms.size}`);
  assert.ok(seen.kinds.size >= 4, `kinds seen: ${[...seen.kinds]}`);
});
