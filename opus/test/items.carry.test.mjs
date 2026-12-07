// Carrying by size and weight (part 07 rules 8 to 13, 17): the pack on your back, up to medium
// inside, six tiny as one, large on its straps; it keeps what it holds when it comes off; a bag in
// the hand holds what it holds, and reaching into it takes a turn; small holders in a pocket; the
// load, burdened at strength times 0.4, stuck at 0.8; armour put on by choosing to, heavy armour
// in turns.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, act, view, currentRoom } from '../src/game.js';
import { TEXT } from '../src/text.js';
import { CONFIG } from '../src/config.js';
import { loadOf, isBurdened, isStuck, coverOf } from '../src/sys/items/api.js';
import { bareLevelOne } from './helpers.mjs';

const labels = (g) => view(g).event?.options.map((o) => o.label) ?? [];
const lines = (g) => view(g).event?.lines.map((l) => l.text) ?? [];
const choose = (g, label) => {
  const k = labels(g).indexOf(label);
  assert.notEqual(k, -1, `choice there: ${label} in ${labels(g)}`);
  return act(g, { type: 'choose', index: k });
};
const closeAll = (g) => {
  for (let k = 0; k < 6 && g.event; k++) act(g, { type: 'back' });
};
const page = (g, i) => {
  closeAll(g);
  act(g, { type: 'menu', id: 'inv' });
  act(g, { type: 'choose', index: i });
};
const where = (g) => g.items.map((it) => `${it.key}@${it.at}`);
const lay = (g, ...keys) => {
  const room = currentRoom(g);
  for (const key of keys) room.loose.push({ key, x: g.x + 1, y: g.y });
};
// on level 1, where the chamber's hole comes down, with nothing
const fresh = (seed = 11) => {
  const g = bareLevelOne(newGame({ seed })); // level 1 as written on: nothing lying where you land
  g.items = [];
  return g;
};

test('a pack: up to medium inside, six tiny as one; large things on its straps; full, nowhere', () => {
  const g = fresh();
  g.items = [{ key: 'satchel', at: 'worn', inHand: false }, { key: 'pants', at: 'worn', inHand: false, pockets: 0 }];
  // the satchel holds 4 and has no strap: a dagger in the hand, then into the satchel
  lay(g, 'dagger', 'club', 'mace', 'hatchet', 'machete', 'steelSpear');
  act(g, { type: 'move', dir: 'e' });
  assert.deepEqual(where(g), ['satchel@worn', 'pants@worn', 'dagger@hand', 'club@pack', 'mace@pack', 'hatchet@pack', 'machete@pack']);
  assert.deepEqual(currentRoom(g).loose.map((it) => it.key), ['steelSpear'], 'no strap on a satchel: the spear stays');
  // six tiny count as one
  const h = fresh();
  h.items = [{ key: 'backpack', at: 'worn', inHand: false }, { key: 'torch', at: 'hand', inHand: true }];
  for (let k = 0; k < 6; k++) currentRoom(h).loose.push({ key: 'bandage', x: h.x + 1, y: h.y });
  lay(h, 'steelSpear', 'axe');
  act(h, { type: 'move', dir: 'e' });
  assert.equal(h.items.filter((it) => it.key === 'bandage' && it.at === 'pack').length, 6);
  assert.equal(h.items.find((it) => it.key === 'steelSpear').at, 'strap', 'large: on the strap');
  assert.ok(!h.items.some((it) => it.key === 'axe'), 'one strap: the axe stays');
});

test('a pack\'s page is the chest\'s: what it holds, a thing put in; taken off it keeps what it held, put on it brings it out', () => {
  const g = fresh();
  g.items = [
    { key: 'backpack', at: 'worn', inHand: false }, { key: 'club', at: 'pack', inHand: false },
    { key: 'steelSpear', at: 'strap', inHand: false }, { key: 'dagger', at: 'hand', inHand: true },
  ];
  page(g, 0);
  assert.deepEqual(lines(g).slice(0, 3), ['backpack', 'worn', TEXT.items.slot.backpack]);
  assert.deepEqual(labels(g).slice(0, 3), ['club', 'spear', TEXT.items.item.putIn]);
  // put the dagger in: a turn
  const turn = g.turn;
  choose(g, TEXT.items.item.putIn);
  choose(g, 'dagger');
  assert.equal(g.turn, turn + 1, 'putting a thing in a pack takes a turn (rule 13)');
  assert.equal(g.items.find((it) => it.key === 'dagger').at, 'pack');
  // taken off into the hands: what it held goes with it
  closeAll(g);
  page(g, 0);
  choose(g, TEXT.items.item.takeOff);
  assert.deepEqual(where(g), ['backpack@hand']);
  assert.deepEqual(g.items[0].inside.map((t) => t.key), ['club', 'steelSpear', 'dagger']);
  assert.ok(g.items[0].inside.find((t) => t.key === 'steelSpear').strap);
  // dropped and taken again, it still holds them; on again, they are in it and on its strap
  page(g, 0);
  choose(g, TEXT.items.item.drop);
  assert.equal(currentRoom(g).loose.at(-1).inside.length, 3);
  act(g, { type: 'move', dir: g.x > 1 ? 'w' : 'e' });
  act(g, { type: 'move', dir: g.x > 1 ? 'e' : 'w' });
  assert.deepEqual(where(g).sort(), ['backpack@worn', 'club@pack', 'dagger@pack', 'steelSpear@strap']);
  // equip from the pack: a turn to reach in
  const t2 = g.turn;
  page(g, g.items.findIndex((it) => it.key === 'club'));
  choose(g, TEXT.items.item.equip);
  assert.equal(g.turn, t2 + 1);
  assert.equal(g.items.find((it) => it.key === 'club').at, 'hand');
});

