// The top of the dungeon (November 28): you wake in bed in a tiled room, with a chest, and
// a hole, the only way down (November 29: "remove the exit stairs (there is only hole)"); you
// sleep only when tired; when you die you wake beside the last bed you slept in ("you should
// start next to the bed not on it", December 3).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, act, view, currentRoom, playerDamage, nameOf } from '../src/game.js';
import { makeRng } from '../src/rng.js';
import { paintEsoteric } from '../esoteric/edition.js';
import { holeMask, solidHoleMask, ropeHoleMask, chestMask, closetMask, symbolMask, drawn, HOLE, bedGrid } from '../esoteric/symbols.js';
import { coarseDrawing, inkRows } from '../esoteric/coarse.js';
import { CONFIG } from '../src/config.js';
import { KINDS } from '../src/core/hooks.js';
import { TEXT } from '../src/text.js';
import { putToad, TOP_FLOOR, setFurniture, fxOf, TOAD, bareLevelOne } from './helpers.mjs';
import { topEnergy } from '../src/sys/body/api.js';

// A game in bed at the top, risen. The chest and the closet stand by the top wall, where the
// chamber's file puts them (F2: nothing in a level is by chance).
function risen(seed = 7) {
  const g = newGame({ seed, edition: 'esoteric', opening: true });
  for (let k = 0; k < 4; k++) act(g, { type: 'next' }); // to where you open your eyes
  act(g, { type: 'choose', index: 0 }); // rise from your bed
  act(g, { type: 'choose', index: 0 }); // rise!
  assert.equal(view(g).event, null);
  return bareLevelOne(g); // level 1 below as these tests were written on: the toad alone, nothing where you land
}
const texts = (g) => g.log.map((l) => l.text);
const labels = (g) => view(g).event.options.map((o) => o.label);

test('the top room: tiled, the bed in its square, the chest, the hole and no stairs, nothing random', async () => {
  const rooms = [7, 19, 39].map((seed) => risen(seed).level.rooms[0].t.join());
  assert.equal(new Set(rooms).size, 1, 'the same room on every seed');
  const g = risen();
  const room = currentRoom(g);
  const at = (x, y) => room.t[y * 7 + x];
  assert.equal(at(TOP_FLOOR.bed.x, TOP_FLOOR.bed.y), 'bed');
  assert.equal(at(TOP_FLOOR.chest.x, TOP_FLOOR.chest.y), 'chest');
  assert.equal(room.t.filter((c) => c === 'stairs').length, 0, 'no stairs down: there is only hole');
  assert.equal(at(TOP_FLOOR.hole.x, TOP_FLOOR.hole.y), 'hole');
  assert.deepEqual(g.level.stairs, []);
  assert.equal(room.hole.rope, null, 'no rope in the hole yet');
  assert.deepEqual(room.nb, { n: null, e: null, s: null, w: null });
  // beside it ("you should start next to the bed not on it", December 3), below it, not at its
  // head ("when you rise from your bed it should be here (below it)", December 4), and it shows
  assert.deepEqual([g.x, g.y], [TOP_FLOOR.bed.wake.x, TOP_FLOOR.bed.wake.y], 'risen, beside the bed');
  assert.deepEqual([g.x, g.y], [TOP_FLOOR.bed.x, TOP_FLOOR.bed.y + 1]);
  assert.equal(view(g).cells[TOP_FLOOR.bed.y * 7 + TOP_FLOOR.bed.x].thing, null);
  // the view says how the room is drawn, and its tiles and walls are not the caves'
  const v = view(g);
  assert.equal(v.room.style, 'tiled');
  const env = { size: 7, key: v.room.key, style: v.room.style, cells: v.cells };
  const cave = { ...env, style: null };
  const floor = 3 * 7 + 4;
  const wall = 6 * 7 + 1;
  assert.notEqual(paintEsoteric(v.cells[floor], 4, 3, env).mask, paintEsoteric(v.cells[floor], 4, 3, cave).mask);
  const footWall = { ...v.cells[wall], state: 'visible' }; // at the dark foot of the room: as if in sight
  assert.notEqual(paintEsoteric(footWall, 1, 6, env).mask, paintEsoteric(footWall, 1, 6, cave).mask);
  // the bed and the chest each have their own sign, one bit
  const bed = paintEsoteric(v.cells[TOP_FLOOR.bed.y * 7 + TOP_FLOOR.bed.x], TOP_FLOOR.bed.x, TOP_FLOOR.bed.y, env);
  // from below the bed, where you rise since December 4, the chest shows past the closet (from
  // the top row the closet, tall, hid it; light.test.mjs has that rule)
  assert.equal(v.cells[TOP_FLOOR.chest.y * 7 + TOP_FLOOR.chest.x].state, 'visible');
  const chest = paintEsoteric(v.cells[TOP_FLOOR.chest.y * 7 + TOP_FLOOR.chest.x], TOP_FLOOR.chest.x, TOP_FLOOR.chest.y, env);
  // "the head of the bed should be near the wall, so flip the image" (December 4): his bed,
  // every pixel kept, left to right; its head, the fuller end, is by the left wall
  const unflipped = coarseDrawing(inkRows(drawn.bed.trim()), 75 / 32);
  assert.deepEqual(bedGrid, unflipped.map((row) => [...row].reverse()));
  const half = (from, to) => bedGrid.reduce((n, row) => n + row.slice(from, to).filter(Boolean).length, 0);
  assert.ok(half(0, 16) > half(16, 32), 'the head at the left');
  assert.ok(TOP_FLOOR.bed.x === 1, 'beside the left wall');
  assert.ok(bed.mask.startsWith('url(') && chest.mask.startsWith('url('));
  assert.notEqual(bed.mask, chest.mask);
  assert.match(decodeURIComponent(bed.mask), /crispEdges/);
  // "the bed and chest are swapped" (November 29): the bed is his small box with panels, 75 by
  // 37; the chest the box from his first drawing, 59 by 49. Kept as he drew them, and shown
  // three of his pixels to one ("make things more low res in the chamber"): the chest 21 by 16;
  // the bed, since December 3, as wide as its square ("bed shood be bigger. max size of the
  // frame"), 75/32 of his pixels to one: 32 by 16
  const size = (rows) => [Math.max(...rows.trim().split('\n').map((row) => row.length)), rows.trim().split('\n').length];
  assert.deepEqual(size(drawn.bed), [75, 37]);
  assert.deepEqual(size(drawn.chest), [59, 49]);
  assert.deepEqual(inkBox(bed.mask), [32, 16]);
  assert.deepEqual(inkBox(chest.mask), [21, 16]);
  // the hole, Claude's: one bit, drawn 58 by 28 and shown 20 by 10
  const hole = paintEsoteric(v.cells[TOP_FLOOR.hole.y * 7 + TOP_FLOOR.hole.x], TOP_FLOOR.hole.x, TOP_FLOOR.hole.y, env);
  assert.deepEqual(size(HOLE), [58, 28]);
  assert.deepEqual(inkBox(hole.mask), [20, 10]);
  // holding on them: their names; on the floor, its tiles
  act(g, { type: 'observe', x: TOP_FLOOR.bed.x, y: TOP_FLOOR.bed.y });
  assert.equal(g.log.at(-1).text, TEXT.readout.who.bed);
  act(g, { type: 'observe', x: TOP_FLOOR.chest.x, y: TOP_FLOOR.chest.y });
  assert.equal(g.log.at(-1).text, TEXT.readout.who.chest);
  // every tile is a plain tile, one tile ("just plain tile, 1 tile")
  for (const [x, y] of [[4, 3], [1, 3], [4, 2], [5, 4]]) {
    act(g, { type: 'observe', x, y });
    assert.equal(g.log.at(-1).text, 'plain tile');
  }
});

// The width and height of a picture's ink, in its svg's units.
function inkBox(mask) {
  const svg = decodeURIComponent(mask);
  const xs = [];
  const ys = [];
  for (const m of svg.matchAll(/M(-?[\d.]+) (-?[\d.]+)h(-?[\d.]+)v(-?[\d.]+)/g)) {
    const [x, y, w, h] = m.slice(1, 5).map(Number);
    xs.push(x, x + w);
    ys.push(y, y + h);
  }
  return [Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)];
}

// What you wear for these tests: a thing called `key` that gives `gives` (a pack, which none
// of his clothes is yet).
function wearing(g, key, gives) {
  KINDS.items[key] = { key, kind: 'pack', size: 'large', gives, glyph: { char: 'p', ink: 'wood' } };
  TEXT.items.thing[key] = key;
  g.items.push({ key, at: 'worn', inHand: false });
  return () => {
    delete KINDS.items[key];
    delete TEXT.items.thing[key];
  };
}

// No weapon breaks while `fn` runs.
function unbreakable(fn) {
  const was = Object.fromEntries(Object.entries(KINDS.items).map(([k, row]) => [k, row.thrown]));
  for (const row of Object.values(KINDS.items)) row.thrown = 0;
  try {
    return fn();
  } finally {
    for (const [k, p] of Object.entries(was)) if (KINDS.items[k]) KINDS.items[k].thrown = p;
  }
}

// December 3: "closet and chests should start against walls and generally be placed there". Since
// F2 nothing in a level is by chance: they stand where the chamber's file puts them, by the top
// wall, the closet between the bed and the chest.
test('the chest and the closet stand against the top wall, lit, not beside the bed, not at the hole’s sides, the same in every game', () => {
  const h = TOP_FLOOR.hole;
  const bed = TOP_FLOOR.bed;
  const places = new Set();
  for (const seed of [1, 7, 12, 300]) {
    const g = risen(seed);
    const room = currentRoom(g);
    const chest = fxOf(room, 'chest');
    const closet = fxOf(room, 'closet');
    places.add(JSON.stringify([chest.x, chest.y, closet.x, closet.y]));
    assert.deepEqual([chest.x, chest.y], [TOP_FLOOR.chest.x, TOP_FLOOR.chest.y]);
    assert.deepEqual([closet.x, closet.y], [TOP_FLOOR.closet.x, TOP_FLOOR.closet.y]);
    for (const [what, box] of [['chest', chest], ['closet', closet]]) {
      assert.equal(room.t[box.y * 7 + box.x], what);
      assert.ok([[0, -1], [1, 0], [0, 1], [-1, 0]].some(([dx, dy]) => room.t[(box.y + dy) * 7 + box.x + dx] === 'wall'), 'against a wall');
      assert.ok(Math.max(Math.abs(box.x - bed.x), Math.abs(box.y - bed.y)) > 1, 'not beside the bed');
      assert.notEqual(Math.abs(box.x - h.x) + Math.abs(box.y - h.y), 1, 'not at a side of the hole');
      assert.ok(room.lanterns.some((l) => Math.hypot(l.x - box.x, l.y - box.y) <= CONFIG.light.lantern), 'where the lanterns light');
    }
    assert.equal(room.t.filter((c) => c === 'chest').length, 1);
    assert.equal(room.t.filter((c) => c === 'closet').length, 1);
    assert.equal(room.t[bed.y * 7 + bed.x], 'bed');
    assert.equal(room.t[h.y * 7 + h.x], 'hole');
    assert.deepEqual(chest.items.map((it) => it.key), ['dagger', 'spear', 'torch']);
    assert.deepEqual(closet.items.slice(0, 2).map((it) => it.key), ['stainedShirt', 'rope']);
    assert.deepEqual([g.x, g.y], [bed.wake.x, bed.wake.y]);
    // each with its back to the wall it stands against ("closets face opposite of the wall, you
    // can switch chest orientation around too", December 3)
    const BACK = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] };
    for (const box of [chest, closet]) {
      const [dx, dy] = BACK[box.back];
      assert.equal(room.t[(box.y + dy) * 7 + box.x + dx], 'wall', `its back (${box.back}) to the wall`);
      assert.equal(view(g).cells[box.y * 7 + box.x].back, box.back);
    }
  }
  assert.equal(places.size, 1, 'the same in every game');
});

