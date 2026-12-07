// The merge of the levels (December 7): what the four level agents could not place, now placed by
// the systems, and the lines and rules their play found wrong.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, act, currentRoom } from '../src/game.js';
import { ask, first, PLACERS } from '../src/core/hooks.js';
import { TEXT } from '../src/text.js';
import { CONFIG } from '../src/config.js';
import { goToLevel } from '../src/core/ways.js';
import { say, descendLine } from '../src/core/log.js';
import { terrainGrid } from '../src/grid.js';
import { animalsIn, animalsOf, placeAt, animalState, NATURES, blockedSquares } from '../src/sys/animals/api.js';
import { barredGround } from '../src/sys/animals/animal.js';
import { stockAt } from '../src/sys/life/api.js';
import { harm } from '../src/sys/body/api.js';
import { looseIn } from '../src/sys/items/api.js';

const PLACES = ['nw', 'n', 'ne', 'w', 'c', 'e', 'sw', 's', 'se'];
const roomOf = (g, depth, place) => g.levels[depth].places[PLACES.indexOf(place)];
const game = (seed = 1) => newGame({ seed });

test('a group with a square each: pairs set apart are one group, each on its own square', () => {
  const g = game();
  const birds = animalsIn(roomOf(g, 12, 'ne')).filter((a) => a.kind === 'blackBird');
  assert.deepEqual(birds.map((a) => [a.x, a.y]), [[4, 5], [5, 5]], 'roosting together on the shore');
  assert.equal(new Set(birds.map((a) => animalState(a).group)).size, 1, 'one pair');
  const serpents = animalsIn(roomOf(g, 8, 'w')).filter((a) => a.kind === 'doubleSerpent');
  assert.deepEqual(serpents.map((a) => [a.x, a.y]), [[1, 3], [5, 3]]);
  assert.equal(new Set(serpents.map((a) => animalState(a).group)).size, 1);
  const seals = animalsIn(roomOf(g, 10, 's')).filter((a) => a.kind === 'seal');
  assert.equal(new Set(seals.map((a) => animalState(a).group)).size, 1, 'a herd');
});

test('every animal a level places stands on ground its kind may stand on; a group\'s others never in water they cannot go in', () => {
  const g = game();
  for (const level of g.levels) {
    for (const room of level.rooms) {
      const { idx } = terrainGrid(room.t);
      for (const a of animalsIn(room)) assert.ok(!barredGround(null, room, idx(a.x, a.y), a), `level ${level.depth} ${PLACES[room.id]}: ${a.kind} at ${a.x}, ${a.y}`);
    }
  }
  // a flock placed by the island of level 3's lake: none in the water
  const flock = placeAt(g, 3, 'sw', { animal: 'sheep', count: 3, at: [4, 4] });
  const room = roomOf(g, 3, 'sw');
  for (const a of flock) assert.ok(!barredGround(null, room, terrainGrid(room.t).idx(a.x, a.y), a), `${a.x}, ${a.y}`);
});

test('a den in another room: the blind animal sleeps there as the game begins; a stray in a pack', () => {
  const g = game();
  const mole = animalsOf(g.levels[1]).find((a) => a.kind === 'blindAnimal');
  assert.deepEqual([PLACES[mole.room], mole.x, mole.y, mole.asleep], ['se', 1, 2, true]);
  assert.deepEqual(animalState(mole).sign, { room: PLACES.indexOf('e'), x: 2, y: 3 }, 'its molehill where it comes up');
  const dogs = animalsIn(roomOf(g, 8, 'nw')).filter((a) => a.kind === 'darkDog');
  assert.deepEqual(dogs.map((a) => !!animalState(a).stray), [false, false, true], 'one a stray');
});

test('a stock on one square; small things with a taint and a ground of their own', () => {
  const g = game();
  const lion = stockAt(roomOf(g, 3, 'ne'), 'smallLions');
  assert.deepEqual([lion.x, lion.y, lion.reach], [2, 1, 0], 'the small lion in its pit beside the heap');
  const room = roomOf(g, 2, 'c');
  room.stocks = [];
  PLACERS.small(g.levels[2], room, { small: 'fish', n: 2, taint: { color: 'violet', weight: 'slight' } });
  PLACERS.small(g.levels[2], room, { small: 'flies', n: 3, on: ['bones'] });
  assert.deepEqual(stockAt(room, 'fish').taint, { color: 'violet', weight: 'slight' });
  assert.deepEqual(stockAt(room, 'flies').on, ['bones'], 'not a carcass\'s: it stays where nothing lies dead');
});

