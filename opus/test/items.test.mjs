// Items, as he set them out on December 4: generic and not; the condition a thing is in, good,
// fair, poor, then broken, or ruined if it is clothing; clothing worn or not; clothing dropped
// in piles, anything else on a square of its own; and what lies on the ground drawn by its
// kind: a weapon his up arrow, armor "[", clothing "c".

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, act, view, currentRoom, nameOf } from '../src/game.js';
import { variation } from '../src/sys/items/api.js';
import { TOP_FLOOR, fxOf, putToad, bareLevelOne } from './helpers.mjs';
import { makeRng } from '../src/rng.js';
import { paintEsoteric } from '../esoteric/edition.js';
import { CONFIG } from '../src/config.js';
import { TEXT } from '../src/text.js';
import { KINDS } from '../src/core/hooks.js';

// A game in bed at the top, risen, the chest and the closet by the top wall, where the chamber's
// file has them.
function risen(seed = 7) {
  const g = newGame({ seed, edition: 'esoteric', opening: true });
  for (let k = 0; k < 4; k++) act(g, { type: 'next' });
  act(g, { type: 'choose', index: 0 }); // rise from your bed
  act(g, { type: 'choose', index: 0 }); // rise!
  assert.equal(view(g).event, null);
  return bareLevelOne(g); // level 1 below as these tests were written on: the toad alone, nothing where you land
}
const labels = (g) => view(g).event.options.map((o) => o.label);
const choose = (g, label) => {
  const k = labels(g).indexOf(label);
  assert.notEqual(k, -1, `choice there: ${label}`);
  return act(g, { type: 'choose', index: k });
};
// The page of thing i you carry: its lines, and the page left open.
const page = (g, i) => {
  if (view(g).event) for (let k = 0; k < 4 && view(g).event; k++) act(g, { type: 'back' });
  act(g, { type: 'menu', id: 'inv' });
  act(g, { type: 'choose', index: i });
  return view(g).event.lines.map((l) => l.text);
};
const listed = (g) => {
  if (view(g).event) for (let k = 0; k < 4 && view(g).event; k++) act(g, { type: 'back' });
  act(g, { type: 'menu', id: 'inv' });
  return view(g).event.options.filter((o) => o.kind === 'item').map((o) => (o.place ? `${o.label} [${o.place}]` : o.label));
};
const worn = (key, more = {}) => ({ key, ...more, at: 'worn', inHand: false });
const inHand = (key, more = {}) => ({ key, ...more, at: 'hand', inHand: true });
const lying = (g) => currentRoom(g).loose.map((it) => `${it.key}@${it.x},${it.y}`);
// what the map is given there, its look aside (its glyph is the kind's: items.kinds.test.mjs)
const thingAt = (g, x, y) => {
  const thing = view(g).cells[y * 7 + x].thing;
  if (!thing) return thing;
  const { layer, glyph, ...rest } = thing;
  return rest;
};
// No weapon wears when it is thrown while `fn` runs.
const unbreakable = (fn) => {
  const was = Object.fromEntries(Object.entries(KINDS.items).map(([k, row]) => [k, row.thrown]));
  for (const row of Object.values(KINDS.items)) row.thrown = 0;
  try {
    return fn();
  } finally {
    for (const [k, p] of Object.entries(was)) KINDS.items[k].thrown = p;
  }
};
// In the open middle of the top room, away from the hole.
const stand = (g, x = 4, y = 3) => {
  [g.x, g.y] = [x, y];
  act(g, { type: 'wait' });
  return g;
};
const drop = (g, i) => {
  page(g, i);
  choose(g, TEXT.items.item.drop);
};
const withWears = (over, fn) => {
  const was = CONFIG.items.wears;
  CONFIG.items.wears = { ...was, ...over };
  try {
    return fn();
  } finally {
    CONFIG.items.wears = was;
  }
};

