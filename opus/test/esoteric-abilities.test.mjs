import { test } from 'node:test';
import assert from 'node:assert/strict';
import { act, currentRoom, newGame, view } from '../src/game.js';
import { CONFIG } from '../src/config.js';
import { TEXT } from '../src/text.js';
import { terrainGrid } from '../src/grid.js';
import { putToad, inTheLight, bareLevelOne } from './helpers.mjs';
import { chromeLift } from '../esoteric/center.js';

// level 1 as these tests were written on: the toad alone (the level agents' animals out)
const start = () => bareLevelOne(newGame({ seed: 7, edition: 'esoteric' }));
const shortcuts = (g) => view(g).abilities.map(({ id }) => id);
const openList = (g) => {
  act(g, { type: 'menu', id: 'act' });
  const event = view(g).event;
  assert.equal(event.id, 'abilities');
  assert.equal(event.lines[0].text, TEXT.button.abilities);
  assert.ok(event.options.every(({ label }) => typeof label === 'string' && label.length > 0));
  return event.options.map(({ label }) => label);
};
const texts = (g) => g.log.map((l) => l.text);

// Into the toad's room, beside nothing, with the toad gone unless a test puts one there.
function toadRoom(g) {
  g.room = 5; // level 1's worm ground
  const room = currentRoom(g);
  room.animals = [];
  return room;
}

function grassIn(room) {
  const { size } = terrainGrid(room.t);
  const i = room.t.findIndex((c) => c === 'grass');
  return i < 0 ? null : [i % size, Math.floor(i / size)];
}

test('sense is first in the list; the first place is what is here, and wait is always listed', () => {
  const g = start();
  assert.deepEqual(shortcuts(g), []);
  assert.equal(view(g).context.label, '');
  // no rest (December 3: "there's no more rest ability")
  // sense is always there, first (December 3: "I want to have a sense ability")
  assert.deepEqual(openList(g), [TEXT.context.sense, TEXT.button.waitName, TEXT.menu.back]);
  act(g, { type: 'menu', id: 'act' });
  assert.equal(act(g, { type: 'context' }).length, 0);
  assert.equal(g.turn, 0);

  // in the grass, inspect comes first; hurt, no rest beside it
  [g.x, g.y] = [2, 2];
  assert.equal(currentRoom(g).t[2 * 7 + 2], 'grass');
  assert.deepEqual(shortcuts(g), ['inspect']);
  assert.equal(view(g).context.id, 'inspect');
  g.hp--;
  g.known.worms = true;
  assert.deepEqual(shortcuts(g), ['inspect']);
  // the first room's grass glows, and has no worms: no digging there
  assert.deepEqual(openList(g), [TEXT.context.sense, TEXT.context.inspect, TEXT.button.waitName, TEXT.menu.back]);
  act(g, { type: 'back' });
  // in the toad's purple-green grass, knowing of worms, dig, and no inspect: the ground has
  // nothing more to tell (December 5: "you don't need to inspect the purple grass twice")
  [g.x, g.y] = grassIn(toadRoom(g));
  assert.deepEqual(openList(g), [TEXT.context.sense, TEXT.menu.dig, TEXT.button.waitName, TEXT.menu.back]);
  act(g, { type: 'back' });
  assert.deepEqual(shortcuts(g), ['dig']);
  const before = g.turn;
  assert.ok(act(g, { type: 'ability', id: 'dig' }).some((e) => e.type === 'dig'));
  assert.equal(g.turn, before + CONFIG.life.digTurns);
  assert.ok(g.items.some((it) => it.key === 'worms'));
  // wait is taken from the row as an ability too
  const t = g.turn;
  act(g, { type: 'ability', id: 'wait' });
  assert.equal(g.turn, t + 1);
});

