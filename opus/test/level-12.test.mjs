// Level 12, the domain with the dead water, as spec/opus-levels.md section 3 builds it and
// spec/opus-fill/level-12.md calibrates it: every room's key placements, the level's economy and
// bodies, its ways in, every room joined within itself, and 3000 turns of play on it.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { act } from '../src/game.js';
import { buildDungeon } from '../src/levels/load.js';
import { KINDS } from '../src/core/hooks.js';
import { goToLevel } from '../src/core/ways.js';
import { stockAt, livesAt } from '../src/sys/life/api.js';
import { animalsIn } from '../src/sys/animals/api.js';
import { waterAt, puffs, thick } from '../src/sys/environment/api.js';
import { senseColor } from '../src/sys/environment/api.js';
import { healthOf } from '../src/sys/life/api.js';
import { lordAt, squaresOf, openGreatDoor, doorLines, doorOpen } from '../src/sys/lords/api.js';
import { LORDS } from '../src/levels/plan.js';
import { game, roomOf, at, idx, thingAt, thingsIn, animalsOfKind, economy, bodies, roomsJoined, longRun, place, plantOf, lordOf, S } from './level-10.kit.mjs';

const D = 12;

test('level 12: eight rooms round the throne room, [0,0] solid rock; crystal walls, no lantern; nothing below it', () => {
  const level = game().levels[D];
  assert.equal(level.places[0], null);
  assert.equal(level.rooms.length, 8);
  assert.deepEqual(level.tendency, ['domain', 'deadWater']);
  assert.equal(level.rooms.filter((r) => r.hole).length + level.stairs.filter((s) => s.way === 'down').length, 0);
  for (const room of level.rooms) assert.equal(room.lanterns.length, 0);
});

test('level 12 [1,0] the frozen lake: ice over cold water; the last stem frozen in it; the double serpents, a pair, hidden at the ice\'s edge; a steel shield by the remains of one who came for the last stem', () => {
  const g = game();
  const r = roomOf(g, D, 'n');
  for (let y = 1; y <= 4; y++) for (let x = 2; x <= 4; x++) assert.equal(at(r, x, y), 'ice');
  assert.equal(r.water?.under, 'cold');
  const snakes = animalsOfKind(r, 'doubleSerpent');
  assert.equal(snakes.length, 2);
  assert.equal(snakes[0].sys.animals.group, snakes[1].sys.animals.group, 'a pair: kill one and the other follows you');
  assert.ok(snakes.every((s) => s.sys.animals.hidden && at(r, s.x, s.y) !== 'ice'), 'hidden, off the ice');
  assert.equal(at(r, 1, 5), 'bones', 'the remains (calibration)');
  assert.equal(thingAt(r, 'steelShield', 2, 5)?.ruin, 1);
  // the one whole dose there is, in the ice, cut out in 20 turns with a blade
  const stem = plantOf(r, 'lastStem');
  assert.deepEqual([stem.x, stem.y, at(r, 3, 3)], [3, 3, 'ice']);
  assert.deepEqual([KINDS.materials.lastStem.gather, KINDS.materials.lastStem.turns], ['cut', 20]);
  const all = game().levels.flatMap((l) => l.rooms.flatMap((room) => room.sys?.matter?.plants ?? []));
  assert.equal(all.filter((p) => p.key === 'lastStem').length, 1, 'one in the dungeon');
});

