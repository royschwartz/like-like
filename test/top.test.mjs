// The top of the dungeon (November 28): you wake in bed in a tiled room, with a chest, and
// stairs down; you sleep only when tired; when you die you wake beside the last bed you
// slept in.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, act, view, currentRoom, playerDamage } from '../src/game.js';
import { TOP_FLOOR } from '../src/gen.js';
import { paintEsoteric } from '../esoteric/edition.js';
import { CONFIG } from '../src/config.js';
import { TEXT } from '../src/text.js';
import { putToad } from './helpers.mjs';

// A game in bed at the top, risen.
function risen(seed = 7) {
  const g = newGame({ seed, edition: 'esoteric', opening: true });
  act(g, { type: 'choose', index: 0 });
  assert.equal(view(g).event, null);
  return g;
}
const texts = (g) => g.log.map((l) => l.text);
const labels = (g) => view(g).event.options.map((o) => o.label);

test('the top room: tiled, the bed in its square, the chest, the stairs down in the wall, nothing random', () => {
  const rooms = [7, 19, 39].map((seed) => risen(seed).level.rooms[0].t.join());
  assert.equal(new Set(rooms).size, 1, 'the same room on every seed');
  const g = risen();
  const room = currentRoom(g);
  const at = (x, y) => room.t[y * 7 + x];
  assert.equal(at(TOP_FLOOR.bed.x, TOP_FLOOR.bed.y), 'bed');
  assert.equal(at(TOP_FLOOR.chest.x, TOP_FLOOR.chest.y), 'chest');
  assert.deepEqual(room.t.filter((c) => c === 'stairs').length, 1);
  assert.deepEqual(room.nb, { n: null, e: null, s: null, w: null });
  assert.deepEqual([g.x, g.y], [TOP_FLOOR.bed.wake.x, TOP_FLOOR.bed.wake.y]);
  // the view says how the room is drawn, and its tiles and walls are not the caves'
  const v = view(g);
  assert.equal(v.room.style, 'tiled');
  const env = { size: 7, key: v.room.key, style: v.room.style, cells: v.cells };
  const cave = { ...env, style: null };
  const floor = 4 * 7 + 3;
  const wall = 6 * 7 + 1;
  assert.notEqual(paintEsoteric(v.cells[floor], 3, 4, env).mask, paintEsoteric(v.cells[floor], 3, 4, cave).mask);
  assert.notEqual(paintEsoteric(v.cells[wall], 1, 6, env).mask, paintEsoteric(v.cells[wall], 1, 6, cave).mask);
  // the bed and the chest each have their own sign, one bit
  const bed = paintEsoteric(v.cells[TOP_FLOOR.bed.y * 7 + TOP_FLOOR.bed.x], TOP_FLOOR.bed.x, TOP_FLOOR.bed.y, env);
  const chest = paintEsoteric(v.cells[TOP_FLOOR.chest.y * 7 + TOP_FLOOR.chest.x], TOP_FLOOR.chest.x, TOP_FLOOR.chest.y, env);
  assert.ok(bed.mask.startsWith('url(') && chest.mask.startsWith('url('));
  assert.notEqual(bed.mask, chest.mask);
  assert.match(decodeURIComponent(bed.mask), /crispEdges/);
  // holding on them: their names; on the floor, its tiles
  act(g, { type: 'observe', x: TOP_FLOOR.bed.x, y: TOP_FLOOR.bed.y });
  assert.equal(g.log.at(-1).text, TEXT.readout.who.bed);
  act(g, { type: 'observe', x: TOP_FLOOR.chest.x, y: TOP_FLOOR.chest.y });
  assert.equal(g.log.at(-1).text, TEXT.readout.who.chest);
  act(g, { type: 'observe', x: 3, y: 4 });
  assert.equal(g.log.at(-1).text, TEXT.readout.ground.tiles);
});

test('the chest holds a worn dagger, a wooden spear and a torch, to take one at a time', () => {
  const g = risen();
  const turn = g.turn;
  act(g, { type: 'travel', x: TOP_FLOOR.chest.x, y: TOP_FLOOR.chest.y });
  for (let i = 0; i < 8 && g.going; i++) act(g, { type: 'continue' });
  const v = view(g);
  assert.equal(v.event.id, 'chest');
  assert.deepEqual(v.event.lines.map((l) => l.text), [TEXT.readout.who.chest]);
  assert.deepEqual(v.event.options.map((o) => [o.label, o.kind]), [
    [TEXT.thing.dagger, 'item'], [TEXT.thing.spear, 'item'], [TEXT.thing.torch, 'item'], [TEXT.menu.back, 'back'],
  ]);
  const walked = g.turn - turn;
  for (const key of ['dagger', 'spear', 'torch']) {
    act(g, { type: 'choose', index: 0 });
    assert.equal(g.items.at(-1).key, key);
    assert.equal(g.log.at(-1).text, TEXT.log.take(TEXT.thing[key]));
    assert.equal(view(g).log.at(-1).link.key, key, 'its name underlined');
  }
  assert.deepEqual(labels(g), [TEXT.menu.back]);
  assert.ok(view(g).event.lines.some((l) => l.text === TEXT.menu.nothing));
  act(g, { type: 'choose', index: 0 });
  assert.equal(view(g).event, null);
  assert.equal(g.turn - turn, walked, 'opening it and taking from it take no turn');
  // walking into it again: empty
  act(g, { type: 'move', dir: 'e' });
  assert.deepEqual(labels(g), [TEXT.menu.back]);
});