test('every thing has a kind, and is generic or not; clothing has a place it is worn', () => {
  for (const key of Object.keys(TEXT.items.thing)) assert.ok(KINDS.items[key], `${key} is in KINDS.items`);
  for (const key of Object.keys(KINDS.items)) assert.ok(TEXT.items.thing[key], `${key} has a name`);
  const generic = Object.keys(KINDS.items).filter((k) => KINDS.items[k].generic);
  const own = Object.keys(KINDS.items).filter((k) => !KINDS.items[k].generic);
  assert.deepEqual(own.filter((k) => !KINDS.items[k].magic).sort(), ['key', 'stainedShirt'], 'his, the only one of each');
  assert.equal(own.filter((k) => KINDS.items[k].magic).length, 11, 'and the eleven magic weapons');
  assert.ok(['shirt', 'pants', 'dagger', 'spear', 'torch', 'rope'].every((k) => generic.includes(k)));
  const KIND = ['weapon', 'clothing', 'armor', 'pack', 'vessel', 'food', 'book', 'tool', 'light', 'battery', 'material', 'none'];
  for (const [key, it] of Object.entries(KINDS.items)) {
    assert.ok(KIND.includes(it.kind), key);
    if (['weapon', 'clothing', 'armor'].includes(it.kind)) assert.ok(it.wears, `${key}: weapons, armour and clothing have a condition`);
    if (it.kind !== 'clothing') continue;
    assert.ok(it.on, `${key}: where it is worn`);
    assert.ok(it.gives, `${key}: what it gives`);
    assert.equal(it.size, 'large', `${key}: carried in your hands when it is not on`);
  }
  // "shirts will be shirts, pants will be pants": a shirt is a shirt whatever its pockets
  assert.equal(nameOf({ key: 'shirt', pockets: 2, pocketSize: 'small' }), 'shirt');
  assert.equal(nameOf({ key: 'pants', pockets: 4 }), 'pants');
  assert.equal(TEXT.items.thing.pocketShirt, undefined);
});

test('the condition a thing is in: good, fair, poor on its page; broken, or ruined of clothing, in its brackets too', () => {
  const g = risen();
  const words = ['good', 'fair', 'poor'].map((w) => TEXT.items.inCondition(TEXT.items.condition[w]));
  assert.deepEqual(words, ['good condition', 'fair condition', 'poor condition']);
  // a weapon: its details, then its condition; nothing of it in its name or its brackets
  for (const ruin of [0, 1, 2]) {
    g.items = [inHand('dagger', ruin ? { ruin } : {})];
    assert.deepEqual(listed(g), ['dagger [in hand]']);
    assert.deepEqual(page(g, 0), ['dagger', 'in hand', TEXT.items.slot.dagger, words[ruin]]);
  }
  // "items become broken": "dagger [in hand, broken]"
  g.items = [inHand('dagger', { ruin: 3 })];
  assert.deepEqual(listed(g), ['dagger [in hand, broken]']);
  assert.deepEqual(page(g, 0), ['dagger', 'in hand', TEXT.items.slot.dagger, 'broken']);
  assert.equal(view(g).event.lines[1].bracket, true);
  // "clothes get ruined"
  g.items = [worn('shirt', { ruin: 3 }), worn('pants', { ruin: 1 })];
  assert.deepEqual(listed(g), ['shirt [worn, ruined]', 'pants [worn]']);
  assert.deepEqual(page(g, 0), ['shirt', 'worn', 'no pockets', 'ruined']);
  assert.deepEqual(page(g, 1), ['pants', 'worn', '3 pockets', 'fair condition']);
  // what does not wear has no condition
  g.items = [inHand('rope'), { key: 'key', at: 'kept', inHand: false }];
  assert.deepEqual(page(g, 0), ['rope', 'in hand', `${CONFIG.items.rope.yards} yards`, words[0]], 'the rope wears by climbs (part 07 rule 35)');
  assert.ok(!page(g, 1).some((l) => /condition|broken|ruined/.test(l)));
  // in a chest's list, broken says so; the rest are their names
  for (let k = 0; k < 4 && view(g).event; k++) act(g, { type: 'back' });
  fxOf(currentRoom(g), 'chest').items = [{ key: 'dagger', ruin: 3 }, { key: 'spear', ruin: 2 }];
  g.items = [];
  [g.x, g.y] = [TOP_FLOOR.chest.x, TOP_FLOOR.chest.y + 1];
  act(g, { type: 'move', dir: 'n' });
  assert.deepEqual(view(g).event.options.filter((o) => o.kind === 'item').map((o) => [o.label, o.place ?? null]),
    [['dagger', 'broken'], ['wooden spear', null]]);
});