test('level 12 [2,0] the dead water: deep foul water, a shore of bones west and south; the circular serpent on the shore; the black birds waiting; a drowned dark dog washed up, stale; leeches thick, flies; thin fume', () => {
  const g = game();
  const r = roomOf(g, D, 'ne');
  for (let y = 1; y <= 4; y++) for (let x = 2; x <= 5; x++) assert.equal(at(r, x, y), 'foulWater');
  for (let y = 1; y <= 5; y++) assert.equal(at(r, 1, y), 'bones');
  for (let x = 1; x <= 5; x++) assert.equal(at(r, x, 5), 'bones');
  const [snake] = animalsOfKind(r, 'circularSerpent');
  assert.deepEqual([snake.x, snake.y], [1, 1]);
  const birds = animalsOfKind(r, 'blackBird');
  assert.equal(birds.length, 2);
  assert.ok(birds.every((b) => !b.asleep && at(r, b.x, b.y) === 'bones'), 'awake, on the shore');
  assert.deepEqual(birds[0].roam, [place('ne'), place('e'), place('se')]);
  const [dog] = r.corpses;
  assert.deepEqual([dog.kind, dog.x, dog.y], ['darkDog', 2, 5]);
  assert.ok(dog.age >= 200 && dog.meat > 0, 'whole, some 200 turns dead');
  // a mirror cap grown on it, the dog's own red (what it grew on)
  const cap = plantOf(r, 'mirrorCap');
  assert.deepEqual([cap.x, cap.y, cap.color], [2, 5, KINDS.creatures.darkDog.color]);
  assert.ok(stockAt(r, 'leeches').now >= 6 && stockAt(r, 'flies'));
  assert.ok(puffs(r, 'fume') > 0 && !thick(r, 'fume'));
  // the landing and the shore by the south passage clear
  assert.ok(!animalsIn(r).some((a) => (a.x === 3 && a.y === 3) || (a.x === 3 && a.y === 5)));
});

test('level 12 [0,1] the narrow room: a dead-end strip; the dark dogs\' den, three asleep in it; the web across its mouth at (3, 5)', () => {
  const g = game();
  const r = roomOf(g, D, 'w');
  const dogs = animalsOfKind(r, 'darkDog');
  assert.deepEqual(dogs.map((d) => [d.x, d.y]).sort(), [[3, 2], [3, 3], [3, 4]]);
  assert.ok(dogs.every((d) => d.asleep && !d.sys.animals.empty));
  const web = stockAt(r, 'hangedSpiders');
  assert.deepEqual([web.x, web.y, web.reach], [3, 5, 0]);
  assert.ok(livesAt(r, web, idx(3, 5)) && !livesAt(r, web, idx(3, 4)), 'on the strip\'s last square only');
  assert.equal(at(r, 3, 6), 'door', 'not on the passage square');
});

test('level 12 [1,1] the throne room: shut behind the great door, its two halves in the throne room\'s south wall and the bottom\'s north; the computer against the north wall; nothing else', () => {
  const g = game();
  const r = roomOf(g, D, 'c');
  const bottom = roomOf(g, D, 's');
  assert.equal(at(r, 3, 1), 'computer');
  assert.equal(r.fx[idx(3, 1)]?.kind, 'computer');
  assert.ok(Object.values(r.pass).every((p) => !p), 'no passage while it is shut');
  assert.deepEqual([animalsIn(r).length, thingsIn(r).length, r.stocks.length], [0, 0, 0]);
  assert.equal(r.picture[6][3], 'G', 'the great door drawn in its south wall');
  assert.equal(bottom.picture[0][3], 'G', 'and in the bottom\'s north wall');
  assert.deepEqual([at(r, 3, 6), at(bottom, 3, 0)], ['greatDoorShut', 'greatDoorShut']);
  assert.ok(!doorOpen(g));
  // the square inside the door kept free of lords; the computer's screen the only light within
  assert.deepEqual(r.sys.lords.beforeDoor, { x: 3, y: 5 });
  // the door's page: three slots, the Lantern's, the Shell's, the Guide's, all empty
  assert.deepEqual(g.lords.map((L) => L.kind), LORDS.map((l) => l.lord));
  assert.deepEqual(doorLines(g).map(([line]) => line.glyph.drawing), ['tile', 'tile', 'tile']);
});

