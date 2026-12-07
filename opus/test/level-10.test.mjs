// Level 10, the deep water with the dead water, as spec/opus-levels.md section 3 builds it and
// spec/opus-fill/level-10.md calibrates it: every room's key placements, the level's economy and
// bodies, its ways in and down, every room joined within itself, and 3000 turns of play on it.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { act } from '../src/game.js';
import { buildDungeon } from '../src/levels/load.js';
import { KINDS } from '../src/core/hooks.js';
import { WEAPONS } from '../src/levels/plan.js';
import { waterAt, puffs, thick } from '../src/sys/environment/api.js';
import { stockAt } from '../src/sys/life/api.js';
import { animalsIn } from '../src/sys/animals/api.js';
import { senseColor } from '../src/sys/environment/api.js';
import { game, roomOf, at, idx, thingAt, thingsIn, animalsOfKind, economy, bodies, roomsJoined, jumpDown, longRun, place, plantOf, lordOf, S } from './level-10.kit.mjs';
import { goToLevel } from '../src/core/ways.js';
import { DIRS, STEP } from '../src/core/world.js';
import { view } from '../src/game.js';
import { placesIn } from '../src/sys/lords/api.js';
import { openFor } from '../src/sys/lords/state.js';
import { CONFIG } from '../src/config.js';
import { TEXT } from '../src/text.js';

const D = 10;

test('level 10 [0,0] the dead water: deep foul water, a shore of bones; the great fish awake in it; the drowned\'s sword and gauntlets sunk, the tear stone on the bottom; leeches, beetles, flies; thin fume; the bars rise from the tower only', () => {
  const g = game();
  const r = roomOf(g, D, 'nw');
  assert.equal(r.kind, 'deadWater');
  for (let y = 1; y <= 4; y++) for (let x = 1; x <= 5; x++) assert.equal(waterAt(r, idx(x, y)), 'deep', `(${x}, ${y}) deep`);
  assert.equal(r.water.kind, 'foul');
  for (let x = 1; x <= 5; x++) assert.equal(at(r, x, 5), 'bones');
  const [fish] = animalsOfKind(r, 'greatFish');
  assert.ok(fish && !fish.asleep && waterAt(r, idx(fish.x, fish.y)) === 'deep', 'the great fish awake in the deep');
  assert.equal(animalsIn(r).length, 1, 'the black birds left the level (calibration)');
  // adrift on the dead, sunk to the bottom: you dive for them
  assert.equal(thingAt(r, 'longSword', 2, 2)?.ruin, 1);
  assert.equal(thingAt(r, 'gauntlets', 4, 1)?.ruin, 1);
  assert.ok(thingAt(r, 'tearStone', 3, 4), 'the tear stone on the bottom');
  assert.equal(r.loose?.length ?? 0, 0, 'nothing floats');
  assert.ok(stockAt(r, 'leeches')?.now >= 6, 'leeches thick');
  assert.ok(stockAt(r, 'beetles') && stockAt(r, 'flies'), 'beetles and flies on the shore');
  assert.ok(puffs(r, 'fume') > 0 && !thick(r, 'fume'), 'thin fume');
  assert.equal(r.pass.e.kind, 'barred');
  assert.equal(r.pass.e.raisesFrom, place('n'), 'raised from the tower only');
});

test('level 10 [1,0] the tower: the stairs down in its north wall; in by the flooded passage into the sump or the bars; the circular serpent coiled by the stairs; the third book of divination and a candle by the remains', () => {
  const g = game();
  const r = roomOf(g, D, 'n');
  assert.equal(at(r, 3, 0), 'stairs');
  assert.equal(r.pass.s.kind, 'flooded');
  assert.equal(r.pass.w.kind, 'barred');
  assert.equal(waterAt(r, idx(3, 5)), 'deep', 'the sump');
  assert.equal(at(r, 1, 1), 'bones', 'the remains');
  const [snake] = animalsOfKind(r, 'circularSerpent');
  assert.deepEqual([snake.x, snake.y], [4, 2]);
  assert.equal(animalsIn(r).length, 1);
  const candle = thingAt(r, 'candle', 2, 2);
  assert.ok(candle && candle.burnt > 0, 'a candle, part burnt');
  // the third book of divination (large), fair, in its school's cover colour; its acts as part 02
  const book = thingAt(r, 'largeDivinationBook', 2, 1);
  assert.equal(book?.ruin, 1, 'a step worse than it came, with the remains');
  assert.equal(book.color, 'light-yellow', 'divination\'s cover');
  assert.deepEqual(KINDS.items.largeDivinationBook.book.acts, ['senseOfLiving', 'truthOfShadow', 'gazeOfJustice']);
  assert.equal(KINDS.items.largeDivinationBook.book.grade, 'third');
  assert.equal(thingAt(r, 'mace', 1, 2), null, 'the mace went to the throat (calibration)');
});