test('the closet: in the middle of the top wall, inside its square, closed until you walk into it', () => {
  const g = risen();
  const room = currentRoom(g);
  fxOf(room, 'closet').items = [];
  const c = TOP_FLOOR.closet;
  assert.equal(room.t[c.y * 7 + c.x], 'closet');
  assert.deepEqual([c.x, c.y], [3, 1], 'between the bed and the chest');
  const v = view(g);
  const env = { size: 7, key: v.room.key, style: v.room.style, cells: v.cells };
  const shut = paintEsoteric(v.cells[c.y * 7 + c.x], c.x, c.y, env);
  // "closet should be smaller": his drawings two of his pixels to one, 19 by 8 closed, 21 by 11
  // open, inside its own square (32)
  assert.equal(shut.wide, undefined);
  assert.deepEqual(inkBox(shut.mask), [19, 8]);
  act(g, { type: 'observe', x: c.x, y: c.y });
  assert.equal(g.log.at(-1).text, TEXT.readout.who.closet);
  // walked into: open, and its page, which has nothing yet; no turn
  const turn = g.turn;
  [g.x, g.y] = [c.x, c.y + 1];
  act(g, { type: 'move', dir: 'n' });
  assert.equal(view(g).event.id, 'closet');
  // empty, it is blank ("remove nothing. it should just be blank", December 3)
  assert.deepEqual(view(g).event.lines.map((l) => l.text), ['closet']);
  assert.deepEqual(labels(g), [TEXT.menu.back]);
  assert.equal(g.turn, turn);
  assert.equal(fxOf(room, 'closet').open, true);
  act(g, { type: 'choose', index: 0 });
  const open = paintEsoteric(view(g).cells[c.y * 7 + c.x], c.x, c.y, env);
  assert.deepEqual(inkBox(open.mask), [21, 11]);
  assert.deepEqual([g.x, g.y], [c.x, c.y + 1], 'never onto it');
  // a thing in it is taken as from the chest
  fxOf(room, 'closet').items.push({ key: 'dagger' });
  act(g, { type: 'move', dir: 'n' });
  assert.deepEqual(labels(g), [TEXT.items.thing.dagger, TEXT.menu.back]);
  act(g, { type: 'choose', index: 0 });
  assert.deepEqual(g.items, [{ key: 'dagger', at: 'hand', inHand: true }]);
});

test('the squares beside listed things are gone', () => {
  const g = risen();
  g.items.push({ key: 'dagger', inHand: true });
  act(g, { type: 'menu', id: 'inv' });
  assert.ok(view(g).event.options.every((o) => !o.more));
  act(g, { type: 'back' });
});

test('the chest holds a dagger, a wooden spear and a torch, to take one at a time', () => {
  const g = risen();
  const turn = g.turn;
  // the dagger is in fair condition; that is on its page, not in its name (December 4)
  const dagger = nameOf({ key: 'dagger', ruin: 1 });
  assert.equal(dagger, TEXT.items.thing.dagger);
  act(g, { type: 'travel', x: TOP_FLOOR.chest.x, y: TOP_FLOOR.chest.y });
  for (let i = 0; i < 8 && g.going; i++) act(g, { type: 'continue' });
  const v = view(g);
  assert.equal(v.event.id, 'chest');
  assert.deepEqual(v.event.lines.map((l) => l.text), ['chest']);
  assert.deepEqual(v.event.options.map((o) => [o.label, o.kind]), [
    [dagger, 'item'], [TEXT.items.thing.spear, 'item'], [TEXT.items.thing.torch, 'item'], [TEXT.menu.back, 'back'],
  ]);
  const walked = g.turn - turn;
  // the dagger, into your hands
  act(g, { type: 'choose', index: 0 });
  assert.deepEqual(g.items, [{ key: 'dagger', ruin: 1, at: 'hand', inHand: true }]);
  assert.equal(g.log.at(-1).text, TEXT.items.log.take(dagger));
  assert.equal(view(g).log.at(-1).link.key, 'dagger', 'its name underlined');
  // "you can only carry one weapon at a time": the spear, and the dagger goes in its place
  act(g, { type: 'choose', index: 0 });
  assert.deepEqual(g.items, [{ key: 'spear', at: 'hand', inHand: true }]);
  assert.deepEqual(texts(g).slice(-2), [TEXT.items.log.putIn(dagger, TEXT.readout.who.chest), TEXT.items.log.take(TEXT.items.thing.spear)]);
  // carrying something, you can put items back (December 3)
  assert.deepEqual(labels(g), [dagger, TEXT.items.thing.torch, TEXT.menu.putBack, TEXT.menu.back]);
  // "torch counts as weapon"
  act(g, { type: 'choose', index: 1 });
  assert.deepEqual(g.items.map((it) => it.key), ['torch']);
  assert.deepEqual(labels(g), [dagger, TEXT.items.thing.spear, TEXT.menu.putBack, TEXT.menu.back]);
  choose(g, TEXT.menu.back);
  assert.equal(view(g).event, null);
  assert.equal(g.turn - turn, walked, 'opening it and taking from it take no turn');
  // walking into it again: the two you left
  [g.x, g.y] = [TOP_FLOOR.chest.x - 1, TOP_FLOOR.chest.y];
  act(g, { type: 'move', dir: 'e' });
  assert.deepEqual(labels(g), [dagger, TEXT.items.thing.spear, TEXT.menu.putBack, TEXT.menu.back]);
});

test('carrying: hands hold one thing; pockets small things and many tiny; a holster on a belt one medium thing; a pack', () => {
  const g = risen();
  const room = currentRoom(g);
  const pick = (key) => {
    room.loose.push({ key, x: 2, y: 2 });
    [g.x, g.y] = [3, 2];
    act(g, { type: 'move', dir: 'w' });
    room.loose = room.loose.filter((it) => !(it.x === 2 && it.y === 2));
  };
  const has = (key) => g.items.filter((it) => it.key === key);
  const at = (key) => has(key)[0]?.at;
  // bare: the dagger in your hands, and nothing else has anywhere to go, not even the key
  pick('dagger');
  pick('torch');
  pick('key');
  pick('worms');
  assert.deepEqual(g.items.map((it) => [it.key, it.at]), [['dagger', 'hand']]);
  assert.equal(g.log.at(-1).text, TEXT.items.log.handsFull);
  // pants, three pockets (December 3: "pants - 3 pockets"): the worms in one ("certain small
  // objects"), tiny things many to each of the others ("many tiny"); never a weapon
  assert.equal(KINDS.items.pants.gives.pockets, 3);
  g.items.push({ key: 'pants', at: 'worn', inHand: false });
  pick('worms');
  assert.equal(at('worms'), 'pocket');
  for (let k = 0; k < 2 * CONFIG.items.carry.tinyPerPocket + 1; k++) pick('key');
  assert.equal(has('key').length, 2 * CONFIG.items.carry.tinyPerPocket, 'two pockets of keys, and no more');
  assert.ok(has('key').every((it) => it.at === 'pocket'));
  pick('torch');
  assert.equal(at('torch'), undefined, 'too big for pockets');
  // the belt + holster: a medium thing, the torch; "so not spear"
  g.items.push({ key: 'belt', at: 'worn', inHand: false });
  pick('spear');
  assert.equal(at('spear'), undefined, 'the spear is large');
  pick('torch');
  assert.equal(at('torch'), 'holster');
  // equip the torch: the dagger goes into the holster it left
  act(g, { type: 'menu', id: 'inv' });
  act(g, { type: 'choose', index: g.items.findIndex((it) => it.key === 'torch') });
  act(g, { type: 'choose', index: labels(g).indexOf(TEXT.items.item.equip) });
  assert.equal(at('torch'), 'hand');
  assert.equal(at('dagger'), 'holster');
  assert.ok(view(g).event.lines.some((l) => l.text === TEXT.menu.at.hand));
  assert.equal(playerDamage(g), Math.max(1, Math.round(g.str * KINDS.items.torch.blow.per)));
  // in your hands with nowhere to put it away: no unequip
  assert.ok(!labels(g).includes(TEXT.items.item.unequip));
  act(g, { type: 'back' });
  act(g, { type: 'back' });
  // a pack's straps hold large things (part 07 rule 11: inside, up to medium)
  const undo = wearing(g, 'pack', { pack: 0, straps: 2 });
  try {
    pick('spear');
    pick('rope');
    assert.equal(at('spear'), 'strap');
    assert.equal(at('rope'), 'strap');
    pick('sword');
    assert.equal(at('sword'), undefined, 'the pack is full');
  } finally {
    undo();
  }
});

// December 3: "let's make sure there's a rope and that shirt in the closet". Since F2 the rest of
// it is fixed too: pants with three pockets, and a belt + holster.
test('the closet always holds his stained shirt and the rope, then pants and a belt + holster, the same in every game', () => {
  for (const seed of [1, 9, 300]) {
    const items = fxOf(newGame({ seed, edition: 'esoteric', opening: true }).levels[0].places[4], 'closet').items;
    assert.deepEqual(items, [{ key: 'stainedShirt', touched: true }, { key: 'rope' }, { key: 'pants', pockets: 3 }, { key: 'belt' }]);
  }
  // "shirts will be shirts, pants will be pants" (December 4)
  assert.deepEqual(['pants', 'belt'].map((key) => TEXT.items.thing[key]), ['pants', 'belt + holster']);
  // taken from it: the shirt worn at once, the rope into your hands
  const g = risen();
  [g.x, g.y] = [TOP_FLOOR.closet.x, TOP_FLOOR.closet.y + 1];
  act(g, { type: 'move', dir: 'n' });
  assert.deepEqual(labels(g).slice(0, 2), [TEXT.items.thing.stainedShirt, TEXT.items.thing.rope]);
  choose(g, TEXT.items.thing.rope);
  choose(g, TEXT.items.thing.stainedShirt);
  assert.deepEqual(g.items.map((it) => [it.key, it.at]), [['rope', 'hand'], ['stainedShirt', 'worn']]);
});

test('clothes from the closet are put on at once, with your hands full; worn, a thing is not thrown', () => {
  const g = risen();
  const room = currentRoom(g);
  fxOf(room, 'closet').items = [{ key: 'pants', touched: true }, { key: 'belt' }];
  g.items.push({ key: 'spear', at: 'hand', inHand: true });
  const c = TOP_FLOOR.closet;
  [g.x, g.y] = [c.x, c.y + 1];
  act(g, { type: 'move', dir: 'n' });
  assert.deepEqual(labels(g), [TEXT.items.thing.pants, TEXT.items.thing.belt, TEXT.menu.putBack, TEXT.menu.back]);
  act(g, { type: 'choose', index: 0 });
  act(g, { type: 'choose', index: 0 });
  assert.deepEqual(g.items.map((it) => [it.key, it.at]), [['spear', 'hand'], ['pants', 'worn'], ['belt', 'worn']]);
  assert.equal(g.items[1].touched, true, 'touched, for the memory he will write');
  assert.deepEqual(labels(g), [TEXT.menu.putBack, TEXT.menu.back], 'the spear could go back in');
  act(g, { type: 'back' });
  // worn, and no throwing it; it can be put down (December 4), and with your hands full
  // there is nowhere to take it off into
  act(g, { type: 'menu', id: 'inv' });
  act(g, { type: 'choose', index: 1 });
  assert.ok(view(g).event.lines.some((l) => l.text === TEXT.menu.at.worn && l.bracket));
  assert.deepEqual(labels(g), [TEXT.items.item.drop, TEXT.menu.back]);
  act(g, { type: 'back' });
  act(g, { type: 'back' });
  act(g, { type: 'menu', id: 'act' });
  choose(g, TEXT.items.item.throw);
  assert.deepEqual(labels(g), [TEXT.items.thing.spear, TEXT.menu.back]);
});

test('drop: put down where you stand, and picked up again by stepping back on it', () => {
  const g = risen();
  g.items.push({ key: 'dagger', at: 'hand', inHand: true });
  act(g, { type: 'move', dir: 's' });
  const turn = g.turn;
  act(g, { type: 'menu', id: 'inv' });
  act(g, { type: 'choose', index: 0 });
  choose(g, TEXT.items.item.drop);
  assert.equal(view(g).event, null);
  assert.equal(g.turn, turn + 1);
  assert.deepEqual(g.items, []);
  assert.deepEqual(currentRoom(g).loose, [{ key: 'dagger', x: g.x, y: g.y }]);
  assert.equal(g.log.at(-1).text, TEXT.items.log.drops(TEXT.items.thing.dagger));
  act(g, { type: 'move', dir: 's' });
  act(g, { type: 'move', dir: 'n' });
  assert.deepEqual(g.items, [{ key: 'dagger', at: 'hand', inHand: true }]);
});