test('level 12: the third crown opens the great door, the throne room joins the bottom, and the computer is reached from the Shell\'s ash', () => {
  const g = game(9);
  for (const L of g.lords) {
    L.dead = true;
    g.crowns[L.slot] = true;
  }
  openGreatDoor(g, []);
  const level = g.levels[D];
  const throne = roomOf(g, D, 'c');
  const bottom = roomOf(g, D, 's');
  assert.deepEqual([at(throne, 3, 6), at(bottom, 3, 0)], ['door', 'door']);
  assert.deepEqual([throne.nb.s, bottom.nb.n], [bottom.id, throne.id]);
  assert.deepEqual(doorLines(g).map(([line]) => line.glyph.cut), ['upper', 'upper', 'upper'], 'each crown in its slot');
  // every room joined within itself again, the throne room now from its door
  roomsJoined(level, { ne: [[3, 3]], s: [[3, 3]] });
  // from the bottom's landing through the door to the computer
  goToLevel(g, D, bottom.id, 3, 1);
  g.event = null;
  act(g, { type: 'move', dir: 'n' });
  assert.equal(g.room, throne.id);
  for (let k = 0; k < 6 && g.event?.id !== 'computer'; k++) act(g, { type: 'move', dir: 'n' });
  assert.equal(g.event?.id, 'computer', 'its page');
});

test('level 12 [2,1] the floor of bones: the pause, bones and the noise of your own steps', () => {
  const g = game();
  const r = roomOf(g, D, 'e');
  for (let y = 1; y <= 5; y++) for (let x = 1; x <= 5; x++) assert.equal(at(r, x, y), 'bones');
  assert.deepEqual([animalsIn(r).length, thingsIn(r).length, r.stocks.length], [0, 0, 0]);
});

test('level 12 [0,2] the stagnant mire: mud, foul shallows and reeds; marsh air at 8 puffs, thick; leeches; a whetstone', () => {
  const g = game();
  const r = roomOf(g, D, 'sw');
  const shallows = [[3, 1], [2, 2], [3, 2], [4, 2], [2, 3], [3, 3], [4, 3], [2, 4], [4, 4]];
  for (const [x, y] of shallows) {
    assert.equal(waterAt(r, idx(x, y)), 'shallow', `(${x}, ${y})`);
    assert.equal(at(r, x, y), 'shallowFoul', `(${x}, ${y}) foul`);
  }
  assert.equal(puffs(r, 'marshAir'), 8);
  assert.ok(thick(r, 'marshAir'));
  assert.ok(stockAt(r, 'leeches'));
  assert.ok(thingAt(r, 'whetstone', 1, 4));
});

test('level 12 [1,2] the bottom, the Shell\'s temple: ash; the great door in its north wall; THE NAMELESS SHELL lying before it as if dead; the heap at (5, 1) with flies, worms and beetles in it; the great crystal; the landing on the ash clear, one square south of it', () => {
  const g = game();
  const r = roomOf(g, D, 's');
  assert.equal(at(r, 3, 3), 'ash');
  assert.equal(r.t.filter((t) => t === 'ash').length, 23);
  assert.equal(at(r, 5, 1), 'bones', 'the heap');
  for (const kind of ['flies', 'worms', 'beetles']) {
    const s = stockAt(r, kind);
    assert.ok(s && s.now > 0, kind);
    assert.ok(livesAt(r, s, idx(5, 1)) && !livesAt(r, s, idx(3, 3)), `${kind} in the heap only`);
  }
  assert.equal(r.fx[idx(5, 5)]?.size, 'great');
  assert.deepEqual([animalsIn(r).length, thingsIn(r).length], [0, 0]);
  const L = lordOf(g, 'namelessShell');
  assert.deepEqual([L.depth, L.room, L.x, L.y, L.asleep], [D, place('s'), 3, 1, true]);
  assert.deepEqual(L.home, { depth: D, room: place('s'), x: 3, y: 1 });
  assert.deepEqual(squaresOf(L), [[3, 1], [3, 2]], 'its crown before the door, its lower square on the ash');
  assert.equal(lordAt(g, r, 3, 3), null, 'the landing clear');
  assert.equal(at(r, 3, 2), 'ash');
});