test('level 10 [2,0] the stagnant mire: mud, shallows, reeds; marsh air already thick; the light green sickle in the shallows; a plain crystal; the beast of tears asleep in the reeds and the inner beast awake in the mud', () => {
  const g = game();
  const r = roomOf(g, D, 'ne');
  assert.equal(r.kind, 'stagnantMire');
  assert.ok(thick(r, 'marshAir'), 'thick marsh air');
  const sickle = WEAPONS.find((w) => w.depth === D);
  assert.equal(sickle.weapon, 'lightGreenSickle');
  assert.ok(thingAt(r, 'lightGreenSickle', ...sickle.at), 'the sickle on its square');
  assert.equal(waterAt(r, idx(...sickle.at)), 'shallow', 'in the shallows');
  assert.equal(r.fx[idx(5, 4)]?.kind, 'crystal');
  assert.equal(r.fx[idx(5, 4)].size, 'plain');
  const [tears] = animalsOfKind(r, 'beastOfTears');
  const [inner] = animalsOfKind(r, 'innerBeast');
  assert.ok(tears.asleep && at(r, tears.x, tears.y) === 'reeds', 'the beast of tears asleep in the reeds');
  assert.ok(!inner.asleep && at(r, inner.x, inner.y) === 'mud', 'the inner beast awake in the mud');
});

test('level 10 [0,1] the hanged tree: the root hangs to (3, 3) from level 9, and cannot be taken; great roots; dynamite and a spear by the remains; the Lantern\'s places on its north wall and the Guide\'s crossing at the root\'s foot', () => {
  const levels = buildDungeon();
  const r = levels[D].places[place('w')];
  assert.equal(at(r, 3, 3), 'rope', 'the root\'s foot');
  assert.ok(r.ropeUp && r.ropeUp.depth === 9, 'it leads up to level 9');
  assert.ok(levels[9].places[place('w')].hole.tiedTo?.fixed, 'a root, not a rope you can take');
  assert.ok(r.t.filter((t) => t === 'roots').length >= 8, 'great roots through the room');
  assert.equal(at(r, 3, 5), 'bones');
  const g = game();
  const room = roomOf(g, D, 'w');
  assert.ok(thingAt(room, 'dynamite', 2, 5));
  assert.equal(thingAt(room, 'steelSpear', 4, 5)?.ruin, 1);
  // the Lantern's place (the north wall) and the Guide's crossing (the foot of the root) stay clear
  assert.equal(animalsIn(room).length, 0);
  assert.ok(!thingsIn(room).some((it) => it.y <= 2 || (it.x === 3 && it.y === 3)));
  // the Lantern may appear against the north wall, either side of the passage; the Guide at the
  // root's foot, east or west of it; every spot open to it
  const lantern = lordOf(g, 'awareLantern');
  const guide = lordOf(g, 'impersonalGuide');
  assert.deepEqual(placesIn(g, lantern, room), [[2, 1], [4, 1]]);
  assert.deepEqual(placesIn(g, guide, room), [[4, 3], [2, 3]]);
  for (const [x, y] of placesIn(g, lantern, room)) assert.ok(openFor(g, lantern, room, x, y), `the Lantern at (${x}, ${y})`);
  for (const [x, y] of placesIn(g, guide, room)) assert.ok(openFor(g, guide, room, x, y), `the Guide at (${x}, ${y})`);
  assert.equal(CONFIG.lords.crossings[D], place('w'), 'its crossing on this level');
});