test('a broken torch is not lit; ruined clothing gives nothing: no pockets, no holster', () => {
  const g = risen();
  const take = (key) => {
    fxOf(currentRoom(g), 'chest').items = [{ key }];
    [g.x, g.y] = [TOP_FLOOR.chest.x, TOP_FLOOR.chest.y + 1];
    act(g, { type: 'move', dir: 'n' });
    act(g, { type: 'choose', index: 0 });
    act(g, { type: 'back' });
    return g.items.find((it) => it.key === key)?.at;
  };
  g.items = [worn('pants')];
  assert.equal(take('key'), 'pocket');
  g.items = [worn('pants', { ruin: 2 })];
  assert.equal(take('key'), 'pocket', 'poor, its pockets still hold');
  g.items = [worn('pants', { ruin: 3 })];
  assert.equal(take('key'), 'hand', 'ruined, they hold nothing');
  g.items = [worn('belt'), inHand('spear')];
  assert.equal(take('dagger'), 'holster');
  g.items = [worn('belt', { ruin: 3 }), inHand('spear')];
  take('dagger');
  assert.deepEqual(g.items.map((it) => [it.key, it.at]), [['belt', 'worn'], ['dagger', 'hand']], 'no holster: the spear went in the chest');
  // a torch, beside a lantern
  const lantern = TOP_FLOOR.lanterns[0];
  g.items = [inHand('torch')];
  [g.x, g.y] = [lantern.x + 1, lantern.y];
  act(g, { type: 'wait' });
  const canLight = () => {
    act(g, { type: 'menu', id: 'act' });
    const there = labels(g).some((l) => l === TEXT.items.ability?.light || /light/.test(l));
    act(g, { type: 'back' });
    return there;
  };
  assert.equal(canLight(), true);
  g.items = [inHand('torch', { ruin: 3 })];
  assert.equal(canLight(), false);
});