test('a corpse: eat, take items or back, and stepping off closes it too; the stairs are walked into', () => {
  const g = start(); // on the dirt under the chamber's hole
  assert.deepEqual(shortcuts(g), []);
  currentRoom(g).corpses.push({ kind: 'goldenToad', x: g.x, y: g.y, items: [{ key: 'key' }], meat: 3 });
  assert.deepEqual(shortcuts(g), ['corpse']);
  assert.deepEqual(openList(g), [TEXT.context.sense, TEXT.context.corpse, TEXT.button.waitName, TEXT.menu.back]);
  act(g, { type: 'choose', index: 1 });
  assert.equal(view(g).menu.id, 'corpse');
  // eat, take items and back (decision 276)
  assert.deepEqual(view(g).menu.options.map((o) => o?.label ?? null), [TEXT.menu.eat, TEXT.menu.takeItems, null, TEXT.menu.back]);
  act(g, { type: 'choose', index: 3 });
  assert.equal(view(g).menu, null, 'back closes it');
  act(g, { type: 'choose', index: 0 });
  assert.equal(view(g).menu, null, 'nothing to choose with it closed');
  act(g, { type: 'context' });
  assert.equal(view(g).menu.id, 'corpse');
  act(g, { type: 'back' });
  assert.equal(view(g).menu, null, 'the back key closes it too');
  act(g, { type: 'context' });
  assert.equal(view(g).menu.id, 'corpse');
  // take items: a view of its own, the corpse's things and back
  act(g, { type: 'choose', index: 1 });
  assert.equal(view(g).event.id, 'loot');
  assert.deepEqual(view(g).event.options.map((o) => o.label), [TEXT.items.thing.key, TEXT.menu.back]);
  act(g, { type: 'choose', index: 0 });
  assert.ok(g.items.some((it) => it.key === 'key'));
  assert.deepEqual(view(g).event.options.map((o) => o.label), [TEXT.menu.back]);
  // empty, it is blank ("remove nothing. it should just be blank", December 3)
  assert.ok(!view(g).event.lines.some((l) => l.text === TEXT.menu.nothing));
  act(g, { type: 'choose', index: 0 });
  assert.equal(view(g).event, null);
  assert.equal(view(g).menu.id, 'corpse', 'back to the corpse');
  // eat: a meal of its meat, in ten turns a meal (part 05 rule 55), and no hp ("eating only
  // relieves hunger", December 6): what hp comes in those turns is rest's, a point a ten quiet
  // turns; the corpse keeps the rest, and it can be eaten while the belly has room
  g.hp = 1;
  g.body.belly = 0;
  const turn = g.turn;
  act(g, { type: 'choose', index: 0 });
  assert.ok(g.hp <= 1 + CONFIG.life.eat.carcass / CONFIG.body.rest.every, 'no hp from eating, only rest\'s');
  assert.ok(Math.abs(g.body.belly - 1) < 0.01, `a meal in the belly: ${g.body.belly}`);
  assert.equal(g.turn, turn + CONFIG.life.eat.carcass);
  assert.equal(g.log.at(-1).text, TEXT.life.log.eat);
  assert.equal(view(g).menu.options[0].disabled, false, 'more meat on it');
  act(g, { type: 'choose', index: 0 });
  assert.ok(g.body.belly > 1.9, 'two meals: full');
  const was = g.turn;
  act(g, { type: 'choose', index: 0 });
  assert.equal(g.turn, was, 'no room: nothing eaten, no turn');
  assert.equal(g.log.at(-1).text, TEXT.body.log.full);
  // stepping off closes it
  act(g, { type: 'move', dir: 'n' });
  assert.equal(view(g).menu, null);
  assert.deepEqual([g.x, g.y], [g.level.arrive.x, g.level.arrive.y - 1]);
  // the stairs are in the wall: a step into them goes down
  const { depth } = g;
  const { place, x, y, side } = g.level.stairs.find((s) => s.way === 'down');
  const [dx, dy] = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] }[side];
  [g.room, g.x, g.y] = [place, x - dx, y - dy];
  currentRoom(g).animals = [];
  act(g, { type: 'move', dir: side });
  assert.equal(g.depth, depth + 1);
});

test('an awake toad blocks quiet actions and shortcuts cannot act through another screen', () => {
  const g = start();
  [g.x, g.y] = [2, 2];
  g.hp--;
  g.known.worms = true;
  putToad(g, 1, 2);
  assert.deepEqual(shortcuts(g), ['inspect']);
  const { turn } = g;
  for (const id of ['dig', 'rest', 'stairs', 'corpse']) assert.deepEqual(act(g, { type: 'ability', id }), []);
  assert.deepEqual(openList(g), [TEXT.context.sense, TEXT.context.inspect, TEXT.button.waitName, TEXT.menu.back]);
  act(g, { type: 'back' });
  // the inventory is a page of its own: nothing on the map can be done while it is up
  act(g, { type: 'menu', id: 'inv' });
  assert.equal(view(g).event.id, 'inventory');
  assert.deepEqual(act(g, { type: 'ability', id: 'inspect' }), []);
  assert.equal(g.turn, turn);
});

test('inspecting the first room\'s grass: it glows; nothing under it, and no digging there; then it is not offered', () => {
  const g = start();
  [g.x, g.y] = [1, 1];
  assert.deepEqual(shortcuts(g), ['inspect']);
  const turn = g.turn;
  act(g, { type: 'ability', id: 'inspect' });
  assert.equal(g.turn, turn + 1);
  assert.equal(texts(g).at(-1), TEXT.life.inspect.glowing);
  assert.equal(g.known.worms, false);
  assert.ok(!shortcuts(g).includes('dig'));
  // its one line had, it has nothing new: not on the row, not in the list, and not done
  // (December 5: "make sure extraneous abilities aren't shown")
  assert.deepEqual(shortcuts(g), []);
  assert.equal(view(g).context.id, null);
  assert.ok(!openList(g).includes(TEXT.context.inspect));
  act(g, { type: 'back' });
  for (const a of [{ type: 'ability', id: 'inspect' }, { type: 'context' }]) {
    assert.deepEqual(act(g, a), []);
    assert.equal(g.turn, turn + 1);
  }
  // nor on any other glowing grass
  [g.x, g.y] = [2, 2];
  assert.equal(currentRoom(g).t[2 * 7 + 2], 'grass');
  assert.deepEqual(shortcuts(g), []);
});

