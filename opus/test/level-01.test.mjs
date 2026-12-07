// Level 1, the soft grass, as spec/opus-levels.md section 3 draws it and spec/opus-fill/level-01.md
// calibrates it (the level agents, December 7): every room, its economy, its connections, its ways,
// and a long run of play on it.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, act, view } from '../src/game.js';
import { TEXT } from '../src/text.js';
import { KINDS } from '../src/core/hooks.js';
import { goToLevel } from '../src/core/ways.js';
import { senseColor } from '../src/sys/environment/sense.js';
import { draughtOf, waterAt } from '../src/sys/environment/api.js';
import { readyMealsOn } from '../src/sys/life/api.js';
import { stockAt } from '../src/sys/life/api.js';
import { animalsIn, animalsOf, signsIn } from '../src/sys/animals/api.js';
import { idx, S } from './helpers.mjs';
import { roomAt, at, thingsOn, countOf, fixturesOf, assertConnected, downHole, longRun, place, booksOn, matterOn, partSevenOn, plantsOn, assertNoLords } from './level-01.helpers.mjs';

const game = (seed = 1) => newGame({ seed });
const level1 = (g) => g.levels[1];
const keysOf = (list) => (list ?? []).map((it) => it.key);
const looseAt = (room, x, y) => room.loose.filter((it) => it.x === x && it.y === y);

test('level 1: nine rooms of the soft grass, each its kind and colour, a lantern in each, water in two, the draught through four', () => {
  const g = game();
  const L = level1(g);
  assert.deepEqual(L.places.map((r) => r.kind), ['lanternRoom', 'hole', 'tower', 'youngRiver', 'softGrass', 'wormGround', 'darkMirror', 'kitchen', 'hole']);
  // the sense page's colour: each kind's own (its four lines are his, slots)
  assert.deepEqual(L.places.map((r) => KINDS.rooms[r.kind].color), ['light-yellow', 'deep-blue', 'deep-blue', 'light-blue', 'light-green', 'deep-green', 'light-blue', 'flesh', 'deep-blue']);
  for (const r of L.rooms) if (!animalsIn(r).length) assert.equal(senseColor(r), KINDS.rooms[r.kind].color, `${r.kind}: its kind's colour`);
  // a lantern in every room; the lantern room's four
  assert.ok(L.rooms.every((r) => r.lanterns.length >= 1));
  assert.deepEqual(roomAt(L, 'nw').lanterns.map((l) => [l.x, l.y]).sort(), [[0, 3], [2, 6], [3, 0], [6, 2]]);
  // glowing grass where you land, and at the young river's (5,2)
  assert.equal(roomAt(L, 'c').grass, 'glowing');
  assert.equal(roomAt(L, 'w').grassAt[idx(5, 2)], 'glowing');
  // water: the stream from the spring in the young river to the dark mirror's shallow pool; nothing deep
  assert.deepEqual(L.rooms.filter((r) => r.water).map((r) => r.kind), ['youngRiver', 'darkMirror']);
  assert.equal(at(roomAt(L, 'w'), 0, 1), 'spring');
  assert.ok(L.rooms.every((r) => r.t.every((t, i) => waterAt(r, i) !== 'deep')), 'no deep water on level 1');
  assert.equal(waterAt(roomAt(L, 'sw'), idx(3, 3)), 'shallow');
  // the draught: in at the second hole's nostril, through the worm ground, the soft grass and the
  // first hole, out at the lantern room's
  assert.equal(at(roomAt(L, 'se'), 6, 4), 'nostril');
  assert.equal(at(roomAt(L, 'nw'), 0, 2), 'nostril');
  act(g, { type: 'wait' });
  assert.deepEqual(draughtOf(g, L).path, [8, 5, 4, 1, 0]);
});