test('level 10: the Guide on its round comes to the foot of the root the first time you are on the level, and waits there', () => {
  const g = game(6);
  const guide = lordOf(g, 'impersonalGuide');
  goToLevel(g, D, place('n'), 2, 3);
  for (let k = 0; k < CONFIG.lords.coming + 3 && !(guide.depth === D && !guide.coming); k++) act(g, { type: 'wait' });
  assert.deepEqual([guide.depth, guide.room], [D, place('w')], 'at the hanged tree');
  assert.ok([[4, 3], [2, 3]].some(([x, y]) => guide.x === x && guide.y === y), `beside the root: ${guide.x}, ${guide.y}`);
});

test('level 10 [1,1] the deep water: a lake to the walls, a bank at each side passage, flooded north and south; the fish of music; constant fish, round fish, and few fish, tainted; the red branch on the bottom', () => {
  const g = game();
  const r = roomOf(g, D, 'c');
  assert.deepEqual([r.pass.n.kind, r.pass.s.kind, r.pass.e.kind, r.pass.w.kind], ['flooded', 'flooded', 'open', 'open']);
  assert.equal(waterAt(r, idx(1, 3)), 'dry');
  assert.equal(waterAt(r, idx(5, 3)), 'dry');
  assert.equal(r.t.filter((t, i) => waterAt(r, i) === 'deep').length, 23, 'deep to the walls but the two banks');
  const [fish] = animalsOfKind(r, 'fishOfMusic');
  assert.ok(fish && !fish.asleep && waterAt(r, idx(fish.x, fish.y)) === 'deep');
  assert.ok(stockAt(r, 'constantFish') && stockAt(r, 'roundFish'));
  assert.equal(stockAt(r, 'fish').taint?.color, 'violet', 'the lake\'s fish tainted by the dead water');
  assert.ok(thingAt(r, 'redBranch', 2, 5), 'the red branch on the bottom');
  assert.equal(r.loose?.length ?? 0, 0, 'sunk, dived for');
});

test('level 10 [2,1] the dark mirror: a foul deep pool to land in; reeds round it, the green wand in them; leeches and mosquitoes; the kit of one who landed before on the east bank; a bandage', () => {
  const g = game();
  const r = roomOf(g, D, 'e');
  for (let y = 2; y <= 4; y++) for (let x = 2; x <= 4; x++) assert.equal(at(r, x, y), 'foulWater', `(${x}, ${y})`);
  assert.equal(at(r, 5, 4), 'bones', 'the remains (calibration)');
  assert.ok(stockAt(r, 'leeches') && stockAt(r, 'mosquitoes'));
  assert.equal(thingAt(r, 'filter', 5, 3)?.ruin, 1);
  assert.equal(thingAt(r, 'steelShield', 5, 5)?.ruin, 1);
  assert.equal(thingAt(r, 'gasMask', 4, 5)?.ruin, 1);
  assert.ok(thingAt(r, 'bandage', 3, 5));
  assert.equal(thingAt(r, 'gasMask', 1, 3), null, 'the west bank clear');
  const wand = plantOf(r, 'greenWand');
  assert.deepEqual([wand.x, wand.y], [1, 2]);
  assert.equal(at(r, 1, 2), 'reeds', 'in the reeds');
  assert.equal(plantOf(r, 'caspetres'), null, 'caspetres out of the level (calibration)');
});

test('level 10 [0,2] the hole over the Lantern: its hole, and a look down at the Lantern asleep beside the landing; a plain crystal; the canister, flask and three vials beside the remains of one who came to drop them', () => {
  const g = game();
  const r = roomOf(g, D, 'sw');
  assert.deepEqual([r.hole.x, r.hole.y], [3, 3]);
  assert.equal(r.pass.n.kind, 'narrow');
  assert.equal(r.fx[idx(1, 1)]?.size, 'plain');
  assert.equal(at(r, 5, 2), 'bones', 'the remains (calibration)');
  assert.equal(thingAt(r, 'canister', 5, 1)?.ruin, 1);
  assert.ok(thingAt(r, 'flask', 4, 2));
  assert.deepEqual(thingsIn(r).filter((it) => it.key === 'vial').map((it) => [it.x, it.y]).sort(), [[4, 1], [4, 3], [5, 3]]);
  // a look down: the bare rock you would land on, and the Lantern asleep beside it in its glow
  assert.deepEqual(lookDown(game(8), 'sw'), ['bare rock', `${TEXT.lords.seen.awareLantern}, bare rock`]);
});