test('holding on grass uses its local name without learning to dig', () => inTheLight(() => {
  const g = start();
  const observeGrass = (x, y, name) => {
    const cell = view(g).cells[y * 7 + x];
    assert.equal(cell.t, 'grass');
    assert.equal(cell.label, name);
    act(g, { type: 'observe', x, y });
    assert.equal(g.log.at(-1).text, name);
    assert.equal(g.known.worms, false);
  };
  observeGrass(2, 2, 'grass');
  toadRoom(g);
  [g.x, g.y] = [1, 3];
  const i = view(g).cells.findIndex((c) => c.t === 'grass' && c.state === 'visible' && !c.thing);
  assert.ok(i >= 0);
  observeGrass(i % 7, Math.floor(i / 7), 'purplish grass');
}));

test('inspecting the toad\'s purple-green grass: the ground struggles, and you can dig for worms', () => {
  for (let seed = 1; seed <= 30; seed++) {
    const g = newGame({ seed, edition: 'esoteric' });
    const room = toadRoom(g);
    const spot = grassIn(room);
    assert.ok(spot, `seed ${seed}: the toad's room has grass`);
    [g.x, g.y] = spot;
    assert.deepEqual(shortcuts(g), ['inspect']);
    assert.ok(view(g).cells.filter((c) => c.t === 'grass').every((c) => c.grass === 'purple'));
    const from = g.nextLogId;
    act(g, { type: 'ability', id: 'inspect' });
    // his two lines, one after the other: the one time an action says past two lines
    const { struggles, gained } = TEXT.life.inspect.purple;
    assert.deepEqual(g.log.filter((l) => l.id >= from).map((l) => [l.text, l.kind]), [[struggles, 'observe'], [gained, 'good']]);
    assert.equal(g.known.worms, true);
    // once is enough: digging, and no inspect (December 5: "you don't need to inspect the
    // purple grass twice")
    assert.deepEqual(shortcuts(g), ['dig']);
    const again = g.nextLogId;
    assert.deepEqual(act(g, { type: 'ability', id: 'inspect' }), []);
    assert.equal(g.nextLogId, again);
    // digging elsewhere: none, not even on the dirt beside it
    const { size } = terrainGrid(room.t);
    const dirt = room.t.findIndex((c) => c === 'floor');
    [g.x, g.y] = [dirt % size, Math.floor(dirt / size)];
    assert.ok(!shortcuts(g).includes('dig'));
  }
});

test('going about the toad\'s room, nothing comes by itself: you learn of no worms by waiting', () => {
  const g = newGame({ seed: 3, edition: 'esoteric' });
  toadRoom(g);
  for (let k = 0; k < 400; k++) act(g, { type: 'wait' });
  assert.equal(g.known.worms, false);
});

test('waiting beside a sleeping toad says nothing about it, and nothing blinks', () => {
  const g = newGame({ seed: 3, edition: 'esoteric' });
  const toad = putToad(g, g.x + 1, g.y, true);
  g.level.rooms[g.room].t[toad.y * 7 + toad.x] = 'floor';
  const from = g.nextLogId;
  for (let k = 0; k < 60; k++) {
    act(g, { type: 'wait' });
    assert.ok(view(g).cells.every((c) => !c.more));
  }
  // what is about a thing comes only from holding on it ("those observations can only occur
  // with direct targeting", November 23)
  assert.deepEqual(g.log.filter((l) => l.id >= from).map((l) => l.text), []);
  g.items.push({ key: 'key', inHand: false });
  act(g, { type: 'menu', id: 'inv' });
  // you wake with nothing (November 28); back, to the game (December 4)
  assert.deepEqual(view(g).event.options.map((o) => o.label), [TEXT.items.thing.key, TEXT.menu.back]);
});

test('observing yourself shows your numbers for a while', () => {
  const g = start();
  assert.equal(view(g).stats.str, null);
  act(g, { type: 'observe', x: g.x, y: g.y });
  assert.equal(view(g).stats.str, g.str);
  for (let k = 0; k < CONFIG.selfTurns; k++) act(g, { type: 'wait' });
  assert.equal(view(g).stats.str, null);
});

test('in Chrome on an Android phone the room is lifted to the middle of the whole screen', () => {
  const phone = { android: true, touch: true, standalone: false, screenH: 915, pageH: 808 };
  assert.equal(chromeLift({ ...phone, bottomInset: 24 }), 54); // the page runs under the nav bar
  assert.equal(chromeLift({ ...phone, bottomInset: 0 }), 6); // a nav bar of 48 below it
  assert.equal(chromeLift({ ...phone, bottomInset: 24, standalone: true }), 0);
  assert.equal(chromeLift({ ...phone, bottomInset: 24, android: false }), 0);
  assert.equal(chromeLift({ ...phone, bottomInset: 24, touch: false }), 0);
  assert.equal(chromeLift({ ...phone, bottomInset: 0, pageH: 915 }), 0);
});
