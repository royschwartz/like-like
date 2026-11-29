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
  const floor = 3 * 7 + 4;
  const wall = 6 * 7 + 1;
  assert.notEqual(paintEsoteric(v.cells[floor], 4, 3, env).mask, paintEsoteric(v.cells[floor], 4, 3, cave).mask);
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
  act(g, { type: 'observe', x: 4, y: 3 });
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

// ---- the hole, its rope, throwing, large things (November 28) ----

const holeAt = () => TOP_FLOOR.hole;
// Into the hole from beside it, on its page.
function atHole(g) {
  const h = holeAt();
  [g.x, g.y] = [h.out.x, h.out.y];
  act(g, { type: 'move', dir: 'e' });
  assert.equal(view(g).event.id, 'hole');
}
const choose = (g, label) => {
  const k = labels(g).indexOf(label);
  assert.notEqual(k, -1, `choice there: ${label}`);
  return act(g, { type: 'choose', index: k });
};

test('the hole: the rope in it, drawn only while the rope is there; take it, or tie it and climb back up', () => {
  const g = risen();
  const h = holeAt();
  const cell = () => view(g).cells[h.y * 7 + h.x];
  const v = view(g);
  const env = { size: 7, key: v.room.key, style: v.room.style, cells: v.cells };
  // the rope through the ring, the first room's old hole
  assert.equal(cell().rope, true);
  assert.ok(paintEsoteric(cell(), h.x, h.y, env).mask);
  act(g, { type: 'observe', x: h.x, y: h.y });
  assert.equal(g.log.at(-1).text, `${TEXT.readout.who.hole}, ${TEXT.readout.who.rope}`);
  atHole(g);
  assert.deepEqual(view(g).event.lines.map((l) => l.text), [TEXT.readout.who.hole]);
  assert.deepEqual(view(g).event.options.map((o) => [o.label, o.kind]), [
    [TEXT.thing.rope, 'item'], [TEXT.hole.tie, 'action'], [TEXT.hole.jump, 'action'], [TEXT.menu.back, 'back'],
  ]);
  // tie it to the bed: down the hole it goes, and the square below has the rope
  choose(g, TEXT.hole.tie);
  assert.equal(view(g).event.id, 'tie');
  assert.deepEqual(labels(g), [TEXT.readout.who.bed, TEXT.readout.who.chest, TEXT.menu.back]);
  choose(g, TEXT.readout.who.bed);
  assert.equal(view(g).event.id, 'hole');
  assert.equal(g.log.at(-1).text, TEXT.log.tied(TEXT.readout.who.bed));
  assert.deepEqual(labels(g), [TEXT.thing.rope, TEXT.hole.jump, TEXT.menu.back]);
  const below = g.floors[1].rooms[0];
  assert.equal(below.t[h.y * 7 + h.x], 'rope');
  // down the hole, onto the rope's square
  choose(g, TEXT.hole.jump);
  assert.equal(view(g).event, null);
  assert.deepEqual([g.depth, g.room, g.x, g.y], [1, 0, h.x, h.y]);
  assert.ok(view(g).abilities.some((a) => a.id === 'climb'));
  // and back up it, out beside the hole
  act(g, { type: 'ability', id: 'climb' });
  assert.deepEqual([g.depth, g.x, g.y], [0, h.out.x, h.out.y]);
  // take the rope: untied, carried, and the square below is floor again
  atHole(g);
  choose(g, TEXT.thing.rope);
  assert.ok(g.items.some((it) => it.key === 'rope'));
  assert.equal(below.t[h.y * 7 + h.x], 'floor');
  assert.equal(g.floors[1].rooms[0].ropeUp, null);
  // no rope: the hole isn't drawn, and the page offers to tie the one you carry
  assert.deepEqual(labels(g), [TEXT.hole.tie, TEXT.hole.jump, TEXT.menu.back]);
  act(g, { type: 'back' });
  assert.equal(cell().rope, false);
  assert.equal(paintEsoteric(cell(), h.x, h.y, env).mask, undefined);
  // jump without it: no way back up there
  atHole(g);
  choose(g, TEXT.hole.jump);
  assert.equal(g.depth, 1);
  assert.ok(!view(g).abilities.some((a) => a.id === 'climb'));
});