test('one thing in hand at a time; each does its own damage, bare hands the least', () => {
  const g = risen();
  const fists = playerDamage(g);
  // in a pack, to take into your hands one at a time
  g.items.push({ key: 'dagger', at: 'pack', inHand: false }, { key: 'spear', at: 'strap', inHand: false }, { key: 'torch', at: 'pack', inHand: false });
  const undo = wearing(g, 'pack', { pack: 2, straps: 1 });
  act(g, { type: 'menu', id: 'inv' });
  const hold = (i) => {
    act(g, { type: 'choose', index: i });
    act(g, { type: 'choose', index: labels(g).indexOf(TEXT.items.item.equip) });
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
  undo();
});

test('you cannot sleep in a bed until you are tired; then it makes you whole and it is your bed', () => {
  const g = risen();
  const bed = TOP_FLOOR.bed;
  const into = () => act(g, { type: 'move', dir: 'n' });
  // you wake beside it, below it
  assert.deepEqual([g.x, g.y], [bed.x, bed.y + 1]);
  const turn = g.turn;
  into();
  assert.deepEqual([g.x, g.y], [bed.x, bed.y + 1], 'not tired: still beside it');
  assert.equal(g.log.at(-1).text, TEXT.body.log.notTired);
  assert.equal(g.turn, turn, 'no turn');
  // awake long enough: told once
  while (g.turn - g.wokeAt < CONFIG.body.sleep.tiredAfter) act(g, { type: 'wait' });
  assert.equal(texts(g).filter((t) => t === TEXT.body.log.tired).length, 1);
  for (let k = 0; k < 20; k++) act(g, { type: 'wait' });
  assert.equal(texts(g).filter((t) => t === TEXT.body.log.tired).length, 1);
  g.hp = 1;
  const before = g.turn;
  const events = into();
  assert.ok(events.some((e) => e.type === 'sleep'));
  assert.ok(texts(g).includes(TEXT.body.log.sleep));
  assert.equal(g.hp, g.maxHp);
  assert.ok(g.turn >= before + CONFIG.body.sleep.turns);
  assert.deepEqual(g.bed, { depth: 0, room: 4, x: 1, y: 1 });
  assert.deepEqual([g.x, g.y], [bed.x, bed.y + 1], 'you wake beside it, where you lay down');
  // rested: not tired again until a while has passed
  into();
  assert.equal(g.log.at(-1).text, TEXT.body.log.notTired);
});

test('down the hole to the first room, where you land on its floor under the hole, with no stairs up', () => {
  const g = risen();
  const h = TOP_FLOOR.hole;
  // the hole with no rope: drawn, the ring, brown, in place of a tile ("the hole should be
  // demarcated if possible"); its page has no rope
  const v = view(g);
  const env = { size: 7, key: v.room.key, style: v.room.style, cells: v.cells };
  assert.equal(v.cells[h.y * 7 + h.x].rope, false);
  const paint = paintEsoteric(v.cells[h.y * 7 + h.x], h.x, h.y, env);
  assert.equal(paint.mask, holeMask());
  assert.equal(paint.fg, 'var(--rope)');
  [g.x, g.y] = [h.out.x, h.out.y];
  act(g, { type: 'move', dir: 'e' });
  assert.equal(view(g).event.id, 'hole');
  assert.deepEqual(labels(g), [TEXT.hole.jump, TEXT.menu.back]);
  assert.equal(TEXT.hole.jump, 'jump down', '"for the hole change the initial text to jump down" (December 5)');
  act(g, { type: 'choose', index: 0 });
  assert.equal(g.depth, 1);
  assert.equal(g.room, 4);
  assert.deepEqual([g.x, g.y], [h.x, h.y]);
  assert.deepEqual([g.room, g.x, g.y], [g.level.arrive.place, g.level.arrive.x, g.level.arrive.y], 'where a game begins below');
  const below = currentRoom(g);
  assert.equal(below.t[h.y * 7 + h.x], 'floor', 'no rope comes down: floor');
  assert.ok(!below.t.includes('upstairs'), 'no stairs back up');
  assert.ok(!view(g).abilities.some((a) => a.id === 'climb'));
  assert.equal(g.log.at(-1).text, TEXT.log.descend.dirt);
});

test('when you die you wake up on the last bed you slept in, on its floor, with 3 hp and a love less, and it is no sleep', () => {
  const g = risen();
  const h = TOP_FLOOR.hole;
  [g.x, g.y] = [h.out.x, h.out.y];
  act(g, { type: 'move', dir: 'e' });
  act(g, { type: 'choose', index: labels(g).indexOf(TEXT.hole.jump) });
  assert.equal(g.depth, 1);
  // a toad beside you, awake, that cannot miss
  const hits = TOAD().blow.lands;
  try {
    TOAD().blow.lands = 1;
    putToad(g, g.x + 1, g.y, false);
    g.hp = 1;
    g.wokeAt = g.turn - 120; // awake a while: dying is no sleep (part 08 M4)
    var love = g.love;
    var awake = g.turn - g.wokeAt;
    let events = [];
    for (let k = 0; k < 5 && !events.some((e) => e.type === 'death'); k++) events = act(g, { type: 'wait' });
    assert.ok(events.some((e) => e.type === 'death'));
  } finally {
    TOAD().blow.lands = hits;
  }
  assert.equal(g.depth, 0);
  assert.equal(currentRoom(g).style, 'tiled');
  assert.deepEqual([g.x, g.y], [TOP_FLOOR.bed.wake.x, TOP_FLOOR.bed.wake.y], 'beside the bed');
  // "waking cures nothing" (Roy, December 6): exactly 3 hp, a love less, still as long awake
  assert.equal(g.hp, CONFIG.body.wake.hp);
  assert.equal(g.love, love - CONFIG.body.wake.price);
  assert.ok(g.turn - g.wokeAt >= awake, 'not a sleep');
  assert.ok(texts(g).includes(TEXT.body.log.youDie));
  // the floor below is kept as it was
  assert.ok(g.levels[1]);
});

test('what is said is in quotes and lower case, never in capitals', () => {
  // "this is how we're going to dialogue from now on. change all instances" (November 28)
  const speech = [...TEXT.waking.voice];
  for (const line of speech) {
    assert.match(line, /^".*"$/, line);
    // "MY" is his emphasis (December 2: "it was MY baby, you know")
    assert.equal(line.replace(/\bI\b|\bDEE\b|I’ve|\bMY\b/g, ''), line.replace(/\bI\b|\bDEE\b|I’ve|\bMY\b/g, '').toLowerCase(), line);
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

// The rope is in the closet (December 3); these give it to you.
const withRope = (g, rope = { key: 'rope', at: 'hand', inHand: true }) => {
  g.items.push(rope);
  return g;
};

test('the rope at the hole: tie it and it goes down at once; press it to take it back; never tied from *', () => {
  const g = withRope(risen());
  const h = holeAt();
  const bed = TOP_FLOOR.bed;
  const cell = () => view(g).cells[h.y * 7 + h.x];
  const v = view(g);
  const env = { size: 7, key: v.room.key, style: v.room.style, cells: v.cells };
  const list = () => { act(g, { type: 'menu', id: 'act' }); const l = labels(g); act(g, { type: 'back' }); return l; };
  // "you can no longer tie the rope to items, when there's chance to use it you'll see"
  for (const [x, y] of [[bed.x, bed.y + 1], [TOP_FLOOR.chest.x - 1, TOP_FLOOR.chest.y]]) {
    [g.x, g.y] = [x, y];
    assert.ok(!list().some((l) => l.startsWith('tie')), 'no tying from *');
    assert.ok(!view(g).abilities.some((a) => a.id.startsWith('tie')));
  }
  // the hole, no rope in it: the ring
  assert.equal(cell().rope, false);
  assert.equal(paintEsoteric(cell(), h.x, h.y, env).mask, holeMask());
  atHole(g);
  assert.deepEqual(view(g).event.lines.map((l) => l.text), ['hole']);
  assert.deepEqual(view(g).event.options.map((o) => [o.label, o.kind]), [
    [TEXT.hole.tie, 'action'], [TEXT.hole.climb, 'action'], [TEXT.menu.back, 'back'],
  ]);
  // "if you tie the rope it should automatically slink": tied, and down; the page stays, the
  // rope listed on it
  choose(g, TEXT.hole.tie);
  assert.equal(view(g).event?.id, 'hole');
  assert.equal(g.log.at(-1).text, TEXT.log.tiedAtHole, 'never saying to what');
  assert.ok(!g.items.some((it) => it.key === 'rope'));
  assert.equal(currentRoom(g).hole.rope, 'down');
  assert.deepEqual(currentRoom(g).hole.tiedTo, { what: 'bed', x: bed.x, y: bed.y });
  const below = g.levels[1].places[4];
  assert.equal(below.t[h.y * 7 + h.x], 'rope');
  assert.deepEqual(view(g).event.options.map((o) => [o.label, o.kind]), [
    [TEXT.items.thing.rope, 'item'], [TEXT.hole.climb, 'action'], [TEXT.menu.back, 'back'],
  ]);
  // "pressing rope near hole takes the rope back": up, untied, in your hands
  choose(g, TEXT.items.thing.rope);
  assert.deepEqual(g.items.map((it) => [it.key, it.at]), [['rope', 'hand']]);
  assert.equal(currentRoom(g).hole.rope, null);
  assert.equal(below.t[h.y * 7 + h.x], 'floor');
  assert.deepEqual(labels(g), [TEXT.hole.tie, TEXT.hole.climb, TEXT.menu.back]);
  // tied again, down it, unhurt, onto the rope's square; up it, out beside the hole
  choose(g, TEXT.hole.tie);
  choose(g, TEXT.hole.climb);
  assert.deepEqual([g.depth, g.room, g.x, g.y], [1, 4, h.x, h.y]);
  assert.deepEqual(g.body.injuries, {}, 'down a rope, nothing to land on');
  // from below, the hole in the ceiling is solid, with its rope hanging from it ("this should
  // apply for both holes with ropes and regular holes. no black inside the hole", December 3)
  const under = view(g);
  const underEnv = { size: 7, key: under.room.key, style: under.room.style, cells: under.cells };
  assert.equal(paintEsoteric({ ...under.cells[h.y * 7 + h.x], thing: null }, h.x, h.y, underEnv).mask, ropeHoleMask());
  // the same hole, where it is with none, and the rope under it
  const solidPath = decodeURIComponent(solidHoleMask()).match(/d="([^"]*)"/)[1];
  assert.ok(decodeURIComponent(ropeHoleMask()).includes(solidPath));
  assert.ok(inkBox(ropeHoleMask())[1] > inkBox(solidHoleMask())[1] + 5);
  assert.ok(view(g).abilities.some((a) => a.id === 'climb'));
  act(g, { type: 'ability', id: 'climb' });
  assert.deepEqual([g.depth, g.x, g.y], [0, h.out.x, h.out.y]);
  // taken back from above: below, the hole you came down is solid ("we should still see them if
  // they have no rope they should be solid shaped hole")
  atHole(g);
  choose(g, TEXT.items.thing.rope);
  const solid = g.levels[1].places[4];
  assert.equal(solid.t[h.y * 7 + h.x], 'floor');
  assert.deepEqual(solid.holesAbove, [{ x: h.x, y: h.y }]);
});

test('climb down with a rope you carry: it is not tied, it goes with you, and the hole is solid from below', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const g = withRope(risen(seed));
    const h = holeAt();
    atHole(g);
    // "climb down should not tie the rope. if you have a rope you carry it with you"
    choose(g, TEXT.hole.climb);
    assert.deepEqual([g.depth, g.x, g.y], [1, h.x, h.y]);
    assert.deepEqual(g.body.injuries, {}, 'never hurt climbing down');
    assert.deepEqual(g.items.map((it) => it.key), ['rope'], 'carried down');
    assert.equal(g.levels[0].places[4].hole.rope, null, 'nothing hangs from it');
    assert.ok(!g.log.some((l) => l.text === TEXT.log.tiedAtHole));
    // under it, a solid hole, seen and named
    const v = view(g);
    const c = v.cells[h.y * 7 + h.x];
    assert.equal(c.holeAbove, true);
    const env = { size: 7, key: v.room.key, style: v.room.style, cells: v.cells };
    assert.equal(paintEsoteric({ ...c, thing: null }, h.x, h.y, env).mask, solidHoleMask());
    assert.notEqual(solidHoleMask(), holeMask());
    [g.x, g.y] = [h.x + 1, h.y];
    act(g, { type: 'observe', x: h.x, y: h.y });
    assert.equal(g.log.at(-1).text, TEXT.readout.who.hole);
  }
  // with no rope, the jump; and jumped, the hole is solid from below too
  const g = risen();
  const h = holeAt();
  atHole(g);
  assert.deepEqual(labels(g), [TEXT.hole.jump, TEXT.menu.back]);
  choose(g, TEXT.hole.jump);
  assert.equal(view(g).cells[h.y * 7 + h.x].holeAbove, true);
  // with a rope and nothing secure in reach: no tie, but you climb down
  const g2 = withRope(risen());
  const room = currentRoom(g2);
  room.t[room.t.indexOf('bed')] = 'floor';
  atHole(g2);
  assert.deepEqual(labels(g2), [TEXT.hole.climb, TEXT.menu.back]);
});

test('cut off a piece of rope with the dagger or the sword: two ropes, each to use', () => {
  const g = withRope(risen());
  const page = () => { act(g, { type: 'menu', id: 'inv' }); choose(g, TEXT.items.thing.rope); };
  // no blade: no cutting
  page();
  assert.ok(!labels(g).includes(TEXT.items.item.cut));
  act(g, { type: 'back' });
  act(g, { type: 'back' });
  // "you can use the dagger or sword to cut off a piece of rope. then you can use it twice"
  // the dagger in the holster of his belt
  g.items.push({ key: 'belt', at: 'worn', inHand: false }, { key: 'dagger', ruin: 1, at: 'holster', inHand: false });
  page();
  assert.equal(TEXT.items.item.cut, 'cut off a piece of rope');
  const turn = g.turn;
  choose(g, TEXT.items.item.cut);
  assert.equal(view(g).event, null);
  assert.equal(g.turn, turn + 1);
  assert.equal(g.log.at(-1).text, TEXT.items.log.cut);
  // half of it in your hands; the other half, with your hands full, at your feet
  const half = CONFIG.items.rope.yards / 2;
  assert.deepEqual(g.items.filter((it) => it.key === 'rope').map((it) => it.yards), [half]);
  assert.deepEqual(currentRoom(g).loose, [{ key: 'rope', yards: half, x: g.x, y: g.y }]);
  // a piece says its length, and is not cut again
  page();
  assert.ok(view(g).event.lines.some((l) => l.text === TEXT.items.slot.rope(half)));
  assert.ok(!labels(g).includes(TEXT.items.item.cut));
  act(g, { type: 'back' });
  act(g, { type: 'back' });
  // one piece tied and down the hole, the other carried down it: used twice
  atHole(g);
  choose(g, TEXT.hole.tie);
  assert.equal(currentRoom(g).hole.tiedTo.yards, half);
  act(g, { type: 'back' });
  const loose = currentRoom(g).loose[0];
  act(g, { type: 'travel', x: loose.x, y: loose.y });
  for (let i = 0; i < 8 && g.going; i++) act(g, { type: 'continue' });
  if (!g.items.some((it) => it.key === 'rope')) {
    act(g, { type: 'move', dir: 'n' });
    act(g, { type: 'move', dir: 's' });
  }
  assert.ok(g.items.some((it) => it.key === 'rope' && it.yards === half), 'the other piece picked up');
  atHole(g);
  choose(g, TEXT.hole.climb);
  assert.equal(g.depth, 1);
  assert.ok(g.items.some((it) => it.key === 'rope'), 'carried down');
  assert.equal(g.levels[0].places[4].hole.rope, 'down', 'the first still hangs there');
});

test('put items back in the chest or the closet, as well as take them; what you wear too', () => {
  const g = risen();
  const room = currentRoom(g);
  g.items.push({ key: 'torch', at: 'hand', inHand: true, lit: true }, { key: 'sneakers', at: 'worn', inHand: false });
  const c = TOP_FLOOR.closet;
  [g.x, g.y] = [c.x, c.y + 1];
  act(g, { type: 'move', dir: 'n' });
  // "you should have the option to put items back in a closet/ chest as well as take them"
  assert.equal(TEXT.menu.putBack, 'put items back');
  assert.equal(labels(g).at(-2), TEXT.menu.putBack);
  const turn = g.turn;
  choose(g, TEXT.menu.putBack);
  assert.equal(view(g).event.id, 'putBack');
  // "this should say something like put which back" (December 4), under the name
  assert.equal(TEXT.menu.putWhich, 'put which back');
  assert.deepEqual(view(g).event.lines.map((l) => l.text), ['closet', TEXT.menu.putWhich]);
  assert.deepEqual(labels(g), [TEXT.items.thing.torch, TEXT.items.thing.sneakers, TEXT.menu.back], 'what you wear too');
  choose(g, TEXT.items.thing.torch);
  assert.deepEqual(g.items.map((it) => it.key), ['sneakers']);
  assert.deepEqual(fxOf(room, 'closet').items.at(-1), { key: 'torch' }, 'unlit, out of your hands');
  assert.equal(g.log.at(-1).text, TEXT.items.log.putIn(TEXT.items.thing.torch, TEXT.readout.who.closet));
  act(g, { type: 'back' });
  assert.equal(view(g).event.id, 'closet', 'back to the closet');
  assert.ok(labels(g).includes(TEXT.items.thing.torch));
  // "you should be able to put items back whenever as long as you have items that can be put back"
  assert.equal(labels(g).at(-2), TEXT.menu.putBack, 'wearing only the sneakers, still');
  choose(g, TEXT.menu.putBack);
  choose(g, TEXT.items.thing.sneakers);
  assert.deepEqual(g.items, []);
  assert.deepEqual(fxOf(room, 'closet').items.at(-1), { key: 'sneakers' });
  assert.deepEqual(labels(g), [TEXT.menu.back], 'blank, nothing more to put');
  act(g, { type: 'back' });
  assert.ok(!labels(g).includes(TEXT.menu.putBack), 'nothing to put back now');
  assert.equal(g.turn, turn, 'no turn');
  // the chest too
  choose(g, TEXT.items.thing.torch);
  act(g, { type: 'back' });
  [g.x, g.y] = [TOP_FLOOR.chest.x - 1, TOP_FLOOR.chest.y];
  act(g, { type: 'move', dir: 'e' });
  choose(g, TEXT.menu.putBack);
  choose(g, TEXT.items.thing.torch);
  assert.deepEqual(fxOf(room, 'chest').items.at(-1), { key: 'torch' });
});

test('clothes put back: what was in their pockets or holster goes to your hands, or down at your feet', () => {
  const g = risen();
  const room = currentRoom(g);
  fxOf(room, 'closet').items = [];
  g.items.push(
    { key: 'pants', at: 'worn', inHand: false },
    { key: 'belt', at: 'worn', inHand: false },
    { key: 'dagger', at: 'holster', inHand: false },
    { key: 'worms', at: 'pocket', inHand: false },
  );
  const c = TOP_FLOOR.closet;
  [g.x, g.y] = [c.x, c.y + 1];
  act(g, { type: 'move', dir: 'n' });
  choose(g, TEXT.menu.putBack);
  // the belt off: the dagger, into your empty hands
  choose(g, TEXT.items.thing.belt);
  assert.deepEqual(g.items.map((it) => [it.key, it.at]), [['pants', 'worn'], ['dagger', 'hand'], ['worms', 'pocket']]);
  // the pants off: the worms have nowhere, and are put down where you stand
  choose(g, TEXT.items.thing.pants);
  assert.deepEqual(g.items.map((it) => [it.key, it.at]), [['dagger', 'hand']]);
  assert.deepEqual(room.loose.map((it) => [it.key, it.x, it.y]), [['worms', g.x, g.y]]);
  assert.equal(g.log.at(-1).text, TEXT.items.log.drops(nameOf({ key: 'worms' })));
  assert.deepEqual(fxOf(room, 'closet').items.map((it) => it.key), ['belt', 'pants']);
});

test('chests and closets turn their backs to the wall, and turn again when pushed to another', () => {
  const g = risen();
  const room = currentRoom(g);
  assert.equal(fxOf(room, 'closet').back, 'n', 'by the top wall, as drawn');
  // in a corner, the top wall; along the left, its back to the left
  setFurniture(room, { chest: { x: 1, y: 3 }, closet: { x: 5, y: 3 } });
  assert.deepEqual([fxOf(room, 'chest').back, fxOf(room, 'closet').back], ['w', 'e']);
  const v = view(g);
  const env = { size: 7, key: v.room.key, style: v.room.style, cells: v.cells };
  const west = paintEsoteric(v.cells[3 * 7 + 1], 1, 3, env).mask;
  const east = paintEsoteric(v.cells[3 * 7 + 5], 5, 3, env).mask;
  assert.equal(west, chestMask('w'));
  assert.notEqual(chestMask('w'), chestMask('n'));
  assert.match(decodeURIComponent(west), /rotate\(-90 16 16\)/);
  assert.equal(east, closetMask(false, 'e'));
  assert.match(decodeURIComponent(east), /rotate\(90 16 16\)/);
  // pushed out from the wall it keeps its way; against another, it turns
  g.energy = CONFIG.body.energy.max;
  [g.x, g.y] = [3, 3];
  act(g, { type: 'ability', id: 'push:closet' });
  assert.equal(view(g).event, null, 'not beside it yet');
  [g.x, g.y] = [5, 4];
  act(g, { type: 'ability', id: 'push:closet' });
  assert.deepEqual([fxOf(room, 'closet').x, fxOf(room, 'closet').y, fxOf(room, 'closet').back], [5, 2, 'e']);
});

// December 3: "you should not be able to push the chest into a wall. chest, closet, can be pushed
// pulled with effort (consumes energy a hidden stat ...) they are too large to be pushed down
// the hole. when you push you move into the space the object was in". Then, the same day: "you
// should only be able to push pull things in the direction you are": a push goes straight away
// from you and a pull straight back toward you, never to a side, so no page asks which way.
// December 6: "I should be able to push large objects over holes, they will cover the hole. not
// fall in".
test('push and pull the chest and the closet, only the way you stand to them; you step in after a push; never into a wall; over the hole they cover it', () => {
  const g = risen();
  const room = currentRoom(g);
  const h = holeAt();
  const at = (x, y) => room.t[y * 7 + x];
  const ids = () => view(g).abilities.map((a) => a.id);
  const { chest, closet } = TOP_FLOOR;
  [g.x, g.y] = [chest.x - 1, chest.y + 1];
  assert.ok(!ids().some((id) => id.startsWith('push') || id.startsWith('pull')), 'not from a corner');
  // under it, the wall over it: no push, into the wall; a pull, and you step straight back
  [g.x, g.y] = [chest.x, chest.y + 1];
  assert.deepEqual(ids(), ['pull:chest'], 'only what can go is offered');
  assert.deepEqual(act(g, { type: 'ability', id: 'push:chest' }), [], 'never into a wall');
  const turn = g.turn;
  act(g, { type: 'ability', id: 'pull:chest' });
  assert.equal(view(g).event, null, 'no page of which way');
  assert.equal(g.turn, turn + 1);
  assert.deepEqual([fxOf(room, 'chest').x, fxOf(room, 'chest').y, g.x, g.y], [5, 2, 5, 3], 'it comes into the square you were in');
  assert.equal(at(5, 1), 'floor');
  assert.equal(at(5, 2), 'chest');
  assert.equal(g.log.at(-1).text, TEXT.items.log.pull(TEXT.readout.who.chest));
  // and pushed back: straight away from you, and you step into the square it was in
  assert.deepEqual(ids(), ['pull:chest', 'push:chest']);
  act(g, { type: 'ability', id: 'push:chest' });
  assert.deepEqual([fxOf(room, 'chest').x, fxOf(room, 'chest').y, g.x, g.y], [5, 1, 5, 2]);
  assert.equal(g.log.at(-1).text, TEXT.items.log.push(TEXT.readout.who.chest));
  // from its side it does not go up or down: only left, away from you, or after you
  g.energy = CONFIG.body.energy.max;
  setFurniture(room, { chest: { x: 4, y: 3 } });
  [g.x, g.y] = [5, 3];
  act(g, { type: 'ability', id: 'push:chest' });
  assert.deepEqual([fxOf(room, 'chest').x, fxOf(room, 'chest').y, g.x, g.y], [3, 3, 4, 3], 'straight on, above the hole');
  // above the hole: over it, which it covers, and never down it ("too large"; December 6:
  // "they will cover the hole. not fall in")
  [g.x, g.y] = [3, 2];
  assert.ok(ids().includes('push:chest'));
  act(g, { type: 'ability', id: 'push:chest' });
  assert.deepEqual([fxOf(room, 'chest').x, fxOf(room, 'chest').y, g.x, g.y], [h.x, h.y, 3, 3], 'and you step in after it');
  assert.equal(at(h.x, h.y), 'chest');
  assert.equal(fxOf(room, 'chest').under, 'hole');
  assert.ok(!room.t.includes('hole'), 'covered');
  assert.equal(view(g).cells[h.y * 7 + h.x].t, 'chest', 'the chest is what you see there');
  // walking into it there opens the chest, never the hole's page
  act(g, { type: 'move', dir: 's' });
  assert.equal(view(g).event.id, 'chest');
  act(g, { type: 'back' });
  // pushed on from over the hole: it goes, and you stay, the hole open before you
  g.energy = CONFIG.body.energy.max;
  assert.ok(ids().includes('push:chest'));
  act(g, { type: 'ability', id: 'push:chest' });
  assert.deepEqual([fxOf(room, 'chest').x, fxOf(room, 'chest').y, g.x, g.y], [h.x, h.y + 1, 3, 3], 'you never step onto the hole');
  assert.equal(at(h.x, h.y), 'hole');
  assert.equal(fxOf(room, 'chest').under, 'floor');
  assert.ok(!ids().some((id) => id.endsWith(':chest')), 'the hole between you');
  // and pulled off it: it comes after you, and the hole is the hole again
  g.energy = CONFIG.body.energy.max;
  setFurniture(room, { chest: { x: h.x, y: h.y } });
  assert.equal(fxOf(room, 'chest').under, 'hole');
  assert.deepEqual(ids(), ['pull:chest', 'push:chest']);
  act(g, { type: 'ability', id: 'pull:chest' });
  assert.deepEqual([fxOf(room, 'chest').x, fxOf(room, 'chest').y, g.x, g.y], [3, 3, 3, 2]);
  assert.equal(at(h.x, h.y), 'hole');
  // a rope down the hole stays where it is under a thing, and is there again after
  setFurniture(room, { chest: TOP_FLOOR.chest });
  room.hole.rope = 'down';
  setFurniture(room, { closet: { x: h.x, y: h.y } });
  assert.equal(room.hole.rope, 'down');
  setFurniture(room, { closet: TOP_FLOOR.closet });
  assert.equal(at(h.x, h.y), 'hole');
  assert.equal(view(g).cells[h.y * 7 + h.x].rope, true);
  room.hole.rope = null;
  // the closet moves too, and still opens where it stands
  g.energy = CONFIG.body.energy.max;
  setFurniture(room, { chest: TOP_FLOOR.chest });
  [g.x, g.y] = [closet.x, closet.y + 1];
  assert.deepEqual(ids(), ['pull:closet']);
  act(g, { type: 'ability', id: 'pull:closet' });
  assert.deepEqual([fxOf(room, 'closet').x, fxOf(room, 'closet').y, g.x, g.y], [closet.x, closet.y + 1, closet.x, closet.y + 2]);
  assert.equal(at(closet.x, closet.y), 'floor');
  assert.equal(at(closet.x, closet.y + 1), 'closet');
  assert.equal(g.log.at(-1).text, TEXT.items.log.pull(TEXT.readout.who.closet));
  act(g, { type: 'move', dir: 'n' });
  assert.equal(view(g).event.id, 'closet');
  act(g, { type: 'back' });
  // however they are pushed and pulled, neither ends up in a wall or on the other, the hole
  // is there or under one of them, you never stand on it, and neither ever goes to a side of
  // where you stand
  const walls = room.t.filter((c) => c === 'wall').length;
  let seed = 11;
  // (its high bits: the low ones of such a generator go round in fours)
  const rand = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 65536) % n; };
  let moved = 0;
  let covered = 0;
  for (let k = 0; k < 400; k++) {
    const what = ['chest', 'closet'][rand(2)];
    const box = fxOf(room, what);
    const [dx, dy] = [[0, -1], [1, 0], [0, 1], [-1, 0]][rand(4)];
    if (!['floor'].includes(at(box.x + dx, box.y + dy))) continue;
    [g.x, g.y] = [box.x + dx, box.y + dy];
    g.energy = CONFIG.body.energy.max;
    const mode = ['push', 'pull'][rand(2)];
    const was = { x: box.x, y: box.y };
    act(g, { type: 'ability', id: `${mode}:${what}` });
    assert.equal(view(g).event, null);
    if (box.x !== was.x || box.y !== was.y) {
      moved++;
      // one square, along the line you stood on: away from you, or after you
      const step = mode === 'push' ? [0 - dx, 0 - dy] : [dx, dy];
      assert.deepEqual([box.x - was.x, box.y - was.y], step, `${mode}: straight`);
    }
    assert.equal(room.t.filter((c) => c === 'wall').length, walls, 'the walls are whole');
    const over = [fxOf(room, 'chest'), fxOf(room, 'closet')].filter((b) => b.x === h.x && b.y === h.y);
    assert.equal(at(h.x, h.y), over[0] ? (over[0] === fxOf(room, 'chest') ? 'chest' : 'closet') : 'hole');
    assert.deepEqual([fxOf(room, 'chest'), fxOf(room, 'closet')].filter((b) => b.under === 'hole'), over, 'the hole is under what covers it, and nothing else');
    assert.equal(room.t.filter((c) => c === 'hole').length, over.length ? 0 : 1);
    if (over.length) covered++;
    assert.equal(at(fxOf(room, 'chest').x, fxOf(room, 'chest').y), 'chest');
    assert.equal(at(fxOf(room, 'closet').x, fxOf(room, 'closet').y), 'closet');
    assert.equal(room.t.filter((c) => c === 'chest' || c === 'closet').length, 2);
    assert.notEqual(at(g.x, g.y), 'wall');
    assert.notEqual(at(g.x, g.y), 'hole');
  }
  assert.ok(moved > 30, `and they do move (${moved})`);
  assert.ok(covered > 0, `and the hole is covered at times (${covered})`);
});