test('level 1, room by room: what lies where, and who lives where', () => {
  const g = game();
  const L = level1(g);
  // [0,0] the lantern room: the table; the satchel with the sneakers and the plastic bag; the ball
  const nw = roomAt(L, 'nw');
  assert.equal(at(nw, 3, 2), 'table');
  assert.deepEqual(looseAt(nw, 1, 1).map((it) => [it.key, keysOf(it.inside)]), [['satchel', ['sneakers', 'plasticBag']]]);
  assert.deepEqual(keysOf(looseAt(nw, 4, 5)), ['ball']);
  // [1,0] the hole: the hare at its form at the thicket's edge, ranging the soft grass; the ladder
  // and a snare lying; thorns
  const n = roomAt(L, 'n');
  assert.equal(at(n, 3, 3), 'hole');
  const [hare] = animalsIn(n);
  assert.deepEqual([hare.kind, hare.x, hare.y, hare.asleep, hare.roam], ['hare', 4, 2, true, [place('c')]]);
  assert.deepEqual(signsIn(n).map((s) => [s.kind, s.x, s.y]), [['form', 4, 2]]);
  assert.deepEqual(keysOf(looseAt(n, 1, 5)), ['woodenLadder']);
  assert.deepEqual(looseAt(n, 2, 1).map((it) => [it.key, !!it.set]), [['snare', false]]);
  assert.deepEqual([[4, 1], [5, 1], [5, 2]].map(([x, y]) => at(n, x, y)), ['thorns', 'thorns', 'thorns']);
  // [2,0] the tower: behind the golden door, its stairs down; what the first who came before
  // carried, by their bones; a hanged spider in the corner
  const ne = roomAt(L, 'ne');
  assert.deepEqual([at(ne, 3, 6), at(ne, 6, 3), at(ne, 2, 5), at(ne, 3, 5)], ['golddoor', 'stairs', 'bones', 'bones']);
  assert.deepEqual(looseAt(ne, 2, 4).map((it) => [it.key, it.ruin]), [['club', 2]]);
  assert.deepEqual(looseAt(ne, 1, 5).map((it) => [it.key, it.burnt]), [['torch', 200]]);
  assert.deepEqual(keysOf(looseAt(ne, 4, 5)), ['belt', 'shirt', 'boots'], 'a pile of clothing');
  assert.deepEqual(keysOf(looseAt(ne, 3, 4)), ['hardHat']);
  assert.deepEqual([stockAt(ne, 'hangedSpiders').x, stockAt(ne, 'hangedSpiders').y], [5, 1]);
  // [0,1] the young river: the bird asleep at its roost in the reeds; the staff on the east bank; the
  // bucket with the bottle in it; naked snails in the reeds
  const w = roomAt(L, 'w');
  const [bird] = animalsIn(w);
  assert.deepEqual([bird.kind, bird.x, bird.y, bird.asleep, at(w, 5, 1)], ['bird', 5, 1, true, 'reeds']);
  assert.deepEqual(looseAt(w, 4, 2).map((it) => [it.key, it.ruin]), [['staff', 1]]);
  assert.deepEqual(looseAt(w, 5, 4).map((it) => [it.key, keysOf(it.inside)]), [['bucket', ['bottle']]]);
  assert.ok(stockAt(w, 'nakedSnails'));
  // [1,1] the soft grass, the pause: a rag alone, and no one
  const c = roomAt(L, 'c');
  assert.deepEqual(c.loose.map((it) => [it.key, it.x, it.y]), [['rag', 5, 5]]);
  assert.equal(animalsIn(c).length, 0);
  assert.equal(at(c, 3, 4), 'floor', 'where the chamber\'s hole lands');
  // [2,1] the worm ground: the golden toad asleep in its corner with the golden key in it; the worms;
  // the blind animal's molehill, the blind animal gone under to its den in the second hole on its
  // first turn
  const e = roomAt(L, 'e');
  const toad = animalsIn(e)[0];
  assert.deepEqual([toad.kind, toad.x, toad.y, toad.asleep, toad.carries], ['goldenToad', 5, 5, true, [{ key: 'key' }]]);
  assert.equal(stockAt(e, 'worms').now, 4);
  assert.deepEqual(signsIn(e).map((s) => [s.kind, s.x, s.y]), [['molehill', 2, 3]]);
  const mole = animalsOf(L).find((a) => a.kind === 'blindAnimal');
  assert.deepEqual(mole.home, { room: place('se'), x: 1, y: 2 });
  assert.deepEqual([mole.room, mole.x, mole.y, mole.asleep], [place('se'), 1, 2, true], 'asleep in its den');
  // [0,2] the dark mirror: the knife at the water's edge; pebbles on the bank (matter's stones),
  // circle worms under the first
  const sw = roomAt(L, 'sw');
  assert.deepEqual(keysOf(looseAt(sw, 5, 1)), ['knife']);
  assert.deepEqual([keysOf(looseAt(sw, 5, 5)), keysOf(looseAt(sw, 4, 5))], [['pebble'], ['pebble']]);
  assert.deepEqual([at(sw, 5, 5), at(sw, 4, 5)], ['grass', 'grass'], 'on the bank');
  const cw = stockAt(sw, 'circleWorms');
  assert.deepEqual([cw.x, cw.y], [5, 5]);
  // [1,2] the kitchen: the refrigerator on a battery of 5, with its four foods; the chest; the table;
  // the blue animal asleep in its den by the refrigerator, a friend from the first
  const s = roomAt(L, 's');
  const fridge = s.fx[idx(1, 2)];
  assert.deepEqual([fridge.kind, fridge.battery], ['refrigerator', { charges: 5 }]);
  assert.deepEqual(keysOf(fridge.items), ['milk', 'sandwich', 'cheese', 'leftovers']);
  assert.deepEqual(keysOf(s.fx[idx(5, 2)].items), ['canOfBeans', 'matches', 'candle', 'jar', 'bandage', 'pouch', 'sewingKit', 'clothMask']);
  assert.equal(s.fx[idx(5, 2)].items.find((it) => it.key === 'jar').holes, true);
  assert.equal(at(s, 3, 3), 'table');
  const [blue] = animalsIn(s);
  assert.deepEqual([blue.kind, blue.x, blue.y, blue.sys.animals.friend], ['blueAnimal', 1, 3, true]);
  // [2,2] the hole: the camp of one who went down it, behind the thorns; a spider in the choked gap
  const se = roomAt(L, 'se');
  assert.equal(at(se, 3, 3), 'hole');
  assert.deepEqual(looseAt(se, 1, 4).map((it) => [it.key, keysOf(it.inside)]), [['sack', ['hatchet', 'pants', 'blanket', 'jacket', 'workGloves']]]);
  assert.deepEqual(keysOf(looseAt(se, 1, 5)), ['shovel']);
  assert.deepEqual(looseAt(se, 2, 5).map((it) => [it.key, it.ruin]), [['lid', 2]]);
  assert.deepEqual([stockAt(se, 'hangedSpiders').x, stockAt(se, 'hangedSpiders').y], [3, 0]);
  assert.equal(se.pass.n.kind, 'thorns');
});