test('level 12 [2,2] the luminous cave: the great crystal, shards round it, lovers thick; a flask by the remains, black cap on their bones', () => {
  const g = game();
  const r = roomOf(g, D, 'se');
  assert.equal(r.fx[idx(3, 3)]?.size, 'great');
  assert.ok(stockAt(r, 'lovers').now >= 5);
  assert.equal(at(r, 3, 5), 'bones');
  assert.ok(thingAt(r, 'flask', 2, 5));
  const cap = plantOf(r, 'blackCap');
  assert.deepEqual([cap.x, cap.y], [3, 5]);
});

test('level 12\'s economy: two great crystals (12 love), the computer; nothing ready-made, no battery, rope, ladder, hook, dynamite, book, bed or key; the Shell at home, the level barren while it lives', () => {
  const level = game().levels[D];
  const e = economy(level);
  assert.deepEqual(e.crystals, { small: 0, plain: 0, great: 2 });
  assert.equal(e.love, 12);
  assert.equal(e.computers, 1);
  assert.deepEqual([e.meals, e.batteries, e.rope, e.ropesHanging, e.ladders, e.hooks, e.dynamite, e.books], [0, 0, 0, 0, 0, 0, 0, 0]);
  assert.deepEqual([e.refrigerators, e.squeezers, e.healingMachines, e.beds, e.keys, e.locks], [0, 0, 0, 0, 0, 0]);
  const things = level.rooms.flatMap((r) => thingsIn(r)).map((it) => it.key).sort();
  assert.deepEqual(things, ['flask', 'steelShield', 'whetstone'], 'three things, of those who came before');
  // three plants, none of them food (calibration): the last stem, mirror cap, black cap
  const plants = level.rooms.flatMap((r) => (r.sys?.matter?.plants ?? []).map((p) => p.key)).sort();
  assert.deepEqual(plants, ['blackCap', 'lastStem', 'mirrorCap']);
  const g = game();
  assert.deepEqual(g.lords.filter((L) => L.home.depth === D).map((L) => L.kind), ['namelessShell']);
  assert.equal(healthOf(g, g.levels[D]), 'barren');
});

test('level 12\'s bodies (calibration): 8 of 4 kinds, whole 14', () => {
  const level = game().levels[D];
  assert.deepEqual(bodies(level), { bodies: 8, kinds: 4, whole: 14 });
  for (const room of level.rooms) for (const a of animalsIn(room)) assert.ok(KINDS.creatures[a.kind].lordProof, a.kind);
});

test('level 12: the sense page of each empty room in its kind\'s colour', () => {
  const g = game();
  for (const name of ['c', 'e', 's']) {
    const r = roomOf(g, D, name);
    assert.equal(senseColor(r), KINDS.rooms[r.kind].color, name);
  }
});

test('level 12\'s ways in: level 11\'s holes over the dead water (3, 3) and the Shell\'s ash (3, 3); the stairs of level 11 do not go on down', () => {
  const levels = buildDungeon();
  assert.deepEqual(levels[11].places[place('ne')].hole.below, { depth: D, room: place('ne'), x: 3, y: 3 });
  assert.deepEqual(levels[11].places[place('s')].hole.below, { depth: D, room: place('s'), x: 3, y: 3 });
  assert.equal(waterAt(levels[D].places[place('ne')], idx(3, 3)), 'deep');
  assert.equal(levels[D].stairs.length, 0);
  // from the dead water round to the bottom by open passages: the floor of bones and the cave
  const g = game(5);
  goToLevel(g, D, place('ne'), 3, 5);
  act(g, { type: 'move', dir: 's' });
  assert.equal(g.room, place('e'));
});

test('level 12: every room joined within itself, from each way in to every passage, way and fixture (the throne room from the great door\'s inner square)', () => {
  roomsJoined(game().levels[D], { ne: [[3, 3]], s: [[3, 3]] }, { c: [[3, 5]] });
});

test('level 12: 3000 turns of play on it, every room in turn, a blade, a lit torch and empty hands, break nothing', () => {
  const seen = longRun(D, 3000);
  assert.ok(seen.rooms.size >= 7, `rooms played: ${seen.rooms.size}`);
  assert.ok(seen.kinds.size >= 4, `kinds seen: ${[...seen.kinds]}`);
});