test('clothing worn or not: one thing to each place; another is carried in your hands, put on, taken off', () => {
  const g = risen();
  const room = currentRoom(g);
  fxOf(room, 'closet').items = [{ key: 'stainedShirt', touched: true }, { key: 'shirt', pockets: 2 }, { key: 'pants' }];
  [g.x, g.y] = [TOP_FLOOR.closet.x, TOP_FLOOR.closet.y + 1];
  act(g, { type: 'move', dir: 'n' });
  // the first shirt goes on; the second, with a shirt on, into your hands; the pants on
  act(g, { type: 'choose', index: 0 });
  act(g, { type: 'choose', index: 0 });
  act(g, { type: 'choose', index: 0 });
  assert.deepEqual(g.items.map((it) => [it.key, it.at]), [['stainedShirt', 'worn'], ['shirt', 'hand'], ['pants', 'worn']]);
  assert.deepEqual(listed(g), ['shirt [worn]', 'shirt [in hand]', 'pants [worn]']);
  // the one in your hands: put on, thrown or put down; the one you had on comes off into them
  assert.deepEqual(page(g, 1), ['shirt', 'in hand', '2 pockets', 'good condition']);
  assert.deepEqual(labels(g), [TEXT.items.item.putOn, TEXT.items.item.throw, TEXT.items.item.drop, TEXT.menu.back]);
  const turn = g.turn;
  choose(g, TEXT.items.item.putOn);
  assert.equal(g.turn, turn, 'no turn, as equip takes none');
  assert.equal(g.log.at(-1).text, TEXT.items.log.putOn('shirt'));
  assert.deepEqual(g.items.map((it) => [it.key, it.at]), [['stainedShirt', 'hand'], ['shirt', 'worn'], ['pants', 'worn']]);
  assert.deepEqual(view(g).event.lines.map((l) => l.text).slice(0, 2), ['shirt', 'worn'], 'its page says so at once');
  // with your hands full there is nowhere to take a thing off into
  assert.deepEqual(labels(g), [TEXT.items.item.drop, TEXT.menu.back]);
  // put down what you hold, and it comes off into your hands
  drop(g, 0);
  assert.deepEqual(page(g, 0), ['shirt', 'worn', '2 pockets', 'good condition']);
  assert.deepEqual(labels(g), [TEXT.items.item.takeOff, TEXT.items.item.drop, TEXT.menu.back]);
  choose(g, TEXT.items.item.takeOff);
  assert.equal(g.log.at(-1).text, TEXT.items.log.takeOff('shirt'));
  assert.deepEqual(g.items.map((it) => [it.key, it.at]), [['shirt', 'hand'], ['pants', 'worn']]);
  // a weapon is not swapped for clothing you hold by putting the clothing on
  g.items.push({ key: 'belt', at: 'worn', inHand: false }, { key: 'dagger', at: 'holster', inHand: false });
  page(g, 3);
  choose(g, TEXT.items.item.equip);
  assert.equal(g.log.at(-1).text, TEXT.items.log.handsFull);
  assert.equal(g.items[0].at, 'hand');
});

test('what was in the pockets of a thing taken off goes where else it fits, or down at your feet', () => {
  const g = stand(risen());
  g.items = [worn('pants'), { key: 'key', at: 'pocket', inHand: false }, { key: 'worms', at: 'pocket', inHand: false }];
  page(g, 0);
  choose(g, TEXT.items.item.takeOff);
  // the pants are in your hands now: nothing has a place, and both lie on squares of their own
  assert.deepEqual(g.items.map((it) => [it.key, it.at]), [['pants', 'hand']]);
  const [a, b] = currentRoom(g).loose;
  assert.deepEqual([a.key, a.x, a.y], ['key', g.x, g.y]);
  assert.equal(b.key, 'worms');
  assert.ok(Math.abs(b.x - g.x) + Math.abs(b.y - g.y) === 1, 'beside it, a straight step away');
});