test('level 1\'s economy, as opus-levels 4.1 and 4.2 deal it', () => {
  const L = level1(game());
  // food: 4 ready-made meals, 3 of them spoiling in the refrigerator
  assert.equal(readyMealsOn(L), 4);
  assert.deepEqual(fixturesOf(L, 'refrigerator').map(({ fx }) => fx.items.length), [4]);
  // one battery of 5, in the refrigerator; no other
  assert.deepEqual(L.rooms.flatMap((r) => Object.values(r.fx)).filter((fx) => fx.battery).map((fx) => [fx.kind, fx.battery.charges]), [['refrigerator', 5]]);
  assert.equal(countOf(L, 'battery'), 0);
  // the wooden ladder; no rope, hook or dynamite
  assert.deepEqual(['woodenLadder', 'rope', 'hook', 'dynamite', 'ropeLadder', 'aluminiumLadder'].map((k) => countOf(L, k)), [1, 0, 0, 0, 0, 0]);
  // three small crystals: 3 love (the lantern room's drawn at (3,5), just inside its south passage,
  // stands a square north: the environment's rule for a crystal where you come in)
  assert.deepEqual(fixturesOf(L, 'crystal').map(({ room, fx }) => [room.kind, fx.x, fx.y, fx.size]), [['lanternRoom', 3, 4, 'small'], ['tower', 1, 1, 'small'], ['darkMirror', 1, 5, 'small']]);
  // machines: the refrigerator alone; no bed
  assert.deepEqual(['refrigerator', 'squeezer', 'healingMachine', 'bed', 'computer'].map((k) => fixturesOf(L, k).length), [1, 0, 0, 0, 0]);
  // keys: the golden key, in the golden toad; no other
  assert.deepEqual(thingsOn(L).filter((it) => it.key === 'key' || it.key === 'steelKey').map((it) => [it.key, it.where.animal]), [['key', 'goldenToad']]);
  // part 07's things: 37, none taken off the level by the calibration
  assert.equal(partSevenOn(L).length, 37);
  // matter's: the two pebbles on the dark mirror's bank; nothing growing but the grass
  assert.deepEqual(matterOn(L).map((it) => [it.key, it.where.room, it.x, it.y]), [['pebble', place('sw'), 5, 5], ['pebble', place('sw'), 4, 5]]);
  assert.deepEqual(plantsOn(L), []);
  // magic's: no book on level 1 (the lantern room's table waits for one carried down)
  assert.deepEqual(booksOn(L), []);
  assert.equal(thingsOn(L).length, 37 + 2 + 1, 'part 07\'s, matter\'s and the golden key');
  // animals: 5 of 5 kinds; whole 7
  assert.deepEqual(animalsOf(L).map((a) => a.kind).sort(), ['bird', 'blindAnimal', 'blueAnimal', 'goldenToad', 'hare']);
  assert.equal(L.whole, 7);
});