test('a pile picked up is one line; the low room\'s small dead things lie hidden and stay', () => {
  const g = game();
  goToLevel(g, 1, PLACES.indexOf('ne'), 4, 4);
  const from = g.nextLogId;
  act(g, { type: 'move', dir: 's' });
  const said = g.log.filter((l) => l.id >= from).map((l) => l.text);
  assert.equal(said.length, 1, said.join(' | '));
  assert.ok(said[0].startsWith('you pick up the '), said[0]);
  assert.ok(['belt', 'shirt', 'boots'].every((k) => g.items.some((it) => it.key === k)), 'all three');
  const low = roomOf(g, 7, 'n');
  const dead = looseIn(low).filter((it) => it.dead);
  assert.deepEqual(dead.map((it) => [it.key, it.hidden]), [['beetles', true], ['poorMoths', true]]);
  goToLevel(g, 7, PLACES.indexOf('n'), 3, 5);
  for (let k = 0; k < 400; k++) {
    g.hp = g.maxHp;
    act(g, { type: 'wait' });
    if (g.depth !== 7) break;
  }
  assert.equal(looseIn(low).filter((it) => it.dead).length, 2, 'dead, they lie where they are');
});

test('the log keeps an action to two lines, whatever says them; a death comes over a knock-out', () => {
  const g = game();
  g.acting = true;
  g.said = 0;
  const n = g.log.length;
  say(g, 'one', 'plain');
  say(g, 'two', 'plain');
  const third = say(g, 'three', 'plain');
  assert.equal(g.log.length - n, 2);
  assert.ok(third.unsaid);
  delete g.acting;
});

test('you come into a room onto an animal\'s square: it makes way', () => {
  const g = game();
  // level 6: the beast of the tower asleep just inside the pool's south passage; you come in there
  const pool = roomOf(g, 6, 'c');
  const beast = animalsIn(pool).find((a) => a.kind === 'beastOfTower' && a.y === 5);
  assert.deepEqual([beast.x, beast.y], [3, 5], 'across the way');
  goToLevel(g, 6, PLACES.indexOf('s'), 3, 1);
  act(g, { type: 'move', dir: 'n' });
  assert.deepEqual([PLACES[g.room], g.x, g.y], ['c', 3, 5]);
  assert.ok(!(beast.x === 3 && beast.y === 5), 'it was moved aside');
});

test('a fall into deep water hurts nothing; the descend line names the ground; a sharp harm by you kills', () => {
  const g = game();
  // level 12's dead water, under level 11's hole
  goToLevel(g, 12, PLACES.indexOf('ne'), 3, 3);
  assert.equal(first('landing', g), 0);
  for (let k = 0; k < 40; k++) assert.deepEqual(ask('fell', g, []).filter(Boolean), []);
  assert.notEqual(descendLine(g), TEXT.log.descend.dirt);
  assert.match(descendLine(g), /^you descend, /);
  // bare hands, a sharp blow at its last hp: dead, not knocked out
  const [hare] = placeAt(g, 1, 'n', { animal: 'hare', at: [2, 2] });
  goToLevel(g, 1, PLACES.indexOf('n'), 3, 3);
  hare.hp = 1;
  harm(g, hare, { kind: 'sharp', much: 2 }, []);
  assert.ok(!animalsIn(roomOf(g, 1, 'n')).includes(hare), 'killed');
});

test('goats go in their thicket; the crayfish fed drops what it holds', () => {
  const g = game();
  const thicket = roomOf(g, 9, 'c');
  const goat = animalsIn(thicket).find((a) => a.kind === 'goat');
  const brambles = thicket.t.map((t, i) => i).filter((i) => thicket.t[i] === 'brambles');
  assert.ok(brambles.length > 0);
  const blocked = blockedSquares(thicket, goat, g);
  assert.ok(brambles.some((i) => !blocked[i]), 'brambles are open to it');
  const pool = roomOf(g, 8, 'n');
  const cray = animalsIn(pool).find((a) => a.kind === 'crayfish');
  assert.deepEqual(cray.carries, [{ key: 'vial' }]);
  NATURES.crayfish.fed(g, pool, cray, []);
  assert.deepEqual(cray.carries, []);
  assert.ok(looseIn(pool).some((it) => it.key === 'vial' && it.x === cray.x && it.y === cray.y));
});