test('clothing put down forms a pile of clothing, clothes on clothes; anything else gets its own square', () => {
  const g = stand(risen());
  const [x, y] = [g.x, g.y];
  g.items = [worn('shirt'), worn('pants'), worn('sneakers'), inHand('dagger')];
  // what you wear is put down as anything is, and it takes the turn
  const turn = g.turn;
  drop(g, 0);
  assert.equal(g.turn, turn + 1);
  assert.equal(view(g).event, null);
  assert.equal(g.log.at(-1).text, TEXT.items.log.drops('shirt'));
  drop(g, 0);
  drop(g, 0);
  assert.deepEqual(lying(g), [`shirt@${x},${y}`, `pants@${x},${y}`, `sneakers@${x},${y}`]);
  // the dagger: not on the pile
  drop(g, 0);
  const dagger = currentRoom(g).loose.at(-1);
  assert.equal(dagger.key, 'dagger');
  assert.ok(Math.abs(dagger.x - x) + Math.abs(dagger.y - y) === 1, 'beside the pile');
  // a second weapon put down there: its own square again, neither the pile's nor the dagger's
  g.items = [inHand('spear')];
  drop(g, 0);
  const spear = currentRoom(g).loose.at(-1);
  assert.ok(!(spear.x === x && spear.y === y) && !(spear.x === dagger.x && spear.y === dagger.y));
  // clothing put down where a weapon lies goes to a square of its own too
  g.items = [inHand('belt')];
  [g.x, g.y] = [dagger.x, dagger.y]; // (put there, not stepped: the dagger stays where it lies)
  drop(g, 0);
  const belt = currentRoom(g).loose.at(-1);
  assert.equal(belt.key, 'belt');
  assert.ok(!(belt.x === dagger.x && belt.y === dagger.y), 'not on the dagger');

  // what the map is given: a pile, and how many; a weapon; each said in one plain line
  [g.x, g.y] = [1, 5];
  act(g, { type: 'wait' });
  // (the belt may have joined the pile, the nearest square that would have it)
  const pile = currentRoom(g).loose.filter((it) => it.x === x && it.y === y).length;
  assert.deepEqual(thingAt(g, x, y), { kind: 'item', key: 'shirt', sort: 'clothing', pile });
  assert.deepEqual(thingAt(g, dagger.x, dagger.y), { kind: 'item', key: 'dagger', sort: 'weapon' });
  act(g, { type: 'observe', x, y });
  assert.equal(g.log.at(-1).text, `${TEXT.readout.who.pile}, plain tile`);
  assert.equal(TEXT.readout.who.pile, 'pile of clothing');
  act(g, { type: 'observe', x: dagger.x, y: dagger.y });
  assert.equal(g.log.at(-1).text, 'dagger, plain tile');
  dagger.ruin = 3;
  act(g, { type: 'observe', x: dagger.x, y: dagger.y });
  assert.equal(g.log.at(-1).text, 'broken dagger, plain tile');
  dagger.ruin = 2;
  act(g, { type: 'observe', x: dagger.x, y: dagger.y });
  assert.equal(g.log.at(-1).text, 'dagger, plain tile', 'poor is on its page, not here');
});

test('one piece of clothing on the ground is a pile of clothing too; stepping on a pile, you put on what you can', () => {
  const g = stand(risen(), 3, 3);
  const [x, y] = [g.x, g.y];
  const room = currentRoom(g);
  room.loose.push({ key: 'shirt', pockets: 1, x: x + 1, y }, { key: 'pants', x: x + 1, y }, { key: 'shirt', x: x + 1, y });
  act(g, { type: 'observe', x: x + 1, y });
  assert.equal(g.log.at(-1).text, 'pile of clothing, plain tile');
  act(g, { type: 'move', dir: 'e' });
  // a shirt and the pants on, the other shirt in your hands
  assert.deepEqual(g.items.map((it) => [it.key, it.at]), [['shirt', 'worn'], ['pants', 'worn'], ['shirt', 'hand']]);
  assert.deepEqual(room.loose, []);
  // with a shirt on and your hands full, a shirt stays where it lies
  room.loose.push({ key: 'shirt', x: x + 2, y });
  act(g, { type: 'move', dir: 'e' });
  assert.equal(room.loose.length, 1);
  assert.equal(g.log.at(-1).text, TEXT.items.log.handsFull);
});