// December 6: "when I pull an object or whatever and then the push becomes available, it should
// not switch places with the pull". What is on the row keeps its place while it is offered; a
// pull is in the first place and a push in the second, whichever comes first.
test('what you can do keeps its place on the row: a push that comes takes the second place, and stays there when the pull is gone', () => {
  const g = risen();
  const room = currentRoom(g);
  const row = () => {
    const places = [null, null];
    for (const a of view(g).abilities) places[a.place] = a.id;
    return places;
  };
  const listed = () => {
    act(g, { type: 'menu', id: 'act' });
    const labels = view(g).event.options.map(({ label }) => label);
    act(g, { type: 'back' });
    return labels;
  };
  // under the chest, the wall over it: only a pull, in the first place
  setFurniture(room, { chest: { x: 5, y: 1 }, closet: { x: 1, y: 5 } });
  [g.x, g.y] = [5, 2];
  assert.deepEqual(row(), ['pull:chest', null]);
  // pulled: the push comes, into the second place, and the pull stays where it was
  act(g, { type: 'ability', id: 'pull:chest' });
  assert.deepEqual(row(), ['pull:chest', 'push:chest']);
  act(g, { type: 'ability', id: 'pull:chest' });
  assert.deepEqual(row(), ['pull:chest', 'push:chest']);
  // pulled until your back is to the wall: the pull is gone, and the push stays in its place
  g.energy = CONFIG.body.energy.max;
  act(g, { type: 'ability', id: 'pull:chest' });
  assert.deepEqual([fxOf(room, 'chest').y, g.y], [4, 5]);
  assert.deepEqual(row(), [null, 'push:chest'], 'the first place is empty');
  // a page opened and closed changes nothing
  act(g, { type: 'menu', id: 'psy' });
  assert.deepEqual(view(g).abilities, []);
  act(g, { type: 'back' });
  assert.deepEqual(row(), [null, 'push:chest']);
  // pushed: the pull is back, in its own place
  act(g, { type: 'ability', id: 'push:chest' });
  assert.deepEqual(row(), ['pull:chest', 'push:chest']);
  // come to afresh with only a push to be had, it is still in the second place
  g.energy = CONFIG.body.energy.max;
  act(g, { type: 'move', dir: 'w' });
  assert.deepEqual(row(), [null, null]);
  act(g, { type: 'wait' });
  setFurniture(room, { chest: { x: 5, y: 4 } });
  [g.x, g.y] = [5, 5];
  assert.deepEqual(row(), [null, 'push:chest']);
  // the star's list has them as the row does
  [g.x, g.y] = [5, 3];
  setFurniture(room, { chest: { x: 5, y: 2 } });
  assert.deepEqual(row(), ['pull:chest', 'push:chest']);
  const name = TEXT.readout.who.chest;
  assert.deepEqual(listed().filter((label) => label.endsWith(name)), [TEXT.items.ability.pull(name), TEXT.items.ability.push(name)]);
});

