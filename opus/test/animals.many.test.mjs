// Animals generalised (F2): records of kinds from the creature table, many to a room up to its
// points, walking between the rooms of their level through passages a body can go through, and
// never following you off a level. The golden toad is the first row; a second kind is made here,
// for the test only, to show any row is enough.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, act, view, currentRoom } from '../src/game.js';
import { KINDS, defineKinds } from '../src/core/hooks.js';
import { CONFIG } from '../src/config.js';
import { TEXT } from '../src/text.js';
import { animalsIn, animalsOf, makeAnimal, roomFor, pointsOf, roomPoints, goTo, wayTo, roomsNear } from '../src/sys/animals/api.js';
import { lives } from '../src/sys/life/api.js';
import { TOAD, toadIn, toadOn, inTheLight } from './helpers.mjs';
import { LEVELS } from '../src/levels/index.js';

// A kind of the test's own: small, with the toad's brain and a day of its own on the worm ground.
defineKinds('creatures', [{
  ...structuredClone(KINDS.creatures.goldenToad),
  key: 'testMite',
  size: 'small',
  page: null,
  glyph: { char: 'm', color: 'deep-blue' },
}]);
TEXT.animals.name.testMite = 'mite';

const game = (seed = 7) => newGame({ seed });
const wait = (g, n = 1) => {
  for (let k = 0; k < n; k++) act(g, { type: 'wait' });
};

test('the creature table: the golden toad\'s row has the shape every kind fills', () => {
  const row = TOAD();
  for (const f of ['size', 'color', 'glyph', 'hp', 'blow', 'brain', 'day']) assert.ok(row[f] != null, f);
  assert.equal(row.size, 'medium');
  assert.equal(row.color, 'deep-yellow');
  assert.deepEqual(row.blow, { kind: 'sharp', much: 2, lands: 0.6 });
  assert.equal(row.hp, 8);
  for (const f of ['homeStock', 'foods', 'range', 'fill', 'gorge', 'firstHunger', 'hungryEvery', 'roam', 'stroll', 'away', 'toGrass', 'lost', 'steps', 'hp', 'hits']) {
    assert.ok(row.day[f] != null, `day.${f}`);
  }
  assert.deepEqual(row.day.foods, ['wormsLying', 'worms', 'grass']);
  assert.equal(TEXT.animals.name.goldenToad, 'toad');
  assert.equal(TEXT.animals.title.goldenToad, 'golden toad');
});

test('an animal is a record of its kind in its room\'s list, with an id of its own; the level\'s animals in id order', () => {
  const g = game();
  const all = animalsOf(g.levels[1]);
  // level 1's animals as its file places them (December 7): the golden toad first, in id order
  assert.deepEqual(all.map((a) => a.kind), ['goldenToad', 'blindAnimal', 'hare', 'bird', 'blueAnimal']);
  const [toad] = all;
  assert.match(toad.id, /^a\d+$/);
  assert.deepEqual([toad.kind, toad.depth, toad.room], ['goldenToad', 1, 5]);
  assert.deepEqual(toad.carries, [{ key: 'key' }]);
  assert.equal(pointsOf(toad), CONFIG.animals.points.medium);
  // ids are unique in the game, and the same in every game
  assert.equal(game(99).levels[1].places[5].animals[0].id, toad.id);
  // every level's animals, as their files place them (the level agents, December 7): each a record
  // of its kind where it stands, with an id no other animal in the game has, and no more than its
  // file places
  const ids = new Set();
  for (let d = 1; d <= 12; d++) {
    for (const room of g.levels[d].rooms) {
      for (const a of room.animals) {
        assert.ok(KINDS.creatures[a.kind], `level ${d}: ${a.kind} is a kind`);
        assert.deepEqual([a.depth, a.room], [d, room.id], `level ${d}: ${a.id} where it stands`);
        assert.ok(!ids.has(a.id), `level ${d}: ${a.id} is its own`);
        ids.add(a.id);
      }
    }
  }
  const placed = (file) => Object.values(file.rooms).flatMap((r) => r.put ?? []).filter((p) => p.animal)
    .reduce((n, p) => n + (Array.isArray(p.animal) ? p.animal.length : p.count ?? (Array.isArray(p.at?.[0]) ? p.at.length : 1)), 0);
  for (let d = 2; d <= 12; d++) assert.equal(animalsOf(g.levels[d]).length, placed(LEVELS[d]), `level ${d}: the animals its file places`);
});

test('many animals to a room, up to its points: small 1, medium 2, large 4', () => {
  const g = game();
  const room = g.levels[1].places[4];
  const mite = (x, y, n) => makeAnimal('testMite', room, x, y, { id: `m${n}` });
  room.animals = [];
  for (let n = 0; n < 6; n++) {
    const m = mite(1 + (n % 5), 1 + Math.floor(n / 5), n);
    assert.ok(roomFor(room, m), `room for mite ${n}`);
    room.animals.push(m);
  }
  assert.equal(roomPoints(room), 6);
  assert.ok(!roomFor(room, mite(5, 5, 9)), 'a seventh point stays out');
  assert.ok(!roomFor(room, makeAnimal('goldenToad', room, 5, 5, { id: 't' })));
  room.animals.splice(0, 2);
  assert.ok(roomFor(room, makeAnimal('goldenToad', room, 5, 5, { id: 't' })), 'two points free: a medium animal');
});