test('throw: from the abilities, choose a thing, then where; down the hole it shows up below', () => {
  const g = risen();
  const h = holeAt();
  g.items.push({ key: 'dagger', inHand: false }, { key: 'torch', inHand: false });
  act(g, { type: 'menu', id: 'act' });
  assert.ok(labels(g).includes(TEXT.item.throw));
  choose(g, TEXT.item.throw);
  assert.equal(view(g).event.id, 'throw');
  assert.deepEqual(view(g).event.options.map((o) => [o.label, o.kind]), [
    [TEXT.thing.dagger, 'item'], [TEXT.thing.torch, 'item'], [TEXT.menu.back, 'back'],
  ]);
  choose(g, TEXT.thing.torch);
  assert.equal(view(g).event, null);
  assert.equal(view(g).aiming, true);
  assert.equal(g.log.at(-1).text, TEXT.log.throwWhere);
  // looking shows its flight; tapping yourself puts it away
  const look = act(g, { type: 'look', x: h.x, y: h.y });
  assert.deepEqual(look[0].path.at(-1), { x: h.x, y: h.y });
  const turn = g.turn;
  act(g, { type: 'travel', x: g.x, y: g.y });
  assert.equal(view(g).aiming, false);
  assert.equal(g.turn, turn);
  // again, at the hole: it falls to the square under it
  act(g, { type: 'menu', id: 'act' });
  choose(g, TEXT.item.throw);
  choose(g, TEXT.thing.torch);
  [g.x, g.y] = [h.out.x - 1, h.out.y];
  act(g, { type: 'travel', x: h.x, y: h.y });
  assert.equal(g.turn, turn + 1);
  assert.ok(!g.items.some((it) => it.key === 'torch'));
  assert.equal(g.log.at(-1).text, TEXT.log.throwsDown(TEXT.thing.torch));
  assert.deepEqual(g.floors[1].rooms[0].loose, [{ key: 'torch', x: h.x, y: h.y }]);
  // thrown past the hole, at the far wall, it flies over and lands short of it
  act(g, { type: 'menu', id: 'act' });
  choose(g, TEXT.item.throw);
  choose(g, TEXT.thing.dagger);
  act(g, { type: 'travel', x: 6, y: h.y });
  assert.deepEqual(currentRoom(g).loose.map((it) => [it.key, it.x, it.y]), [['dagger', 5, h.y]]);
  // and jumping down after it, you land on it and pick it up
  atHole(g);
  choose(g, TEXT.hole.jump);
  assert.ok(g.items.some((it) => it.key === 'torch'));
});

test('one large thing at a time without a pack: the spear and the rope', () => {
  const g = risen();
  const chest = currentRoom(g).chest;
  [g.x, g.y] = [TOP_FLOOR.chest.x - 1, TOP_FLOOR.chest.y];
  act(g, { type: 'move', dir: 'e' });
  choose(g, TEXT.thing.spear);
  assert.ok(g.items.some((it) => it.key === 'spear'));
  choose(g, TEXT.thing.torch);
  choose(g, TEXT.thing.dagger);
  assert.equal(chest.items.length, 0, 'small things go with it');
  act(g, { type: 'back' });
  // the rope is large too
  atHole(g);
  const before = g.items.length;
  choose(g, TEXT.thing.rope);
  assert.equal(g.items.length, before);
  assert.equal(g.log.at(-1).text, TEXT.log.tooLarge);
  assert.equal(currentRoom(g).hole.rope, 'loose');
  // with a pack, both
  g.items.push({ key: 'pack', inHand: false });
  choose(g, TEXT.thing.rope);
  assert.ok(g.items.some((it) => it.key === 'rope'));
  act(g, { type: 'back' });
  // a large thing on the floor stays there while you can't carry it
  g.items = g.items.filter((it) => it.key !== 'pack');
  const room = currentRoom(g);
  room.loose.push({ key: 'sword', x: 4, y: 3 });
  [g.x, g.y] = [3, 3];
  act(g, { type: 'move', dir: 'e' });
  assert.deepEqual(room.loose, [{ key: 'sword', x: 4, y: 3 }]);
  assert.equal(g.log.at(-1).text, TEXT.log.tooLarge);
});