test('pushing and pulling take energy, hidden: spent, it won’t move; it comes back keeping still, and sleep', () => {
  const g = risen();
  const room = currentRoom(g);
  const { max, still: back } = CONFIG.body.energy;
  const { shove } = CONFIG.items;
  assert.equal(g.energy, max);
  assert.ok(!JSON.stringify(view(g)).includes('energy'), 'never shown');
  // pulled down the right side and pushed back up it, until there is too little left
  [g.x, g.y] = [TOP_FLOOR.chest.x, TOP_FLOOR.chest.y + 1];
  let moves = 0;
  for (const mode of ['pull', 'pull', 'pull', 'push']) {
    if (g.energy < shove) break;
    act(g, { type: 'ability', id: `${mode}:chest` });
    moves++;
  }
  assert.equal(moves, Math.floor(max / shove));
  assert.ok(g.energy < shove);
  assert.deepEqual([fxOf(room, 'chest').x, fxOf(room, 'chest').y, g.x, g.y], [5, 3, 5, 4]);
  const was = [fxOf(room, 'chest').x, fxOf(room, 'chest').y, g.x, g.y, g.turn];
  act(g, { type: 'ability', id: 'push:chest' });
  assert.equal(g.log.at(-1).text, TEXT.items.log.spent);
  assert.deepEqual([fxOf(room, 'chest').x, fxOf(room, 'chest').y, g.x, g.y, g.turn], was, 'nothing moves, no turn');
  // it comes back while you keep still, one every `still` turns (part 08 B3)
  for (let k = 0; k < back * shove; k++) act(g, { type: 'wait' });
  assert.ok(g.energy >= shove);
  const from = g.nextLogId;
  act(g, { type: 'ability', id: 'push:chest' });
  // (and, its breath gone with it, you are spent)
  assert.deepEqual(g.log.filter((l) => l.id >= from).map((l) => l.text), [TEXT.items.log.push(TEXT.readout.who.chest), TEXT.body.log.spent]);
  // at least 3, when you die and wake (M3)
  g.energy = 0;
  putToad(g, g.x - 1, g.y);
  g.hp = 0;
  act(g, { type: 'wait' });
  assert.equal(g.energy, CONFIG.body.wake.energy);
  // all of it, in a bed
  g.wokeAt = g.turn - CONFIG.body.sleep.tiredAfter;
  currentRoom(g).animals = [];
  const bed = fxOf(currentRoom(g), 'bed');
  [g.x, g.y] = [bed.x, bed.y + 1];
  act(g, { type: 'move', dir: 'n' });
  // (the bite that killed you marked you, part 08 M5: an injury's weakness lowers the top)
  assert.equal(g.energy, topEnergy(g, g));
  assert.ok(g.energy >= max - 2);
});

test('throw: from the abilities, choose a thing, then where; down the hole it shows up below', () => unbreakable(() => {
  const g = risen();
  const h = holeAt();
  g.items.push({ key: 'dagger', inHand: false }, { key: 'torch', inHand: false });
  act(g, { type: 'menu', id: 'act' });
  assert.ok(labels(g).includes(TEXT.items.item.throw));
  choose(g, TEXT.items.item.throw);
  assert.equal(view(g).event.id, 'throw');
  assert.deepEqual(view(g).event.options.map((o) => [o.label, o.kind]), [
    [TEXT.items.thing.dagger, 'item'], [TEXT.items.thing.torch, 'item'], [TEXT.menu.back, 'back'],
  ]);
  choose(g, TEXT.items.thing.torch);
  assert.equal(view(g).event, null);
  assert.equal(view(g).aiming, true);
  assert.equal(g.log.at(-1).text, TEXT.items.log.throwWhere);
  // looking shows its flight; tapping yourself puts it away
  const look = act(g, { type: 'look', x: h.x, y: h.y });
  assert.deepEqual(look[0].path.at(-1), { x: h.x, y: h.y });
  const turn = g.turn;
  act(g, { type: 'travel', x: g.x, y: g.y });
  assert.equal(view(g).aiming, false);
  assert.equal(g.turn, turn);
  // again, at the hole: it falls to the square under it
  act(g, { type: 'menu', id: 'act' });
  choose(g, TEXT.items.item.throw);
  choose(g, TEXT.items.thing.torch);
  [g.x, g.y] = [h.out.x - 1, h.out.y];
  act(g, { type: 'travel', x: h.x, y: h.y });
  assert.equal(g.turn, turn + 1);
  assert.ok(!g.items.some((it) => it.key === 'torch'));
  assert.equal(g.log.at(-1).text, TEXT.items.log.throwsDown(TEXT.items.thing.torch));
  assert.deepEqual(g.levels[1].places[4].loose, [{ key: 'torch', x: h.x, y: h.y }]);
  // thrown past the hole, at the far wall, it flies over and lands short of it
  act(g, { type: 'menu', id: 'act' });
  choose(g, TEXT.items.item.throw);
  choose(g, TEXT.items.thing.dagger);
  act(g, { type: 'travel', x: 6, y: h.y });
  assert.deepEqual(currentRoom(g).loose.map((it) => [it.key, it.x, it.y]), [['dagger', 5, h.y]]);
  // and jumping down after it, you land on it and pick it up
  atHole(g);
  choose(g, TEXT.hole.jump);
  assert.ok(g.items.some((it) => it.key === 'torch'));
}));