test('level 1: no lord can reach it: none sleeps, stands or comes here, no crossing, no lord\'s things', () => {
  assertNoLords(game(), 1);
});

test('level 1: the pebbles on the dark mirror\'s bank are picked up as you step on them, the circle worms left under the first, and a stone flies from a sling', () => {
  const g = game(4);
  const sw = roomAt(level1(g), 'sw');
  goToLevel(g, 1, place('sw'), 5, 4);
  g.event = null;
  g.items = [{ key: 'pants', at: 'worn', inHand: false, pockets: 3 }];
  act(g, { type: 'move', dir: 's' });
  assert.deepEqual([g.x, g.y], [5, 5]);
  assert.ok(g.items.some((it) => it.key === 'pebble'), 'the pebble picked up');
  assert.deepEqual(keysOf(looseAt(sw, 5, 5)), []);
  assert.ok(stockAt(sw, 'circleWorms').now > 0, 'the worms still under where it lay');
  g.items.push({ key: 'sling', at: 'hand', inHand: true });
  act(g, { type: 'menu', id: 'act' });
  assert.ok(view(g).event.options.some((o) => o.label === TEXT.items.ability.shoot), 'a pebble to shoot');
  act(g, { type: 'back' });
});

test('level 1: from every passage of every room, every way and every fixture can be reached', () => {
  assertConnected(level1(game()));
});

test('level 1\'s ways: the chamber\'s hole lands where you land; the two holes land on level 2; the stairs behind the golden door', () => {
  const g = game(2);
  g.hp = g.maxHp = 1000;
  // the chamber's hole, over the soft grass (3,4)
  downHole(g, 0, 4, TEXT);
  assert.deepEqual([g.depth, g.room, g.x, g.y], [1, 4, 3, 4]);
  // the first hole, into the falls' deep pool on level 2
  downHole(g, 1, place('n'), TEXT);
  assert.deepEqual([g.depth, g.room, g.x, g.y], [2, place('n'), 3, 3]);
  assert.equal(waterAt(g.level.places[g.room], idx(3, 3)), 'deep');
  // the second, onto level 2's worm ground
  g.hp = 1000;
  downHole(g, 1, place('se'), TEXT);
  assert.deepEqual([g.depth, g.room, g.x, g.y], [2, place('se'), 3, 3]);
  assert.equal(at(g.level.places[g.room], 3, 3), 'grass');
  // the stairs (the golden door open): down to just inside the stairs up, and back
  goToLevel(g, 1, place('ne'), 5, 3);
  act(g, { type: 'move', dir: 'e' });
  assert.deepEqual([g.depth, g.room, g.x, g.y], [2, place('ne'), 5, 3]);
  assert.equal(at(g.level.places[g.room], 6, 3), 'upstairs');
  act(g, { type: 'move', dir: 'e' });
  assert.deepEqual([g.depth, g.room, g.x, g.y], [1, place('ne'), 5, 3]);
  assert.ok(view(g));
});

test('level 1: 3000 turns of play from where you land, nothing breaks', () => {
  const g = game(31);
  const animals = longRun(g, 1, { place: place('c'), x: 3, y: 4 }, 3000);
  assert.ok(animals.length >= 1);
  assert.ok(g.levels[1].clock >= 3000);
  assertNoLords(g, 1);
  void S;
});