test('thrown, only clothing stacks: a shirt lands on a shirt, a dagger beside a dagger', () => unbreakable(() => {
  {
    const g = stand(risen(), 1, 3);
    const room = currentRoom(g);
    const throwAt = (i, tx, ty) => {
      if (view(g).event) for (let k = 0; k < 4 && view(g).event; k++) act(g, { type: 'back' });
      act(g, { type: 'menu', id: 'inv' });
      act(g, { type: 'choose', index: i });
      choose(g, TEXT.items.item.throw);
      act(g, { type: 'travel', x: tx, y: ty });
    };
    room.loose.push({ key: 'shirt', x: 5, y: 3 });
    g.items = [worn('shirt'), inHand('pants')];
    throwAt(1, 5, 3);
    assert.deepEqual(lying(g), ['shirt@5,3', 'pants@5,3'], 'clothes on clothes');
    assert.equal(thingAt(g, 5, 3).pile, 2);
    // a dagger thrown at the pile lands beside it
    g.items = [inHand('dagger')];
    throwAt(0, 5, 3);
    const dagger = room.loose.at(-1);
    assert.equal(dagger.key, 'dagger');
    assert.ok(!(dagger.x === 5 && dagger.y === 3));
    assert.ok(Math.max(Math.abs(dagger.x - 5), Math.abs(dagger.y - 3)) === 1);
    // and a spear thrown at the dagger, beside that
    g.items = [inHand('spear')];
    throwAt(0, dagger.x, dagger.y);
    const spear = room.loose.at(-1);
    assert.equal(new Set(room.loose.filter((it) => !['shirt', 'pants'].includes(it.key)).map((it) => `${it.x},${it.y}`)).size, 2);
    assert.ok(!(spear.x === 5 && spear.y === 3));
    // things thrown down the hole spread out below, too
    const h = TOP_FLOOR.hole;
    [g.x, g.y] = [h.out.x - 1, h.out.y];
    for (const key of ['dagger', 'spear', 'torch']) {
      g.items = [inHand(key)];
      throwAt(0, h.x, h.y);
    }
    const below = g.levels[1].places[4].loose;
    assert.equal(below.length, 3);
    assert.equal(new Set(below.map((it) => `${it.x},${it.y}`)).size, 3, 'each on a square of its own');
  }
}));

test('on the map: a weapon is the up arrow, armor [, clothing c; anything else keeps its drawing', () => {
  const env = { size: 7, key: 1, style: null, cells: [] };
  // as the view gives it: with its kind's glyph
  const cell = (thing, state = 'visible') => ({ t: 'floor', state, thing: { kind: 'item', glyph: KINDS.items[thing.key].glyph, ...thing } });
  const paint = (thing, state) => paintEsoteric(cell(thing, state), 3, 3, env);
  for (const key of ['dagger', 'spear', 'sword', 'torch']) {
    const p = paint({ key, sort: 'weapon' });
    assert.equal(p.ch, '↑', key);
    assert.equal(p.mask, undefined, 'the sign, not a drawing');
    assert.equal(p.label, TEXT.items.thing[key].replace(/[[\]]/g, ''));
  }
  assert.equal(paint({ key: 'shirt', sort: 'clothing', pile: 3 }).ch, 'c');
  assert.equal(paint({ key: 'shirt', sort: 'clothing', pile: 1 }).ch, 'c');
  assert.equal(paint({ key: 'pants', sort: 'clothing', pile: 2 }).label, 'pile of clothing');
  assert.equal(paint({ key: 'dagger', sort: 'armor', glyph: { char: '[', ink: 'steel' } }).ch, '[', 'there is no armor yet: any thing given its glyph');
  // the golden key, the rope and the worms are drawn as they were
  for (const key of ['key', 'rope', 'worms']) {
    const p = paint({ key });
    assert.equal(p.ch, '');
    assert.ok(p.mask);
  }
  // each in its own colour; remembered, dimmer
  assert.notEqual(paint({ key: 'dagger', sort: 'weapon' }).fg, paint({ key: 'torch', sort: 'weapon' }).fg);
  assert.notEqual(paint({ key: 'dagger', sort: 'weapon' }).fg, paint({ key: 'dagger', sort: 'weapon' }, 'remembered').fg);
  // in a game: a weapon put down is given to the map as a weapon
  const g = stand(risen());
  g.items = [inHand('torch')];
  drop(g, 0);
  act(g, { type: 'move', dir: 's' });
  const v = view(g);
  const i = (g.y - 1) * 7 + g.x;
  assert.equal(paintEsoteric(v.cells[i], g.x, g.y - 1, { size: 7, key: v.room.key, style: v.room.style, cells: v.cells }).ch, '↑');
});