test('the rope is large: with a weapon in your hands it stays down the hole; with a pack you take it', () => {
  const g = withRope(risen());
  atHole(g);
  choose(g, TEXT.hole.tie);
  g.items.push({ key: 'spear', at: 'hand', inHand: true });
  choose(g, TEXT.items.thing.rope);
  assert.ok(!g.items.some((it) => it.key === 'rope'));
  assert.equal(g.log.at(-1).text, TEXT.items.log.handsFull);
  assert.equal(currentRoom(g).hole.rope, 'down');
  const undo = wearing(g, 'pack', { pack: 1, straps: 1 });
  choose(g, TEXT.items.thing.rope);
  assert.equal(g.items.find((it) => it.key === 'rope')?.at, 'strap', 'on its strap: large (part 07 rule 11)');
  undo();
});

test('a thrown weapon may wear, by its kind, more often down a hole, and is never gone; nothing else wears', () => {
  const throwOnce = (seed, key, down, ruin = 0) => {
    const g = risen(seed);
    const h = holeAt();
    const it = ruin ? { key, ruin, at: 'hand', inHand: true } : { key, at: 'hand', inHand: true };
    g.items.push(it);
    [g.x, g.y] = down ? [h.out.x - 1, h.out.y] : [1, 3];
    act(g, { type: 'menu', id: 'act' });
    choose(g, TEXT.items.item.throw);
    choose(g, nameOf(it));
    act(g, { type: 'travel', x: down ? h.x : 5, y: down ? h.y : 3 });
    const landed = [...(currentRoom(g).loose ?? []), ...(g.levels[1].places[4].loose ?? [])];
    assert.equal(landed.length, 1, `${seed}: never gone`);
    return { g, ruin: landed[0].ruin ?? 0 };
  };
  const said = (g, key) => g.log.some((l) => ['fair', 'poor'].some((w) => l.text === TEXT.items.log.wears(TEXT.items.thing[key], TEXT.items.condition[w])));
  const count = (key, down) => {
    let one = 0;
    let two = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const { g, ruin } = throwOnce(seed, key, down);
      if (ruin === 1) one++;
      if (ruin === 2) two++;
      // seen to land, it is said; down the hole, you find out when you get there
      assert.equal(said(g, key), !!ruin && !down, `${seed}: said`);
    }
    return { worn: (one + two) / 200, two: two / 200 };
  };
  const spear = count('spear', false);
  const torch = count('torch', false);
  const spearDown = count('spear', true);
  assert.ok(Math.abs(spear.worn - KINDS.items.spear.thrown) < 0.07, `spear ${spear.worn}`);
  assert.ok(torch.worn > spear.worn - 0.05, `torch ${torch.worn}`);
  assert.ok(spearDown.worn > spear.worn + 0.1, `down a hole ${spearDown.worn}`);
  assert.ok(spearDown.two > 0 && spearDown.two < spearDown.worn / 2, `two steps, now and then ${spearDown.two}`);
  assert.equal(count('worms', false).worn, 0, 'not a weapon');
  // broken stays broken, and the log says it is when you see it break
  for (let seed = 1; seed <= 40; seed++) assert.equal(throwOnce(seed, 'spear', true, 3).ruin, 3);
  const broke = Array.from({ length: 200 }, (_, k) => throwOnce(k + 1, 'spear', false, 2)).filter((r) => r.ruin === 3);
  assert.ok(broke.length > 0);
  assert.ok(broke.every((r) => r.g.log.some((l) => l.text === TEXT.items.log.breaks(TEXT.items.thing.spear, TEXT.items.condition.broken))));
  // it does less as it wears, and broken no more than your bare hands
  const g = risen();
  const blows = [0, 1, 2, 3].map((ruin) => {
    g.items = [{ key: 'spear', ruin, at: 'hand', inHand: true }];
    return playerDamage(g);
  });
  assert.ok(blows.every((b, i) => !i || b <= blows[i - 1]) && blows[0] > blows[1] && blows[2] > blows[3], `${blows}`);
  g.items = [];
  assert.equal(blows[3], playerDamage(g), 'bare hands');
  // its name never says how it is; its page does, after what it is
  assert.equal(nameOf({ key: 'spear', ruin: 2 }), TEXT.items.thing.spear);
  assert.equal(nameOf({ key: 'spear' }), TEXT.items.thing.spear);
  g.items = [{ key: 'spear', ruin: 2, at: 'hand', inHand: true }];
  act(g, { type: 'menu', id: 'inv' });
  choose(g, nameOf(g.items[0]));
  const lines = view(g).event.lines.map((l) => l.text);
  assert.deepEqual(lines.slice(-2), [TEXT.items.slot.spear, TEXT.items.inCondition(TEXT.items.condition.poor)]);
});

// Part 08 F9: the built afflictions are injuries now, on a leg (70 in a hundred) or an arm; the
// built names stay for what a fall makes (F4).
test('jumping down the hole: a sprain or a broken bone, now and then; they slow you, carry on past death, and heal', () => {
  let sprains = 0;
  let broken = 0;
  let found = null;
  for (let seed = 1; seed <= 200; seed++) {
    const g = risen(seed);
    atHole(g);
    choose(g, TEXT.hole.jump);
    assert.equal(g.depth, 1);
    const grades = Object.values(g.body.injuries).filter((i) => i.kind === 'blunt').map((i) => i.grade);
    if (grades.includes('plain')) sprains++;
    if (grades.includes('heavy')) broken++;
    if (!found && g.body.injuries.leg?.name === 'broken') found = g;
  }
  assert.ok(Math.abs(sprains / 200 - CONFIG.body.fall.sprain) < 0.1, `sprains ${sprains}`);
  assert.ok(Math.abs(broken / 200 - CONFIG.body.fall.broken) < 0.06, `broken ${broken}`);
  const g = found;
  assert.equal(g.log.some((l) => l.text === TEXT.body.affliction.gotBroken), true);
  // on the psyche, under hp, by its built name
  act(g, { type: 'menu', id: 'psy' });
  assert.ok(view(g).event.lines.some((l) => l.text === TEXT.body.affliction.broken));
  act(g, { type: 'back' });
  // a broken leg: a step takes three turns (part 08 F5)
  const room = currentRoom(g);
  const open = ['n', 'e', 's', 'w'].find((dir) => {
    const [dx, dy] = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] }[dir];
    return ['floor', 'grass'].includes(room.t[(g.y + dy) * Math.sqrt(room.t.length) + g.x + dx]);
  });
  const turn = g.turn;
  act(g, { type: 'move', dir: open });
  assert.equal(g.turn, turn + CONFIG.body.injury.hurts.leg.heavy.step);
  // dying keeps it ("afflictions carry on past death")
  const size = Math.sqrt(room.t.length);
  const spot = room.t.findIndex((c, i) => c === 'floor' && i !== g.y * size + g.x);
  putToad(g, spot % size, Math.floor(spot / size));
  g.hp = 0;
  act(g, { type: 'wait' });
  assert.equal(g.depth, 0, 'woke on the bed');
  assert.equal(g.body.injuries.leg?.name, 'broken');
  // it heals in time, while you are fed
  for (let k = 0; k < 2000 && g.body.injuries.leg?.name === 'broken'; k++) (g.body.belly = 1), act(g, { type: 'wait' }), view(g).event && act(g, { type: 'back' });
  assert.notEqual(g.body.injuries.leg?.name, 'broken');
  assert.ok(g.log.some((l) => l.text === TEXT.body.affliction.heals(TEXT.body.affliction.broken)));
});

test('a thing you walk into titles its page in lower case; the inventory says where each thing is', () => {
  const g = risen();
  const room = currentRoom(g);
  fxOf(room, 'closet').items = [];
  const top = () => view(g).event.lines[0];
  const into = ([x, y], dir) => {
    [g.x, g.y] = [x, y];
    act(g, { type: 'move', dir });
  };
  for (const [what, from, dir] of [
    ['chest', [TOP_FLOOR.chest.x - 1, TOP_FLOOR.chest.y], 'e'],
    ['closet', [TOP_FLOOR.closet.x, TOP_FLOOR.closet.y + 1], 'n'],
    ['hole', [TOP_FLOOR.hole.out.x, TOP_FLOOR.hole.out.y], 'e'],
  ]) {
    into(from, dir);
    assert.deepEqual([top().text, top().title, top().passage], [what, true, 0]);
    act(g, { type: 'back' });
  }
  // the inventory: each thing and where it is, in brackets on the screen
  g.items.push({ key: 'sneakers', at: 'worn', inHand: false }, { key: 'pants', at: 'worn', inHand: false },
    { key: 'belt', at: 'worn', inHand: false }, { key: 'dagger', at: 'hand', inHand: true },
    { key: 'torch', at: 'holster', inHand: false }, { key: 'key', at: 'pocket', inHand: false });
  act(g, { type: 'menu', id: 'inv' });
  assert.equal(top().title, undefined, 'a submenu has its own title, as before');
  assert.deepEqual(view(g).event.options.filter((o) => o.kind === 'item').map((o) => [o.label, o.place]), [
    ['sneakers', 'worn'], ['pants', 'worn'], ['belt + holster', 'worn'],
    [TEXT.items.thing.dagger, 'in hand'], [TEXT.items.thing.torch, 'in holster'], [TEXT.items.thing.key, 'in pocket'],
  ]);
});

test('sneakers do not soften a fall (December 3): the same landing, shod or not', () => {
  for (let seed = 1; seed <= 120; seed++) {
    const was = {};
    for (const way of ['bare', 'shod']) {
      const g = risen(seed);
      if (way === 'shod') g.items.push({ key: 'sneakers', at: 'worn', inHand: false });
      atHole(g);
      choose(g, TEXT.hole.jump);
      was[way] = Object.entries(g.body.injuries).filter(([, i]) => i.name !== 'feet').map(([p, i]) => `${p}:${i.grade}`).join();
    }
    assert.equal(was.shod, was.bare);
  }
});

// December 3: "sneakers don't help you with jumps but protect from foot injuries - none of this
// is listed though, your feet will just start to bleed and stuff without them".
test('with nothing on your feet, bare ground may cut them; never in sneakers, on grass or on the tiles', () => {
  // back and forth over two squares of one ground, in a cave room or the top room
  const walk = (seed, shod, ground) => {
    const g = risen(seed);
    if (shod) g.items.push({ key: 'sneakers', at: 'worn', inHand: false });
    if (ground !== 'tiles') {
      atHole(g);
      choose(g, TEXT.hole.jump);
      g.body.injuries = {};
    }
    const room = currentRoom(g);
    const size = Math.sqrt(room.t.length);
    for (let y = 1; y < size - 1; y++) for (let x = 1; x < size - 2; x++) {
      const cell = ground === 'grass' ? 'grass' : 'floor';
      if (room.t[y * size + x] !== 'wall' && room.t[y * size + x + 1] !== 'wall' && ground !== 'tiles') {
        room.t[y * size + x] = cell;
        room.t[y * size + x + 1] = cell;
        [g.x, g.y] = [x, y];
        y = size;
        break;
      }
    }
    if (ground === 'tiles') [g.x, g.y] = [2, 3];
    room.animals = [];
    const from = g.x;
    let steps = 0;
    for (; steps < 400 && !Object.keys(g.body.injuries).length; steps++) act(g, { type: 'move', dir: g.x === from ? 'e' : 'w' });
    return { g, steps, cut: g.body.injuries.leg?.name === 'feet' };
  };
  let cuts = 0;
  let steps = 0;
  let found = null;
  for (let seed = 1; seed <= 30; seed++) {
    const bare = walk(seed, false, 'dirt');
    if (bare.cut) cuts++;
    steps += bare.steps;
    found ??= bare.cut ? bare.g : null;
    assert.equal(walk(seed, true, 'dirt').cut, false, 'never in sneakers');
  }
  assert.ok(Math.abs(cuts / steps - CONFIG.body.feet.cut) < 0.006, `${cuts} cuts in ${steps} steps`);
  assert.equal(walk(3, false, 'grass').cut, false, 'never on grass');
  assert.equal(walk(3, false, 'tiles').cut, false, 'never on the top room’s tiles');
  // the log says so, in his words; it is under hp on the psyche, slows you now and then, and heals
  const g = found;
  assert.equal(g.log.filter((l) => l.text === TEXT.body.affliction.gotFeet).length, 1);
  act(g, { type: 'menu', id: 'psy' });
  assert.ok(view(g).event.lines.some((l) => l.text === TEXT.body.affliction.feet));
  act(g, { type: 'back' });
  const turn = g.turn;
  g.items.push({ key: 'sneakers', at: 'worn', inHand: false }); // no new cut while it heals
  // a slight leg injury: one step in three takes two turns (part 08 F5)
  const dir = g.x > 1 && currentRoom(g).t[g.y * 7 + g.x - 1] === 'floor' ? 'w' : 'e';
  for (const d of [dir, dir === 'w' ? 'e' : 'w', dir]) act(g, { type: 'move', dir: d });
  assert.equal(g.turn, turn + 4);
  for (let k = 0; k < CONFIG.body.injury.lasts.slight && g.body.injuries.leg; k++) act(g, { type: 'wait' });
  assert.equal(g.body.injuries.leg, undefined);
  assert.ok(g.log.some((l) => l.text === TEXT.body.affliction.healsFeet));
});

