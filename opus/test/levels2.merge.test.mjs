// The merge of the second level pass (NOTES.md, "The second level pass merged"): what the four level
// agents left for the systems, done there.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, act } from '../src/game.js';
import { CONFIG } from '../src/config.js';
import { KINDS, emit } from '../src/core/hooks.js';
import { goToLevel } from '../src/core/ways.js';
import { currentRoom } from '../src/core/world.js';
import { terrainGrid } from '../src/grid.js';
import { hasCondition, apply } from '../src/sys/body/api.js';
import { animalState, alarm } from '../src/sys/animals/api.js';
import { woundAnimal } from '../src/sys/animals/animal.js';
import { goodsOf, helplessWhy } from '../src/sys/lords/api.js';
import { fills } from '../src/sys/lords/state.js';
import { page, choose } from './matter.helpers.mjs';
import { TEXT } from '../src/text.js';
import { plantsIn, plantEssence } from '../src/sys/matter/plants.js';

const wait = (g, n = 1) => {
  for (let k = 0; k < n; k++) act(g, { type: 'wait' });
};
const animalOn = (g, depth, kind) => {
  for (const room of g.levels[depth].rooms) for (const a of room.animals ?? []) if (a.kind === kind) return { room, a };
  return null;
};

test('the Guide sells the second book of divination, at a book\'s price', () => {
  const g = newGame({ seed: 4 });
  const L = g.lords.find((l) => l.kind === 'impersonalGuide');
  assert.ok(L.goods.some((it) => it.key === 'secondDivinationBook'));
  assert.ok(!L.goods.some((it) => it.key === 'book'), 'no empty book');
  const good = goodsOf(g, L).find((x) => x.thing?.key === 'secondDivinationBook');
  assert.equal(good.price, 8);
  assert.equal(KINDS.items.secondDivinationBook.book.school, 'divination');
});

test('the golden toad\'s carcass: its hot and cold bones; grown, its toad stone, cut out in time', () => {
  for (const grown of [false, true]) {
    const g = newGame({ seed: 5 });
    const { room, a } = animalOn(g, 1, 'goldenToad');
    if (grown) a.vigour = 1;
    goToLevel(g, 1, room.id, a.x - 1, a.y);
    woundAnimal(g, room, a, 99, [], g, 'sharp');
    const c = room.corpses.at(-1);
    assert.deepEqual(c.items, [{ key: 'key' }], 'the golden key in it, as before');
    assert.ok(c.yields.parts.includes('coldBone') && c.yields.parts.includes('hotBone'));
    assert.equal(c.yields.parts.includes('toadStone'), grown);
    if (!grown) continue;
    // past its time, the stone is gone; the bones are still there to cut
    g.turn = c.yields.stoneUntil + 1;
    [g.x, g.y] = [c.x, c.y];
    g.items = [{ key: 'dagger', at: 'hand', inHand: true }];
    g.event = null;
    for (let k = 0; k < 6; k++) act(g, { type: 'ability', id: 'animals.butcher' });
    assert.ok(!g.items.some((it) => it.key === 'toadStone'));
  }
});

test('the jealous cat is wronged when it sees you dig up a stone', () => {
  const g = newGame({ seed: 6 });
  const found = animalOn(g, 4, 'jealousCat');
  assert.ok(found, 'a jealous cat on level 4');
  const { room, a } = found;
  const stone = room.loose.find((it) => it.hidden && KINDS.items[it.key]?.stone)
    ?? g.levels[4].rooms.flatMap((r) => r.loose.filter((it) => it.hidden && KINDS.items[it.key]?.stone).map((it) => ({ it, r }))).find(Boolean)?.it;
  assert.ok(stone, 'a stone buried');
  const where = g.levels[4].rooms.find((r) => r.loose.includes(stone));
  // the cat, awake, in the room of the stone
  if (where !== room) {
    room.animals.splice(room.animals.indexOf(a), 1);
    (where.animals ??= []).push(a);
    a.room = where.id;
  }
  const { size } = terrainGrid(where.t);
  const open = [];
  for (let y = 1; y < size - 1; y++) for (let x = 1; x < size - 1; x++) if (!(x === stone.x && y === stone.y)) open.push([x, y]);
  [a.x, a.y] = open.find(([x, y]) => where.t[y * size + x] !== '#' && Math.max(Math.abs(x - stone.x), Math.abs(y - stone.y)) > 1);
  a.asleep = false;
  goToLevel(g, 4, where.id, stone.x, stone.y);
  g.event = null;
  g.hp = 99;
  for (let k = 0; k < 4 && where.loose.includes(stone) && stone.hidden; k++) wait(g);
  assert.ok(!stone.hidden, 'dug up');
  assert.ok(animalState(a).wronged != null, 'wronged');
});

test('a lord coming home onto you sets you on the nearest square free of it (the Shell before the great door)', () => {
  const g = newGame({ seed: 7 });
  const L = g.lords.find((l) => l.kind === 'namelessShell');
  const home = { ...L.home };
  // it is away, in another room of its level; you stand on its home square
  const other = g.levels[home.depth].rooms.find((r) => r.id !== home.room && r.kind !== 'throneRoom');
  Object.assign(L, { room: other.id, x: 3, y: 3, asleep: false });
  goToLevel(g, home.depth, home.room, home.x, home.y);
  g.event = null;
  emit('lords.goHome', g, L, []);
  assert.deepEqual([L.room, L.x, L.y], [home.room, home.x, home.y], 'it is home');
  assert.ok(!fills(L, g.x, g.y), 'you are not under it');
  assert.equal(g.room, home.room);
});