// The lines a look down the hole of a room shows: the square below, and the lit ones beside it;
// null where it is not offered (nothing there to see).
function lookDown(g, name) {
  const room = roomOf(g, D, name);
  const h = room.hole;
  goToLevel(g, D, room.id, h.out.x, h.out.y);
  act(g, { type: 'move', dir: DIRS.find((d) => h.out.x + STEP[d][0] === h.x && h.out.y + STEP[d][1] === h.y) });
  assert.equal(g.event?.id, 'hole');
  const k = view(g).event.options.findIndex((o) => o.label === TEXT.environment.choice.lookDown);
  if (k < 0) return null;
  act(g, { type: 'choose', index: k });
  return view(g).event.lines.map((l) => l.text);
}

test('level 10 [1,2] the throat: an island of air in deep water, its one way out flooded north; three seals hauled out, asleep and weakened; a mace by the remains of one who never dived out', () => {
  const g = game();
  const r = roomOf(g, D, 's');
  assert.deepEqual(Object.entries(r.pass).filter(([, p]) => p).map(([d, p]) => [d, p.kind]), [['n', 'flooded']]);
  for (let y = 2; y <= 4; y++) for (let x = 2; x <= 4; x++) assert.equal(waterAt(r, idx(x, y)), 'dry', `the island (${x}, ${y})`);
  assert.equal(r.t.filter((t, i) => waterAt(r, i) === 'deep').length, 16, 'deep round it');
  const seals = animalsOfKind(r, 'seal');
  assert.deepEqual(seals.map((a) => [a.x, a.y]), [[2, 2], [4, 2], [2, 4]]);
  for (const a of seals) {
    assert.ok(a.asleep, 'the deepest sleepers');
    assert.equal(a.vigour, -1, 'weakened');
    assert.deepEqual(a.roam, [place('s'), place('c')], 'they range the lake');
  }
  assert.equal(at(r, 4, 4), 'bones', 'the remains (calibration)');
  assert.equal(thingAt(r, 'mace', 4, 3)?.ruin, 1);
  assert.ok(!animalsIn(r).some((a) => a.x === 3 && a.y === 3) && !thingsIn(r).some((it) => it.x === 3 && it.y === 3), 'the landing clear');
});

test('level 10 [2,2] the hole over the crossing: the pause, its hole alone; a look down shows whether the Guide is home', () => {
  const g = game();
  const r = roomOf(g, D, 'se');
  assert.deepEqual([r.hole.x, r.hole.y], [3, 3]);
  assert.equal(thingsIn(r).length, 0);
  assert.equal(animalsIn(r).length, 0);
  assert.equal(r.stocks.length, 0);
  // at home on the first turn (it sets out on its round when you are on a level of its round)
  assert.ok(lookDown(game(8), 'se').includes(`${TEXT.lords.seen.impersonalGuide}, ${TEXT.lords.doing.waiting}, bare rock`));
  // away on its round, resting at the root's foot: nothing below to see, and no look down offered
  const away = game(8);
  Object.assign(lordOf(away, 'impersonalGuide'), { depth: D, room: place('w'), x: 4, y: 3 });
  assert.equal(lookDown(away, 'se'), null);
});