// December 3: "torch - a stick bound with oily rags at the end [half-gone/almost used up]".
test('a lit torch burns down: half-gone, almost used up, then out, and not lit again', () => {
  const g = risen();
  g.items.push({ key: 'torch', at: 'hand', inHand: true });
  const page = () => {
    act(g, { type: 'menu', id: 'inv' });
    choose(g, TEXT.items.thing.torch);
    const lines = view(g).event.lines.map((l) => l.text);
    act(g, { type: 'back' });
    act(g, { type: 'back' });
    // what it is, then the condition it is in
    assert.equal(lines.at(-1), TEXT.items.inCondition(TEXT.items.condition.good));
    return lines.at(-2);
  };
  const torch = g.items[0];
  assert.equal(page(), TEXT.items.slot.torch);
  // unlit, it does not burn
  for (let k = 0; k < 20; k++) act(g, { type: 'wait' });
  assert.equal(torch.burnt ?? 0, 0);
  torch.lit = true;
  const burn = (to) => { while ((torch.burnt ?? 0) < to && torch.lit) act(g, { type: 'wait' }); };
  burn(CONFIG.items.torch.burns / 2 - 1);
  assert.equal(page(), TEXT.items.slot.torch, 'more than half left: nothing added');
  burn(CONFIG.items.torch.burns / 2);
  assert.equal(page(), `${TEXT.items.slot.torch}. ${TEXT.items.burn.half}`);
  burn(CONFIG.items.torch.burns - Math.round(CONFIG.items.torch.burns * CONFIG.items.torch.low));
  assert.equal(page(), `${TEXT.items.slot.torch}. ${TEXT.items.burn.low}`);
  burn(CONFIG.items.torch.burns);
  assert.equal(torch.lit, undefined, 'out');
  assert.equal(g.log.at(-1).text, TEXT.items.log.torchOut);
  assert.equal(page(), `${TEXT.items.slot.torch}. ${TEXT.items.burn.out}`);
  // beside a lantern, nothing to light: it is used up
  const room = currentRoom(g);
  room.lanterns = [{ x: g.x, y: g.y - 1 }];
  assert.equal(view(g).abilities?.some((a) => a.id === 'light') ?? false, false);
});

// December 3: "we are going to remove inspect option for items, they automatically get inspected
// but further details can be seen like this", "> inspect the stains"; "the shirt is a
// non-generic one"; "rope - x yards". (Its memory went with the story layer, December 6: the
// stains are a detail, and wake nothing.)
test('the stained shirt: what it is at once; its stains a choice, which say what they are and wake nothing', () => {
  const g = risen();
  g.items.push({ key: 'stainedShirt', at: 'worn', inHand: false }, { key: 'rope', at: 'hand', inHand: true });
  act(g, { type: 'menu', id: 'inv' });
  act(g, { type: 'choose', index: 0 });
  const lines = () => view(g).event.lines.map((l) => l.text);
  const shirt = [TEXT.items.thing.stainedShirt, TEXT.menu.at.worn, TEXT.items.slot.stainedShirt, TEXT.items.inCondition(TEXT.items.condition.good)];
  assert.deepEqual(lines(), shirt);
  assert.deepEqual(labels(g), [TEXT.items.detail.stains.ask, TEXT.items.item.drop, TEXT.menu.back], 'the rope in your hands: nowhere to take it off into');
  choose(g, TEXT.items.detail.stains.ask);
  assert.deepEqual(lines(), [...shirt, TEXT.items.detail.stains.says]);
  assert.ok(!view(g).event.lines.some((l) => l.link), 'no link: nothing to wake');
  assert.deepEqual(labels(g), [TEXT.items.item.drop, TEXT.menu.back], 'looked at: the choice is gone while you are here');
  // there again when you come back
  act(g, { type: 'back' });
  act(g, { type: 'choose', index: 0 });
  assert.deepEqual(lines(), shirt);
  choose(g, TEXT.items.detail.stains.ask);
  assert.deepEqual(lines(), [...shirt, TEXT.items.detail.stains.says]);
  act(g, { type: 'back' });
  act(g, { type: 'back' });
  assert.equal(view(g).event, null);
  // the rope says its length
  act(g, { type: 'menu', id: 'inv' });
  act(g, { type: 'choose', index: 1 });
  assert.equal(lines().at(-2), `${CONFIG.items.rope.yards} yards`, 'then its condition (part 07: rope wears)');
  // the generic shirts have no stains
  for (let k = 0; k < 3; k++) act(g, { type: 'back' });
  assert.equal(view(g).event, null);
  g.items = [{ key: 'shirt', pockets: 1, at: 'worn', inHand: false }];
  act(g, { type: 'menu', id: 'inv' });
  act(g, { type: 'choose', index: 0 });
  assert.deepEqual(labels(g), [TEXT.items.item.takeOff, TEXT.items.item.drop, TEXT.menu.back]);
});

test('the top room’s tiles and walls vary by turning and flipping, never inverted, his pixels only, the same each time', async () => {
  const { tileWay, tileGrid, wallLine, terrainMask } = await import('../esoteric/terrain.js');
  const ways = [];
  for (let y = 0; y < 12; y++) for (let x = 0; x < 12; x++) ways.push(tileWay(x, y, 0x5eed + (x > 6 ? 1 : 0)));
  // every tile plain: whole, in the middle, lying one of the eight ways a square can, no more
  assert.ok(ways.every((w) => Object.keys(w).join() === 'turned,a'));
  assert.equal(new Set(ways.map((w) => JSON.stringify(w))).size, 8, 'eight ways');
  assert.deepEqual(tileWay(2, 3, 0x5eed), tileWay(2, 3, 0x5eed), 'the same square always lies the same way');
  // As drawn, his square is his square; every way, the same ink, never inverted.
  const drawn = tileGrid({ turned: false, a: 0 });
  assert.equal(drawn.length, 54);
  assert.equal(drawn[0].length, 51);
  const ink = (g) => g.flat().filter(Boolean).length;
  for (const w of ways) assert.equal(ink(tileGrid(w)), ink(drawn));
  // Walls: strokes chosen afresh, never overlapping, the gaps between 12 and 24.
  const line = wallLine(0, true);
  assert.deepEqual(line, wallLine(0, true));
  for (let i = 1; i < line.length; i++) {
    const gap = line[i].start - (line[i - 1].start + line[i - 1].len);
    assert.ok(gap >= 12 && gap <= 24, `gap ${gap}`);
  }
  const all = [0, 1, 2, 3, 4, 5, 6].flatMap((n) => [...wallLine(n, true), ...wallLine(n, false)]);
  for (const k of ['along', 'across']) assert.ok(all.some((s) => s[k]) && all.some((s) => !s[k]), k);
  assert.ok(all.every((s) => !('inverted' in s)), 'no stroke inverted');
  assert.ok(new Set(all.map((s) => s.src)).size === 2, 'both his strokes');
  assert.ok(all.some((s) => s.len < 119), 'some only a length of one');
  assert.equal(terrainMask('floor', 2, 2, null, 7, 0, 'tiled'), terrainMask('floor', 2, 2, null, 7, 0, 'tiled'));
});

test('a wall’s corner is a portion of the wall, never stretched: the same pixels a whole length has there', async () => {
  // "for corners make sure that when you use half you're not stretching but just taking a
  // portion of the image I gave you" (November 29)
  const { wallGrid } = await import('../esoteric/terrain.js');
  const [N, E, S, W] = [1, 2, 4, 8];
  const half = 48;
  for (const [x, y, edges] of [[0, 0, S | E], [6, 0, S | W], [0, 6, N | E], [6, 6, N | W]]) {
    const corner = wallGrid(x, y, edges);
    const upright = wallGrid(x, y, N | S);
    const across = wallGrid(x, y, E | W);
    const rows = edges & S ? [half, 96] : [0, half];
    const cols = edges & E ? [half, 96] : [0, half];
    for (let r = 0; r < 96; r++) for (let c = 0; c < 96; c++) {
      const fromUpright = r >= rows[0] && r < rows[1] && upright[r][c];
      const fromAcross = c >= cols[0] && c < cols[1] && across[r][c];
      assert.equal(corner[r][c], fromUpright || fromAcross, `corner ${x},${y} at ${c},${r}`);
    }
    assert.ok(corner.flat().some(Boolean), 'the corner has ink');
  }
});