test('a jar of water thrown down level 10\'s hole lands on the Lantern below: doused and roused', () => {
  const g = newGame({ seed: 8 });
  const L = g.lords.find((l) => l.kind === 'awareLantern');
  assert.deepEqual([L.depth, L.room], [11, 6]);
  goToLevel(g, 10, 6, 3, 2);
  g.event = null;
  g.items = [{ key: 'jar', at: 'hand', inHand: true, liquid: { what: 'water', color: null, doses: 2 } }];
  g.aiming = { by: 'throw', item: 0 };
  act(g, { type: 'travel', x: 3, y: 3 });
  assert.equal(g.items.length, 0, 'thrown');
  assert.equal(helplessWhy(g, L), 'doused');
  assert.ok(L.roused);
  assert.ok(g.levels[11].places[6].loose.some((it) => it.key === 'jar'), 'the jar lies by it below');
  // a thing thrown down the other hole, with the Guide away, lands on the floor below as before
  const g2 = newGame({ seed: 8 });
  goToLevel(g2, 10, 8, 3, 2);
  g2.event = null;
  const G = g2.lords.find((l) => l.kind === 'impersonalGuide');
  Object.assign(G, { depth: 4, room: 0 });
  g2.items = [{ key: 'dagger', at: 'hand', inHand: true }];
  g2.aiming = { by: 'throw', item: 0 };
  act(g2, { type: 'travel', x: 3, y: 3 });
  assert.ok(g2.levels[11].places[8].loose.some((it) => it.key === 'dagger' && it.x === 3 && it.y === 3));
});

test('a deep sleeper sleeps through a lord\'s dim sign (the great beast beside the Guide\'s crossing)', () => {
  const g = newGame({ seed: 9 });
  const { room, a } = animalOn(g, 5, 'greatBeast');
  assert.ok(a.asleep);
  goToLevel(g, 5, room.id === 0 ? 1 : 0, 3, 3);
  alarm(g, room, a.x, a.y, []);
  assert.ok(a.asleep, 'still asleep');
});

test('salt by the handful from salt ground: a bag of one, then into the bag', () => {
  const g = newGame({ seed: 3 });
  let at = null;
  for (const depth of [4, 7]) for (const room of g.levels[depth].rooms) {
    const i = room.t.indexOf('saltCrust');
    if (i >= 0 && !at) at = { depth, room, i };
  }
  assert.ok(at, 'salt ground on level 4 or 7');
  const size = terrainGrid(at.room.t).size;
  goToLevel(g, at.depth, at.room.id, at.i % size, Math.floor(at.i / size));
  g.event = null;
  g.items = [];
  for (const a of at.room.animals ?? []) a.asleep = true;
  act(g, { type: 'ability', id: 'matter.handful' });
  const salt = g.items.find((it) => it.key === 'salt');
  assert.ok(salt, 'a handful of salt');
  assert.equal(salt.count, 1);
  // another square of it: into the same bag
  const j = at.room.t.findIndex((t, k) => t === 'saltCrust' && k !== at.i);
  [g.x, g.y] = [j % size, Math.floor(j / size)];
  act(g, { type: 'ability', id: 'matter.handful' });
  assert.equal(g.items.filter((it) => it.key === 'salt').length, 1);
  assert.equal(salt.count, 2);
});

test('level 9\'s tree garden: all that grows there is heavy', () => {
  const g = newGame({ seed: 2 });
  const garden = g.levels[9].rooms.filter((r) => plantsIn(r).length);
  const plants = garden.flatMap((r) => plantsIn(r).map((p) => ({ r, p })));
  assert.ok(plants.length >= 3);
  for (const { r, p } of plants) assert.equal(plantEssence(g, r, p).strength, 'heavy', p.key);
});

test('the great fish: its gall laid on the eyes lifts blindness; its heart burnt sends an awake lord home', () => {
  const g = newGame({ seed: 10 });
  goToLevel(g, 10, 4, 3, 3);
  g.event = null;
  apply(g, g, { line: 'blind', does: 'sets', much: 'plain', long: 'good', source: 'test' });
  assert.ok(hasCondition(g, g, 'blind'));
  g.items = [{ key: 'gall', of: 'greatFish' }];
  assert.ok(page(g, g.items[0]).includes(TEXT.matter.choice.eyes));
  choose(g, TEXT.matter.choice.eyes);
  assert.ok(!hasCondition(g, g, 'blind'), 'its sight back');
  assert.equal(g.items.length, 0, 'the gall used');
  // the heart thrown on a fire with the Guide awake in the room: it goes home
  const g2 = newGame({ seed: 10 });
  goToLevel(g2, 7, 0, 3, 3);
  g2.event = null;
  const room = currentRoom(g2);
  const G = g2.lords.find((l) => l.kind === 'impersonalGuide');
  Object.assign(G, { depth: 7, room: room.id, x: 1, y: 1, asleep: false, roused: false });
  room.fire = { [3 * 7 + 5]: 10 };
  room.loose.push({ key: 'heart', of: 'greatFish', x: 5, y: 3 });
  wait(g2);
  assert.ok(!room.loose.some((it) => it.key === 'heart'), 'burnt away');
  assert.ok(G.fading || (G.depth === G.home.depth && G.room === G.home.room), 'it goes home');
  assert.ok(G.staysUntil > g2.turn, 'and stays the day');
});