test('level 10\'s economy (opus-levels 4.1, 4.2): nothing ready-made, no battery, rope, ladder, hook, bed, machine or key; one stick of dynamite; one book; two plain crystals (6 love); the large backpack the Guide\'s', () => {
  const e = economy(game().levels[D]);
  assert.equal(e.meals, 0);
  assert.equal(e.batteries, 0);
  assert.deepEqual([e.rope, e.ropesHanging, e.ladders, e.hooks], [0, 0, 0, 0]);
  assert.equal(e.dynamite, 1);
  assert.deepEqual(e.crystals, { small: 0, plain: 2, great: 0 });
  assert.equal(e.love, 6);
  assert.deepEqual([e.refrigerators, e.squeezers, e.healingMachines, e.computers, e.beds], [0, 0, 0, 0, 0]);
  assert.deepEqual([e.keys, e.locks], [0, 0]);
  assert.equal(e.books, 1, 'the third book of divination');
  // held back for the Guide: the large backpack is among its goods, not on the level
  assert.ok(CONFIG.lords.guideGoods.some((it) => it.key === 'largeBackpack'));
  // the things of part 07 on the level: sixteen, the book among them (the calibration's count); and
  // the magic weapon, part 04's tear stone and red branch besides
  const keys = game().levels[D].rooms.flatMap((r) => thingsIn(r)).map((it) => it.key);
  assert.ok(!keys.includes('largeBackpack'));
  assert.equal(keys.filter((k) => !['lightGreenSickle', 'tearStone', 'redBranch'].includes(k)).length, 16);
  assert.deepEqual(['tearStone', 'redBranch'].map((k) => keys.filter((x) => x === k).length), [1, 1]);
});

test('level 10\'s bodies (calibration): 8 of 6 kinds, whole 23; no room over its points; no black birds', () => {
  const level = game().levels[D];
  assert.deepEqual(bodies(level), { bodies: 8, kinds: 6, whole: 23 });
  assert.equal(level.whole, 23);
  for (const room of level.rooms) assert.ok(!animalsIn(room).some((a) => a.kind === 'blackBird'));
});

test('level 10: no lantern and no glowing plant; the sense page of each empty room in its kind\'s colour', () => {
  const g = game();
  for (const room of g.levels[D].rooms) {
    assert.equal(room.lanterns.length, 0);
    assert.ok(!room.t.includes('grass'));
  }
  for (const name of ['w', 'sw', 'se']) {
    const r = roomOf(g, D, name);
    assert.equal(senseColor(r), KINDS.rooms[r.kind].color, name);
  }
});

test('level 10\'s ways: in by level 9\'s root, hole and hatch where the design lands them; down its stairs to the echo, and its two holes onto the Lantern\'s room and the crossing', () => {
  const levels = buildDungeon();
  // the ways in from level 9: the root to the hanged tree, the hole into the foul pool, the hatch
  // onto the throat's island
  for (const [name, t] of [['w', 'rope'], ['e', 'foulWater'], ['s', 'floor']]) {
    const above = levels[9].places[place(name)];
    assert.deepEqual(above.hole.below, { depth: D, room: place(name), x: 3, y: 3 }, `level 9 ${name}: over (3, 3)`);
    assert.equal(at(levels[D].places[place(name)], 3, 3), t, `level 10 ${name}: lands on ${t}`);
  }
  // the stairs down, walked into from the square inside them, to just inside the echo's stairs up
  const g = game(3);
  goToLevel(g, D, place('n'), 3, 1);
  act(g, { type: 'move', dir: 'n' });
  assert.deepEqual([g.depth, g.room, g.x, g.y], [11, place('n'), 3, 1]);
  act(g, { type: 'move', dir: 'n' });
  assert.deepEqual([g.depth, g.room, g.x, g.y], [D, place('n'), 3, 1], 'and back up them');
  // the two holes
  for (const name of ['sw', 'se']) {
    const h = game(4);
    h.hp = 99;
    jumpDown(h, D, name);
    assert.deepEqual([h.depth, h.room, h.x, h.y], [11, place(name), 3, 3], `the hole in ${name}`);
  }
});

test('level 10: every room joined within itself, from each way in to every passage, way and fixture', () => {
  const level = game().levels[D];
  roomsJoined(level, { w: [[3, 3]], e: [[3, 3]], s: [[3, 3]] });
});

test('level 10: 3000 turns of play on it, every room in turn, a blade, a lit torch and empty hands, break nothing', () => {
  const seen = longRun(D, 3000);
  assert.ok(seen.rooms.size >= 6, `rooms played: ${seen.rooms.size}`);
  assert.ok(seen.kinds.size >= 5, `kinds seen: ${[...seen.kinds]}`);
});