test('generic clothes vary: how many pockets, their size, the condition they come in; pockets hold by their size', () => {
  // shirts and pants made by chance, many of them (the levels are made by hand, and their things
  // are as their files say; what makes things by chance later varies them so)
  const seen = { shirt: new Set(), pants: new Set(), sizes: new Set(), ruin: new Set() };
  for (let seed = 1; seed <= 400; seed++) {
    const items = ['shirt', 'pants', 'sneakers', 'belt'].map((key) => variation(makeRng(seed), key));
    for (const it of items) {
      assert.ok((it.ruin ?? 0) <= 2, 'never broken or ruined to begin with');
      seen.ruin.add(it.ruin ?? 0);
      if (it.key !== 'shirt' && it.key !== 'pants') {
        assert.equal(it.pockets, undefined);
        continue;
      }
      assert.ok(KINDS.items[it.key].variety.pockets.includes(it.pockets), `${it.key} ${it.pockets}`);
      seen[it.key].add(it.pockets);
      seen.sizes.add(it.pocketSize ?? 'plain');
      if (!it.pockets) assert.equal(it.pocketSize, undefined);
    }
  }
  assert.deepEqual([...seen.shirt].sort(), [0, 1, 2]);
  assert.deepEqual([...seen.pants].sort(), [2, 3, 4]);
  assert.deepEqual([...seen.sizes].sort(), ['large', 'plain', 'small']);
  assert.deepEqual([...seen.ruin].sort(), [0, 1, 2]);
  const rng = makeRng(5);
  assert.deepEqual(variation(makeRng(5), 'pants'), variation(rng, 'pants'), 'the same for the same luck');
  assert.deepEqual(Object.keys(variation(makeRng(1), 'sneakers')).filter((k) => k !== 'ruin'), ['key']);
  // what its page says: his "3 pockets", and the rest after it
  const g = risen();
  const says = (it) => {
    g.items = [worn(it.key, it)];
    return page(g, 0)[2];
  };
  assert.equal(says({ key: 'pants' }), '3 pockets');
  assert.equal(says({ key: 'pants', pockets: 4, pocketSize: 'large' }), '4 large pockets');
  assert.equal(says({ key: 'shirt', pockets: 1, pocketSize: 'small' }), '1 small pocket');
  assert.equal(says({ key: 'shirt', pockets: 2 }), '2 pockets');
  assert.equal(says({ key: 'shirt', pockets: 0 }), 'no pockets');
  assert.equal(says({ key: 'shirt' }), 'no pockets');
  assert.equal(says({ key: 'stainedShirt' }), TEXT.items.slot.stainedShirt);
  // what pockets hold, by their size: take things from the chest and see where they go
  const take = (wearing, keys) => {
    for (let k = 0; k < 4 && view(g).event; k++) act(g, { type: 'back' });
    g.items = [worn(wearing.key, wearing), inHand('spear')];
    fxOf(currentRoom(g), 'chest').items = keys.map((key) => ({ key }));
    [g.x, g.y] = [TOP_FLOOR.chest.x, TOP_FLOOR.chest.y + 1];
    act(g, { type: 'move', dir: 'n' });
    return keys.map(() => {
      const n = g.items.length;
      const first = view(g).event.options[0];
      if (first.kind !== 'item' || fxOf(currentRoom(g), 'chest').items[0]?.key === 'spear') return 'left';
      act(g, { type: 'choose', index: 0 });
      // with nowhere for it, the spear goes into the chest in its place: count that as not fitting
      if (g.items.length === n) {
        g.items = g.items.filter((it) => it.at !== 'hand');
        g.items.push(inHand('spear'));
        fxOf(currentRoom(g), 'chest').items = fxOf(currentRoom(g), 'chest').items.filter((it) => it.key !== 'spear');
        return 'hand';
      }
      return g.items.at(-1).at;
    });
  };
  // a plain pocket: one small thing, or many tiny
  assert.deepEqual(take({ key: 'shirt', pockets: 1 }, ['worms', 'worms']), ['pocket', 'hand']);
  assert.deepEqual(take({ key: 'shirt', pockets: 1 }, Array(CONFIG.items.carry.tinyPerPocket + 1).fill('key')),
    [...Array(CONFIG.items.carry.tinyPerPocket).fill('pocket'), 'hand']);
  // a small pocket: no small thing, a few tiny
  assert.deepEqual(take({ key: 'shirt', pockets: 1, pocketSize: 'small' }, ['worms']), ['hand']);
  assert.deepEqual(take({ key: 'shirt', pockets: 1, pocketSize: 'small' }, Array(CONFIG.items.carry.tinyInSmallPocket + 1).fill('key')),
    [...Array(CONFIG.items.carry.tinyInSmallPocket).fill('pocket'), 'hand']);
  // a large pocket: two small things
  assert.deepEqual(take({ key: 'pants', pockets: 1, pocketSize: 'large' }, ['worms', 'worms', 'worms']), ['pocket', 'pocket', 'hand']);
});