test('two animals in a room each act; each draws, says its own line, and is struck as itself', () => inTheLight(() => {
  const g = game();
  const room = currentRoom(g);
  const a = makeAnimal('testMite', room, 1, 1, { id: 'm1', asleep: true });
  const b = makeAnimal('goldenToad', room, 5, 5, { id: 'm2', asleep: true });
  room.animals = [a, b];
  const v = view(g);
  assert.deepEqual(v.cells[1 * 7 + 1].thing, { layer: 'animal', kind: 'animal', key: 'testMite', name: 'mite', asleep: true, glyph: { char: 'm', color: 'deep-blue', size: 'small' } });
  assert.equal(v.cells[5 * 7 + 5].thing.key, 'goldenToad');
  [g.x, g.y] = [2, 1];
  act(g, { type: 'observe', x: 1, y: 1 });
  assert.match(g.log.at(-1).text, /^mite, sleeping, /);
  // walked into asleep, a kind with no page is struck at once
  g.items.unshift({ key: 'dagger', inHand: true });
  act(g, { type: 'move', dir: 'w' });
  assert.ok(g.log.some((l) => /^you strike the mite for \d+ damage$/.test(l.text)));
  assert.equal(a.asleep, false);
}));

test('an animal walks between the rooms of its level only through passages a body can go through: never the locked golden door', () => {
  const g = game();
  const level = g.levels[1];
  // from the worm ground to the tower: only through the golden door, which is locked
  assert.equal(wayTo(level, 5, 2), null);
  assert.ok(!roomsNear(level, 5, 3).has(2));
  assert.equal(wayTo(level, 5, 4), 'w');
  assert.equal(wayTo(level, 5, 8), 's', 'through the thorns (open until thorns are built)');
  // opened, it is a way like any other
  g.room = 5;
  [g.x, g.y] = [3, 1];
  g.items.push({ key: 'key', inHand: false });
  toadIn(currentRoom(g)).asleep = true;
  act(g, { type: 'move', dir: 'n' });
  assert.equal(wayTo(level, 5, 2), 'n');
  // a toad sent to the tower walks there
  const toad = toadIn(currentRoom(g));
  [g.x, g.y] = [1, 5];
  Object.assign(toad, { asleep: false, calm: true, doing: 'roaming', age: 1, hungryAt: Infinity, roamUntil: Infinity });
  let r = null;
  for (let k = 0; k < 40 && toad.room !== 2; k++) r = goTo(g, level.places[toad.room], toad, 2, 3, 3);
  assert.equal(toad.room, 2, `in the tower (${r})`);
  assert.ok(animalsIn(level.places[2]).includes(toad));
  assert.ok(!animalsIn(level.places[5]).includes(toad));
});

test('nothing follows you off a level: an animal after you stays on its level, frozen while you are away', () => {
  const g = game();
  g.hp = g.maxHp = 1000;
  g.room = 5;
  const toad = toadIn(currentRoom(g));
  // woken, beside you
  [g.x, g.y] = [4, 4];
  Object.assign(toad, { asleep: false, calm: false, sawAt: g.turn });
  wait(g, 3);
  assert.ok(!toad.asleep && !toad.calm);
  // down the stairs (opened for the test): it stays on level 1, as it was
  const s = g.level.stairs.find((st) => st.way === 'down');
  [g.room, g.x, g.y] = [s.place, s.x - 1, s.y];
  act(g, { type: 'move', dir: 'e' });
  assert.equal(g.depth, 2);
  const was = JSON.stringify(toad);
  wait(g, 50);
  assert.equal(JSON.stringify(toad), was, 'a level you are not on is frozen');
  assert.equal(toad.depth, 1);
  assert.ok(animalsOf(g.levels[1]).includes(toad));
  assert.ok(!animalsOf(g.level).includes(toad));
  assert.equal(lives(g, toad), false, 'its day runs only on the level you are on');
});

test('an animal of another kind with the toad\'s day lives it: hungry, it eats at its home and goes back to sleep', () => {
  const g = game(4);
  const home = g.levels[1].places[5];
  const mite = makeAnimal('testMite', home, 1, 1, { id: 'm1', asleep: true });
  home.animals.push(mite);
  assert.ok(lives(g, mite));
  g.room = 4;
  [g.x, g.y] = [1, 1];
  mite.age = 0;
  mite.hungryAt = 1;
  let ate = 0;
  for (let k = 0; k < 400 && !(ate && mite.asleep); k++) {
    wait(g);
    if (mite.eating) ate++;
  }
  assert.ok(ate >= 1, 'it ate');
  assert.ok(mite.asleep, 'asleep again');
  assert.ok(toadOn(g), 'the toad is still there');
});