test('a bag in the hand: what does not fit on you goes in it; taking a thing out takes a turn', () => {
  const g = fresh();
  g.items = [{ key: 'sack', at: 'hand', inHand: true }];
  lay(g, 'dagger', 'bread', 'steelSpear');
  act(g, { type: 'move', dir: 'e' });
  const sack = g.items[0];
  assert.deepEqual(sack.inside.map((t) => t.key), ['dagger', 'bread'], 'up to medium');
  assert.deepEqual(currentRoom(g).loose.map((t) => t.key), ['steelSpear'], 'large: no');
  // with pants on, a can in it comes out into a pocket, and reaching in takes a turn
  sack.inside.push({ key: 'canOfBeans' });
  g.items.push({ key: 'pants', at: 'worn', inHand: false });
  page(g, 0);
  assert.deepEqual(labels(g).slice(0, 3), ['dagger', 'bread', 'can of beans']);
  const turn = g.turn;
  choose(g, 'can of beans');
  assert.equal(g.turn, turn + 1, 'reaching into a bag takes a turn');
  assert.equal(g.items.find((it) => it.key === 'canOfBeans').at, 'pocket');
  // nowhere else on you for the dagger, and not back into it: it stays, and no turn
  choose(g, 'dagger');
  assert.equal(g.turn, turn + 1);
  assert.equal(sack.inside.length, 2);
  assert.equal(g.log.at(-1).text, TEXT.items.log.handsFull);
  // a box in a pocket holds tiny things, a pouch one small thing
  const h = fresh();
  h.items = [{ key: 'pants', at: 'worn', inHand: false, pockets: 1 }, { key: 'box', at: 'pocket', inHand: false }, { key: 'bandage', at: 'hand', inHand: true }];
  page(h, 1);
  choose(h, TEXT.items.item.putIn);
  choose(h, 'bandage');
  assert.deepEqual(h.items[1].inside.map((t) => t.key), ['bandage']);
  assert.equal(h.turn, 0, 'a box in a pocket is at hand: no turn');
});

test('load: a wooden ladder burdens you at strength 10, a step two turns; enough more and you cannot walk', () => {
  const g = fresh();
  assert.equal(loadOf(g), 0);
  g.items = [{ key: 'woodenLadder', at: 'hand', inHand: true }];
  assert.equal(loadOf(g), 4);
  assert.ok(isBurdened(g));
  const turn = g.turn;
  act(g, { type: 'move', dir: 'e' });
  assert.equal(g.turn - turn, CONFIG.items.load.burdenedTurns);
  act(g, { type: 'menu', id: 'psy' });
  assert.ok(lines(g).includes(TEXT.items.state.burdened), 'said on the attributes page');
  closeAll(g);
  // a battery inside a bag counts; eight is too much to walk
  g.items.push({ key: 'breastplate', at: 'kept', inHand: false }, { key: 'sack', at: 'kept', inHand: false, inside: [{ key: 'battery' }] });
  assert.equal(loadOf(g), 8);
  assert.ok(isStuck(g));
  const [x, y] = [g.x, g.y];
  act(g, { type: 'move', dir: 'w' });
  assert.deepEqual([g.x, g.y], [x, y], 'too heavy: no step');
  assert.equal(g.log.at(-1).text, TEXT.items.log.tooHeavy);
});

test('armour is put on by choosing to; heavy armour takes its turns; cover adds up, at most 60', () => {
  const g = fresh();
  g.items = [];
  lay(g, 'mailShirt');
  act(g, { type: 'move', dir: 'e' });
  assert.deepEqual(where(g), ['mailShirt@hand'], 'not put on by picking it up');
  const turn = g.turn;
  page(g, 0);
  choose(g, TEXT.items.item.putOn);
  assert.equal(g.turn - turn, KINDS_items('mailShirt').dress);
  assert.equal(coverOf(g), 25);
  g.items.push({ key: 'steelShield', at: 'worn', inHand: false }, { key: 'helmet', at: 'worn', inHand: false }, { key: 'gauntlets', at: 'worn', inHand: false });
  assert.equal(coverOf(g), 60, '25 + 20 + 10 + 5');
  g.items.push({ key: 'sword', at: 'hand', inHand: true });
  assert.equal(coverOf(g), 60, 'held to 60');
  g.items = [{ key: 'sword', at: 'hand', inHand: true }];
  assert.equal(coverOf(g), 5, 'a sword in the hand');
});

import { KINDS } from '../src/core/hooks.js';
function KINDS_items(key) {
  return KINDS.items[key];
}