test('what you wear wears: a jump down a hole wears your pants or sneakers, and only ruin is said', () => {
  const jump = (items, seed = 7) => {
    const g = risen(seed);
    g.items = items;
    const h = TOP_FLOOR.hole;
    [g.x, g.y] = [h.out.x, h.out.y];
    act(g, { type: 'move', dir: 'e' });
    choose(g, TEXT.hole.jump);
    return g;
  };
  withWears({ landing: 1 }, () => {
    // one of the two wears a step; the shirt never does
    const g = jump([worn('shirt'), worn('pants'), worn('sneakers')]);
    assert.equal(g.items[0].ruin, undefined);
    assert.equal((g.items[1].ruin ?? 0) + (g.items[2].ruin ?? 0), 1);
    assert.ok(!g.log.some((l) => /condition/.test(l.text)), 'a step is found on its page, not said');
    // poor pants, ruined by it: said, and what was in their pockets is out of them
    const r = jump([worn('pants', { ruin: 2 }), { key: 'key', at: 'pocket', inHand: false }]);
    assert.equal(r.items[0].ruin, 3);
    assert.equal(r.items[0].at, 'worn', 'still on, and never gone');
    assert.ok(r.log.some((l) => l.text === TEXT.items.log.breaks('pants', TEXT.items.condition.ruined)));
    assert.equal(r.items[1].at, 'hand');
    // ruined already, it wears no further
    const again = jump([worn('pants', { ruin: 3 })]);
    assert.equal(again.items[0].ruin, 3);
  });
  withWears({ landing: 0 }, () => {
    const g = jump([worn('pants'), worn('sneakers')]);
    assert.ok(g.items.every((it) => !it.ruin));
  });
  // now and then, by its chance, and the same for the same game
  let wore = 0;
  for (let seed = 1; seed <= 200; seed++) {
    const g = jump([worn('pants'), worn('sneakers')], seed);
    if (g.items.some((it) => it.ruin)) wore++;
    assert.deepEqual(jump([worn('pants'), worn('sneakers')], seed).items, g.items);
  }
  assert.ok(Math.abs(wore / 200 - CONFIG.items.wears.landing) < 0.1, `${wore}`);
});

test('a blow that lands on you may wear something you have on', () => {
  withWears({ struck: 1 }, () => {
    const g = risen();
    act(g, { type: 'move', dir: 'e' });
    g.items = [worn('shirt'), worn('pants')];
    const toad = putToad(g, g.x + 1, g.y, false);
    toad.hp = 1000;
    g.hp = g.maxHp = 1000;
    let hits = 0;
    for (let k = 0; k < 12; k++) {
      const from = g.nextLogId;
      const ev = act(g, { type: 'wait' });
      if (ev.some((e) => e.type === 'attack' && e.by === 'toad' && e.hit)) hits++;
      assert.ok(g.log.filter((l) => l.id >= from).length <= CONFIG.saysAtMost);
    }
    assert.ok(hits >= 6, `${hits} blows`);
    // every blow wore one of them a step, until both were ruined
    assert.equal(g.items[0].ruin + g.items[1].ruin, Math.min(hits, 6));
    assert.ok(g.items.every((it) => it.ruin <= 3 && it.at === 'worn'));
  });
});