test('one thing in hand at a time; each does its own damage, bare hands the least', () => {
  const g = risen();
  const fists = playerDamage(g);
  g.items.push({ key: 'dagger', inHand: false }, { key: 'spear', inHand: false }, { key: 'torch', inHand: false });
  act(g, { type: 'menu', id: 'inv' });
  const hold = (i) => {
    act(g, { type: 'choose', index: i });
    act(g, { type: 'choose', index: labels(g).indexOf(TEXT.item.equip) });
    act(g, { type: 'back' });
  };
  const damage = {};
  for (const [i, key] of ['dagger', 'spear', 'torch'].entries()) {
    hold(i);
    assert.deepEqual(g.items.filter((it) => it.inHand).map((it) => it.key), [key]);
    damage[key] = playerDamage(g);
  }
  assert.ok(damage.spear >= damage.dagger && damage.dagger >= damage.torch && damage.torch >= fists);
  assert.ok(damage.spear > fists);
});

test('you cannot sleep in a bed until you are tired; then it makes you whole and it is your bed', () => {
  const g = risen();
  const bed = TOP_FLOOR.bed;
  const into = () => act(g, { type: 'move', dir: bed.x < g.x ? 'w' : 'e' });
  const turn = g.turn;
  into();
  assert.equal(g.log.at(-1).text, TEXT.log.notTired);
  assert.equal(g.turn, turn, 'no turn');
  // awake long enough: told once
  while (g.turn - g.wokeAt < CONFIG.sleep.tiredAfter) act(g, { type: 'wait' });
  assert.equal(texts(g).filter((t) => t === TEXT.log.tired).length, 1);
  for (let k = 0; k < 20; k++) act(g, { type: 'wait' });
  assert.equal(texts(g).filter((t) => t === TEXT.log.tired).length, 1);
  g.hp = 1;
  const before = g.turn;
  const events = into();
  assert.ok(events.some((e) => e.type === 'sleep'));
  assert.ok(texts(g).includes(TEXT.log.sleep));
  assert.equal(g.hp, g.maxHp);
  assert.ok(g.turn >= before + CONFIG.sleep.turns);
  assert.deepEqual(g.bed, { depth: 0, room: 0 });
  // rested: not tired again until a while has passed
  into();
  assert.equal(g.log.at(-1).text, TEXT.log.notTired);
});

test('down the stairs to the first room, in by its stairs up, and back up to the bed', () => {
  const g = risen();
  const { stairs } = g.level;
  act(g, { type: 'travel', x: stairs.x, y: stairs.y });
  for (let i = 0; i < 10 && g.going; i++) act(g, { type: 'continue' });
  assert.equal(g.depth, 1);
  assert.equal(g.room, 0);
  assert.deepEqual([g.x, g.y], [g.level.entrance.x, g.level.entrance.y]);
  assert.equal(currentRoom(g).t[(g.y - 1) * 7 + g.x], 'upstairs', 'the stairs up just behind you');
  assert.equal(g.log.at(-1).text, TEXT.log.descend.dirt);
  act(g, { type: 'move', dir: 'n' });
  assert.equal(g.depth, 0);
  assert.equal(currentRoom(g).style, 'tiled');
  assert.deepEqual([g.x, g.y], [stairs.x, stairs.y - 1]);
});

test('when you die you wake up beside the last bed you slept in, whole, on its floor', () => {
  const g = risen();
  const { stairs } = g.level;
  [g.x, g.y] = [stairs.x, stairs.y - 1];
  act(g, { type: 'move', dir: 's' });
  assert.equal(g.depth, 1);
  // a toad beside you, awake, that cannot miss
  const hits = CONFIG.toad.hits;
  try {
    CONFIG.toad.hits = 1;
    putToad(g, g.x + 1, g.y, false);
    g.hp = 1;
    let events = [];
    for (let k = 0; k < 5 && !events.some((e) => e.type === 'death'); k++) events = act(g, { type: 'wait' });
    assert.ok(events.some((e) => e.type === 'death'));
  } finally {
    CONFIG.toad.hits = hits;
  }
  assert.equal(g.depth, 0);
  assert.equal(currentRoom(g).style, 'tiled');
  assert.deepEqual([g.x, g.y], [TOP_FLOOR.bed.wake.x, TOP_FLOOR.bed.wake.y]);
  assert.equal(g.hp, g.maxHp);
  assert.ok(g.turn - g.wokeAt <= 1, "just woken");
  assert.ok(texts(g).includes(TEXT.log.youDie));
  // the floor below is kept as it was
  assert.ok(g.floors[1]);
});

test('what is said is in quotes and lower case, never in capitals', () => {
  // "this is how we're going to dialogue from now on. change all instances" (November 28)
  const speech = [
    ...TEXT.statueEsoteric.greeting, ...TEXT.statueEsoteric.world, ...TEXT.statueEsoteric.friend,
    ...TEXT.statueEsoteric.farewell.slice(1), TEXT.statueEsoteric.where, TEXT.statueEsoteric.who,
    TEXT.mother.answers.help, TEXT.mother.death.at(-1), TEXT.mother.options.happened, TEXT.mother.options.help,
  ];
  for (const line of speech) {
    assert.match(line, /^".*"$/, line);
    assert.equal(line.replace(/\bI\b|\bDEE\b|I’ve/g, ''), line.replace(/\bI\b|\bDEE\b|I’ve/g, '').toLowerCase(), line);
  }
});