test('the top room’s wall is drawn along the edge of its floor, in to the ring of your sign, its furniture in the middle of its squares; the caves’ walls and the grid are as they were', async () => {
  // "I think the walls should be pushed in so the things near the edge are actually near the
  // edge"; "in general the walls might be pushed in even further, maybe close to where the @
  // symbol is if its near them", "where the border of the @ symbol is at least"; then "go back
  // to original grid size, with walls shrunk smaller (leaving larger borders on the side and the
  // walls being pushed out to what they were before with the cave", "grid should be the same
  // size between straight wall and cave" (December 3)
  const { wallGrid, facedWallGrid, wallFaces, terrainMask, WALL_WIDE, WALL_IN } = await import('../esoteric/terrain.js');
  const { inkGrid } = await import('../esoteric/pixels.js');
  const [N, E, S, W] = [1, 2, 4, 8];
  const span = (grid) => {
    const rows = grid.map((row) => row.some(Boolean));
    const cols = grid[0].map((_, c) => grid.some((row) => row[c]));
    return { top: rows.indexOf(true), bottom: rows.lastIndexOf(true), left: cols.indexOf(true), right: cols.lastIndexOf(true) };
  };
  const ink = (grid) => grid.flat().filter(Boolean).length;
  assert.equal(WALL_WIDE, 2);
  const plain = Array.from({ length: 49 }, (_, i) => ({ t: i % 7 === 0 || i % 7 === 6 || i < 7 || i >= 42 ? 'wall' : 'floor' }));
  // which sides of a wall face open ground; a corner of the top room faces none, and draws nothing
  assert.equal(wallFaces(0, 3, plain, 7), E);
  assert.equal(wallFaces(3, 0, plain, 7), S);
  assert.equal(wallFaces(6, 3, plain, 7), W);
  assert.equal(wallFaces(3, 6, plain, 7), N);
  assert.equal(wallFaces(0, 0, plain, 7), 0);
  assert.equal(terrainMask('wall', 0, 0, plain, 7, 0, 'tiled'), null);

  // the caves: as they were, each wall through the middle of its own square, a square of 32,
  // its ink from 5 to 26 across it, with its bend at each corner
  for (let key = 0; key < 400; key += 7) {
    for (let k = 1; k < 6; k++) {
      const top = inkGrid(terrainMask('wall', k, 0, plain, 7, key));
      const left = inkGrid(terrainMask('wall', 0, k, plain, 7, key));
      assert.equal(top.length, 32);
      assert.ok(span(top).top >= 5 && span(top).bottom <= 26, `top wall ${k}, room ${key}`);
      assert.ok(span(left).left >= 5 && span(left).right <= 26, `left wall ${k}, room ${key}`);
    }
  }
  assert.ok(ink(inkGrid(terrainMask('wall', 0, 0, plain, 7, 0))) > 0, 'a cave’s corner is drawn');
  const cave = { size: 7, key: 0, style: null, cells: plain.map((c) => ({ ...c, state: 'visible' })) };
  assert.equal(paintEsoteric(cave.cells[3], 3, 0, cave).wide, undefined);
  assert.equal(paintEsoteric(cave.cells[3], 3, 0, cave).shiftY, undefined);

  // the top room: his line along each face, just outside the open square ("let's push out the
  // walls a little bit more for the chamber"), the same strokes it has there, never stretched.
  // On a square twice the wall's, 192 of his pixels, its own from 48.
  assert.equal(WALL_IN, -21);
  const left = facedWallGrid(0, 3, plain, 7);
  const his = wallGrid(1, 3, N | S); // the line that lies along the edge between columns 0 and 1
  assert.equal(left.length, 192);
  for (let r = 0; r < 96; r++) for (let c = -1; c < 19; c++) assert.equal(left[48 + r][48 + 96 + WALL_IN + c], his[r][39 + c], `left wall at ${c},${r}`);
  assert.equal(ink(left), ink(his));
  // as shown: in the wall's own square (16 to 47 of its drawing's 64), a pixel clear of the floor
  const shownLeft = span(inkGrid(terrainMask('wall', 0, 3, plain, 7, 0, 'tiled')));
  assert.ok(shownLeft.left >= 48 - 8 && shownLeft.right <= 47, 'by the floor’s edge, outside it');
  const shownRight = span(inkGrid(terrainMask('wall', 6, 3, plain, 7, 0, 'tiled')));
  assert.ok(shownRight.left >= 16 && shownRight.right <= 16 + 7);
  // at a corner each line runs on to where the two meet, 12 of his pixels past the squares' corner
  const [topWall, sideWall] = [facedWallGrid(1, 0, plain, 7), facedWallGrid(0, 1, plain, 7)];
  // (his line has gaps of its own, so it may begin a little after)
  assert.ok(span(topWall).left >= 48 - 12);
  assert.ok(span(sideWall).top >= 48 - 12);
  assert.ok(span(facedWallGrid(5, 0, plain, 7)).right <= 48 + 96 + 12 - 1);
  const between = facedWallGrid(3, 0, plain, 7);
  const hisTop = wallGrid(3, 1, E | W); // the line along the edge between rows 0 and 1
  for (let r = -1; r < 19; r++) for (let c = 0; c < 96; c++) assert.equal(between[48 + 96 + WALL_IN + r][48 + c], hisTop[39 + r][c], `top wall at ${c},${r}`);
  for (let r = -1; r < 19; r++) for (let c = 0; c < 96; c++) assert.equal(topWall[48 + 96 + WALL_IN + r][48 + c], wallGrid(1, 1, E | W)[39 + r][c], `top wall by the corner at ${c},${r}`);
  // past the corner it is the same line still: the strokes it has before column 1
  const before = wallGrid(0, 1, E | W);
  for (let r = -1; r < 19; r++) for (let c = -12; c < 0; c++) assert.equal(topWall[48 + 96 + WALL_IN + r][48 + c], before[39 + r][96 + c], `top wall past the corner at ${c},${r}`);

  // "for the chamber move the furniture into the center, nothing else needs to change"
  // (December 4, in place of December 3's "push the furniture back"): the chest, the closet and
  // the bed are drawn in the middle of their squares, against a wall or not, as you are
  const g = risen(5);
  const room = currentRoom(g);
  setFurniture(room, { chest: { x: 3, y: 1 }, closet: { x: 5, y: 3 } });
  const v = view(g);
  const env = { size: 7, key: v.room.key, style: v.room.style, cells: v.cells };
  const drawn = (x, y) => paintEsoteric(v.cells[y * 7 + x], x, y, env);
  assert.equal(fxOf(room, 'chest').back, 'n');
  assert.equal(fxOf(room, 'closet').back, 'e');
  for (const [x, y, what] of [[3, 1, 'the chest'], [5, 3, 'the closet'], [TOP_FLOOR.bed.x, TOP_FLOOR.bed.y, 'the bed'], [g.x, g.y, 'you']]) {
    const paint = drawn(x, y);
    assert.ok(paint.mask, what);
    assert.equal(paint.shiftX, undefined, `${what}: in the middle across`);
    assert.equal(paint.shiftY, undefined, `${what}: in the middle down`);
  }
  // in the caves nothing is moved: you in a doorway, and the stairs, are in the middle of their squares
  const doorway = plain.map((c) => ({ ...c, state: 'visible' }));
  doorway[3 * 7 + 0] = { t: 'door', state: 'visible', thing: { kind: 'player' } };
  doorway[0 * 7 + 4] = { t: 'stairs', state: 'visible' };
  const below = { size: 7, key: 0, style: null, cells: doorway };
  assert.equal(paintEsoteric(doorway[3 * 7 + 0], 0, 3, below).shiftX, undefined);
  assert.equal(paintEsoteric(doorway[0 * 7 + 4], 4, 0, below).shiftY, undefined);
});

test('the top room is shown three of his pixels to one, one bit, a square 32 across as the caves’ are', async () => {
  // "make things more low res in the chamber matching the style better", "don't redo my art to
  // any substantive degree, but just change the resolution and such", "make the liner thicker",
  // "keep the images 1 bit or close to that, no blurring" (November 29)
  const { COARSE, coarsen, changed, inkRows } = await import('../esoteric/coarse.js');
  const { drawnItems, shownDrawing, itemMask } = await import('../esoteric/symbols.js');
  const { wallGrid, shownWall, tileGrid, shownTile, tileWay, terrainMask } = await import('../esoteric/terrain.js');
  assert.equal(COARSE, 3);
  const [N, E, S, W] = [1, 2, 4, 8];
  const ink = (g) => g.flat().filter(Boolean).length;

  // every drawing of the room is on a square of 32, as the caves' walls and dots are
  const cells = Array.from({ length: 49 }, (_, i) => ({ t: i % 7 === 0 || i % 7 === 6 || i < 7 || i >= 42 ? 'wall' : 'floor' }));
  const masks = [
    terrainMask('floor', 2, 2, cells, 7, 0, 'tiled'),
    symbolMask('bed'), symbolMask('chest'), holeMask(),
    ...Object.keys(drawnItems).map((key) => itemMask(key)),
  ];
  for (const mask of masks) assert.match(decodeURIComponent(mask), /viewBox="0 0 32 32"/);
  assert.match(decodeURIComponent(terrainMask('floor', 2, 2, cells, 7, 0)), /viewBox="0 0 32 32"/);
  assert.match(decodeURIComponent(terrainMask('wall', 3, 0, cells, 7, 0)), /viewBox="0 0 32 32"/);
  // the top room's wall is on a square twice its own, at the same 32 to a square (December 3)
  for (const mask of [terrainMask('wall', 3, 0, cells, 7, 0, 'tiled'), terrainMask('wall', 0, 3, cells, 7, 0, 'tiled')]) {
    assert.match(decodeURIComponent(mask), /viewBox="0 0 64 64"/);
  }

  // a wall: a pixel is ink exactly where at least two of his nine under it are, so nothing is
  // drawn that he didn't draw, and nothing is grey
  for (const [x, y, edges] of [[3, 0, E | W], [0, 3, N | S], [0, 0, S | E], [6, 6, N | W]]) {
    const his = wallGrid(x, y, edges);
    const shown = shownWall(x, y, edges);
    assert.equal(shown.length, 32);
    assert.equal(shown[0].length, 32);
    for (let r = 0; r < 32; r++) for (let c = 0; c < 32; c++) {
      let under = 0;
      for (let dy = 0; dy < 3; dy++) for (let dx = 0; dx < 3; dx++) if (his[r * 3 + dy][c * 3 + dx]) under++;
      assert.equal(shown[r][c], under >= 2, `wall ${x},${y} at ${c},${r}`);
    }
    assert.ok(ink(shown) > 0);
  }
  // a wall runs on from square to square: where his line crosses the edge, so does the coarse one
  const [left, right] = [shownWall(2, 0, E | W), shownWall(3, 0, E | W)];
  const [hisLeft, hisRight] = [wallGrid(2, 0, E | W), wallGrid(3, 0, E | W)];
  for (let r = 0; r < 32; r++) {
    const crosses = [0, 1, 2].filter((d) => hisLeft[r * 3 + d][95] && hisRight[r * 3 + d][0]).length;
    if (crosses >= 2) assert.ok(left[r][31] && right[r][0], `the line at row ${r} crosses`);
  }

  // a line of his one pixel wide is kept, and a pixel by itself is not
  const line = Array.from({ length: 9 }, () => [false, false, false, false, true, false, false, false, false]);
  assert.deepEqual(coarsen(line).map((row) => row.join()), Array(3).fill('false,true,false'));
  const speck = Array.from({ length: 9 }, (_, y) => Array.from({ length: 9 }, (_, x) => x === 4 && y === 4));
  assert.equal(ink(coarsen(speck)), 0);

  // each drawing that stands by itself: the coarse pixels laid, of their nine ways, the way
  // that changes his drawing least
  for (const [name, rows] of [...Object.entries(drawn), ['hole', HOLE], ...Object.entries(drawnItems)]) {
    const his = inkRows(rows.trim());
    let best = null;
    for (let dy = 0; dy < 3; dy++) for (let dx = 0; dx < 3; dx++) {
      const coarse = coarsen(his, 3, dx, dy);
      const off = changed(his, coarse, 3, dx, dy);
      if (!best || off < best.off) best = { coarse, off };
    }
    const shown = shownDrawing(rows);
    assert.equal(ink(shown), ink(best.coarse), name);
    assert.ok(shown[0].some(Boolean) && shown.at(-1).some(Boolean), `${name}: no empty edge`);
    assert.ok(shown.length <= 32 && shown[0].length <= 32, `${name} fits its square`);
    // a third the size each way: never more coarse pixels than his reach, laid any way, and
    // never fewer than his less a line at each edge
    for (const [got, was] of [[shown[0].length, his[0].length], [shown.length, his.length]]) {
      assert.ok(got <= Math.ceil((was + 2) / 3) && got >= Math.floor(was / 3) - 1, `${name}: ${was} to ${got}`);
    }
  }

  // the tile: his square of 51 by 54, a quarter the size, comes to 5 by 5; one coarse square,
  // turned and flipped, so every way has the same ink
  const tile = shownTile({ turned: false, a: 0 });
  assert.deepEqual([tile[0].length, tile.length], [5, 5]);
  const his = tileGrid({ turned: false, a: 0 });
  for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) {
    let under = 0;
    for (let y = r * 12 - 3; y < r * 12 + 9; y++) for (let x = c * 12 - 4; x < c * 12 + 8; x++) if (his[y]?.[x]) under++;
    assert.equal(tile[r][c], under >= 8, `tile at ${c},${r}`);
  }
  assert.ok(!tile[2][2] && !tile[1][1] && !tile[3][3], 'open in the middle, as his square is');
  for (let y = 0; y < 7; y++) for (let x = 0; x < 7; x++) {
    const way = tileWay(x, y, 0x5eed);
    assert.equal(ink(shownTile(way)), ink(tile));
  }
});

test('a page whose only choice is back or continue shows none, and a press takes it', () => {
  const g = risen();
  // "on all screens where this back or continue are the only options they should just be blank
  // on the bottom and you click out of them" (December 3)
  // (the sense page, and the page of all the attributes, December 4)
  act(g, { type: 'ability', id: 'sense' });
  assert.deepEqual(labels(g), [TEXT.menu.back]);
  assert.equal(view(g).event.out, true);
  act(g, { type: 'choose', index: 0 });
  assert.equal(view(g).event, null);
  // the attributes are the one page that keeps its back, alone, in its strip at the bottom
  // ("with small porion at the bottom for back", December 4)
  act(g, { type: 'menu', id: 'psy' });
  assert.deepEqual(labels(g), [TEXT.menu.back]);
  assert.equal(view(g).event.out, false, 'the attributes show their back');
  act(g, { type: 'choose', index: 0 });
  assert.equal(view(g).event, null);
  // the page of all of them, under the attributes' more, has only back: none shown
  act(g, { type: 'observe', x: g.x, y: g.y });
  act(g, { type: 'menu', id: 'psy' });
  act(g, { type: 'choose', index: 0 });
  assert.equal(view(g).event.id, 'stats');
  assert.deepEqual(labels(g), [TEXT.menu.back]);
  assert.equal(view(g).event.out, true);
  act(g, { type: 'choose', index: 0 });
  assert.equal(view(g).event.id, 'psyche');
  act(g, { type: 'back' });
  // with more to choose, the choices are shown
  g.items.push({ key: 'dagger', at: 'hand', inHand: true });
  act(g, { type: 'menu', id: 'inv' });
  assert.equal(view(g).event.out, false);
  act(g, { type: 'back' });
  atHole(g);
  assert.equal(view(g).event.out, false);
});
