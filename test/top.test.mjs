// The top of the dungeon (November 28): you wake in bed in a tiled room, with a chest, and
// a hole, the only way down (November 29: "remove the exit stairs (there is only hole)"); you
// sleep only when tired; when you die you wake on the last bed you slept in ("everytime you
// wake up you should just start on the bed", December 1).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, act, view, currentRoom, playerDamage } from '../src/game.js';
import { TOP_FLOOR } from '../src/gen.js';
import { paintEsoteric } from '../esoteric/edition.js';
import { holeMask, symbolMask, drawn, HOLE } from '../esoteric/symbols.js';
import { CONFIG } from '../src/config.js';
import { TEXT } from '../src/text.js';
import { putToad } from './helpers.mjs';

// A game in bed at the top, risen.
function risen(seed = 7) {
  const g = newGame({ seed, edition: 'esoteric', opening: true });
  for (let k = 0; k < 3; k++) act(g, { type: 'next' }); // to where you open your eyes
  act(g, { type: 'choose', index: 0 });
  assert.equal(view(g).event, null);
  return g;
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
  assert.equal(g.level.stairs, null);
  assert.equal(room.hole.rope, null, 'no rope in the hole yet');
  assert.deepEqual(room.nb, { n: null, e: null, s: null, w: null });
  assert.deepEqual([g.x, g.y], [TOP_FLOOR.bed.x, TOP_FLOOR.bed.y], 'risen, on the bed');
  // on it, the square shows you
  assert.equal(view(g).cells[TOP_FLOOR.bed.y * 7 + TOP_FLOOR.bed.x].thing.kind, 'player');
  act(g, { type: 'move', dir: 'e' }); // off it, to see it
  assert.deepEqual([g.x, g.y], [TOP_FLOOR.bed.x + 1, TOP_FLOOR.bed.y]);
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
  // "the bed and chest are swapped" (November 29): the bed is his small box with panels, 75 by
  // 37; the chest the box from his first drawing, 59 by 49. Kept as he drew them, and shown
  // three of his pixels to one ("make things more low res in the chamber"): 25 by 13, 21 by 16
  const size = (rows) => [Math.max(...rows.trim().split('\n').map((row) => row.length)), rows.trim().split('\n').length];
  assert.deepEqual(size(drawn.bed), [75, 37]);
  assert.deepEqual(size(drawn.chest), [59, 49]);
  assert.deepEqual(inkBox(bed.mask), [25, 13]);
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
  for (const [x, y] of [[4, 3], [1, 3], [4, 2], [3, 1]]) {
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
  // you wake on it: off it, a step, and the way off it is open
  act(g, { type: 'move', dir: 'e' });
  assert.deepEqual([g.x, g.y], [bed.x + 1, bed.y]);
  const turn = g.turn;
  into();
  assert.deepEqual([g.x, g.y], [bed.x + 1, bed.y], 'not tired: still beside it');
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
  assert.deepEqual([g.x, g.y], [bed.x, bed.y], 'you wake on it');
  // rested: not tired again until a while has passed
  act(g, { type: 'move', dir: 'e' });
  into();
  assert.equal(g.log.at(-1).text, TEXT.log.notTired);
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
  act(g, { type: 'choose', index: 0 });
  assert.equal(g.depth, 1);
  assert.equal(g.room, 0);
  assert.deepEqual([g.x, g.y], [h.x, h.y]);
  assert.deepEqual([g.x, g.y], [g.level.entrance.x, g.level.entrance.y], 'where a game begins below');
  const below = currentRoom(g);
  assert.equal(below.t[h.y * 7 + h.x], 'floor', 'no rope comes down: floor');
  assert.ok(!below.t.includes('upstairs'), 'no stairs back up');
  assert.ok(!view(g).abilities.some((a) => a.id === 'climb'));
  assert.equal(g.log.at(-1).text, TEXT.log.descend.dirt);
});

test('when you die you wake up on the last bed you slept in, whole, on its floor', () => {
  const g = risen();
  const h = TOP_FLOOR.hole;
  [g.x, g.y] = [h.out.x, h.out.y];
  act(g, { type: 'move', dir: 'e' });
  act(g, { type: 'choose', index: labels(g).indexOf(TEXT.hole.jump) });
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
  assert.deepEqual([g.x, g.y], [TOP_FLOOR.bed.x, TOP_FLOOR.bed.y]);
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

// There is no rope in the hole yet ("remove the rope from the hole because it's not in there
// yet", November 29). Its rules stay for when it is, so these put it in first.
const withRope = (g) => {
  currentRoom(g).hole.rope = 'loose';
  return g;
};

test('the hole: the rope in it, never drawn in it; take it, tie it to the bed, slink it down, climb back up', () => {
  const g = withRope(risen());
  const h = holeAt();
  const bed = TOP_FLOOR.bed;
  const cell = () => view(g).cells[h.y * 7 + h.x];
  const v = view(g);
  const env = { size: 7, key: v.room.key, style: v.room.style, cells: v.cells };
  const abilities = () => view(g).abilities.map((a) => a.id);
  const list = () => { act(g, { type: 'menu', id: 'act' }); const l = labels(g); act(g, { type: 'back' }); return l; };
  // the hole is the ring with a rope in it too: "no rope only holes in ceilings with ropes get
  // marked with rope"
  assert.equal(cell().rope, true);
  assert.equal(paintEsoteric(cell(), h.x, h.y, env).mask, holeMask());
  act(g, { type: 'observe', x: h.x, y: h.y });
  assert.equal(g.log.at(-1).text, `${TEXT.readout.who.hole}, ${TEXT.readout.who.rope}`);
  atHole(g);
  assert.deepEqual(view(g).event.lines.map((l) => l.text), [TEXT.readout.who.hole]);
  assert.deepEqual(view(g).event.options.map((o) => [o.label, o.kind]), [
    [TEXT.thing.rope, 'item'], [TEXT.hole.jump, 'action'], [TEXT.menu.back, 'back'],
  ]);
  // take it: no rope, the hole as it was
  choose(g, TEXT.thing.rope);
  assert.ok(g.items.some((it) => it.key === 'rope'));
  assert.deepEqual(labels(g), [TEXT.hole.jump, TEXT.menu.back]);
  act(g, { type: 'back' });
  assert.equal(cell().rope, false);
  assert.equal(paintEsoteric(cell(), h.x, h.y, env).mask, holeMask());
  // beside the chest: tie rope to chest is offered, and the chest is not secure!
  [g.x, g.y] = [TOP_FLOOR.chest.x - 1, TOP_FLOOR.chest.y];
  assert.ok(list().includes(TEXT.ability.tie(TEXT.readout.who.chest)));
  act(g, { type: 'ability', id: 'tie:chest' });
  assert.equal(g.log.at(-1).text, 'the chest is not secure!');
  assert.equal(g.tether, null);
  // beside the bed: tie rope to bed
  [g.x, g.y] = [bed.x + 1, bed.y];
  assert.ok(list().includes(TEXT.ability.tie(TEXT.readout.who.bed)));
  act(g, { type: 'ability', id: 'tie:bed' });
  assert.equal(g.log.at(-1).text, TEXT.log.tied(TEXT.readout.who.bed));
  assert.ok(!g.items.some((it) => it.key === 'rope'));
  assert.equal(g.tether.end, 'held');
  // no farther from the bed than its length
  [g.x, g.y] = [bed.x + CONFIG.rope.length, bed.y + 1];
  const turn = g.turn;
  act(g, { type: 'move', dir: 'e' });
  assert.deepEqual([g.x, g.y, g.turn], [bed.x + CONFIG.rope.length, bed.y + 1, turn]);
  assert.equal(g.log.at(-1).text, TEXT.log.taut);
  // beside the hole, holding it: slink it down; the square below has the rope
  [g.x, g.y] = [h.out.x, h.out.y];
  assert.ok(abilities().includes('slink') || list().includes(TEXT.ability.slink));
  act(g, { type: 'ability', id: 'slink' });
  assert.equal(g.log.at(-1).text, TEXT.log.slink);
  assert.equal(cell().rope, true);
  const below = g.floors[1].rooms[0];
  assert.equal(below.t[h.y * 7 + h.x], 'rope');
  // down the hole, onto the rope's square, and back up it, out beside the hole
  atHole(g);
  choose(g, TEXT.hole.jump);
  assert.deepEqual([g.depth, g.room, g.x, g.y], [1, 0, h.x, h.y]);
  // from below, the hole in the ceiling is marked with its rope: the old hole, the rope
  // through a ring
  const under = view(g);
  const underEnv = { size: 7, key: under.room.key, style: under.room.style, cells: under.cells };
  assert.equal(paintEsoteric({ ...under.cells[h.y * 7 + h.x], thing: null }, h.x, h.y, underEnv).mask, symbolMask('entrance'));
  assert.ok(abilities().includes('climb'));
  act(g, { type: 'ability', id: 'climb' });
  assert.deepEqual([g.depth, g.x, g.y], [0, h.out.x, h.out.y]);
  // pulled up from the hole's page, it's in your hands again, still tied
  atHole(g);
  choose(g, TEXT.thing.rope);
  assert.equal(g.tether.end, 'held');
  assert.equal(below.t[h.y * 7 + h.x], 'floor');
  // jumping in holding it, you go down it, and it stays down
  choose(g, TEXT.hole.jump);
  assert.equal(g.depth, 1);
  assert.equal(below.t[h.y * 7 + h.x], 'rope');
  act(g, { type: 'ability', id: 'climb' });
  // beside the bed: untie it, and it comes up and back into your hands
  [g.x, g.y] = [bed.x + 1, bed.y];
  act(g, { type: 'ability', id: 'untie' });
  assert.equal(g.tether, null);
  assert.ok(g.items.some((it) => it.key === 'rope'));
  assert.equal(below.t[h.y * 7 + h.x], 'floor');
  assert.equal(cell().rope, false);
});

test('let go of, the rope’s end lies where you were, and stepping there takes it up again', () => {
  const g = risen();
  const bed = TOP_FLOOR.bed;
  g.items.push({ key: 'rope', inHand: false });
  [g.x, g.y] = [bed.x + 1, bed.y];
  act(g, { type: 'ability', id: 'tie:bed' });
  // going too far: let go first, by dying
  g.hp = 1;
  [g.x, g.y] = [3, 3];
  const hits = CONFIG.toad.hits;
  try {
    CONFIG.toad.hits = 1;
    putToad(g, 4, 3, false);
    for (let k = 0; k < 5 && g.tether.end === 'held'; k++) act(g, { type: 'wait' });
  } finally {
    CONFIG.toad.hits = hits;
  }
  currentRoom(g).toad = null;
  assert.deepEqual([g.tether.end, g.tether.ex, g.tether.ey], ['lying', 3, 3]);
  assert.deepEqual(view(g).cells[3 * 7 + 3].thing, { kind: 'item', key: 'rope' });
  act(g, { type: 'travel', x: 3, y: 3 });
  for (let i = 0; i < 6 && g.going; i++) act(g, { type: 'continue' });
  assert.equal(g.tether.end, 'held');
  assert.equal(g.log.at(-1).text, TEXT.log.holdRope);
});

test('push and pull the chest: which way, after you choose; into the hole it falls, with what is in it', () => {
  const g = risen();
  const room = currentRoom(g);
  const h = holeAt();
  const at = (x, y) => room.t[y * 7 + x];
  // from its left side: push right, or up or down; pull left, or up or down
  [g.x, g.y] = [TOP_FLOOR.chest.x - 1, TOP_FLOOR.chest.y + 1];
  assert.ok(!view(g).abilities.some((a) => a.id.startsWith('push')), 'not from a corner');
  [g.x, g.y] = [TOP_FLOOR.chest.x - 1, TOP_FLOOR.chest.y];
  act(g, { type: 'ability', id: 'push:chest' });
  assert.equal(view(g).event.id, 'shove');
  assert.deepEqual(view(g).event.lines.map((l) => l.text), [TEXT.ability.pushWhich]);
  // against the wall on its right and above: only down
  assert.deepEqual(labels(g), [TEXT.ability.ways.s, TEXT.menu.back]);
  const turn = g.turn;
  choose(g, TEXT.ability.ways.s);
  assert.equal(view(g).event, null);
  assert.equal(g.turn, turn + 1);
  assert.deepEqual([room.chest.x, room.chest.y], [5, 2]);
  assert.equal(at(5, 1), 'floor');
  assert.equal(at(5, 2), 'chest');
  assert.equal(g.log.at(-1).text, TEXT.log.push(TEXT.readout.who.chest));
  // from above it: pull up (you step back) or to either side
  [g.x, g.y] = [5, 1];
  act(g, { type: 'ability', id: 'pull:chest' });
  assert.deepEqual(view(g).event.lines.map((l) => l.text), [TEXT.ability.pullWhich]);
  assert.deepEqual(labels(g), [TEXT.ability.ways.w, TEXT.menu.back]);
  choose(g, TEXT.ability.ways.w);
  assert.deepEqual([g.x, g.y, room.chest.x, room.chest.y], [4, 1, 4, 2]);
  // pushed along to the hole and into it: it falls, its things in it, to the square below
  room.chest.items = [{ key: 'torch' }];
  [g.x, g.y] = [4, 1];
  act(g, { type: 'ability', id: 'push:chest' });
  choose(g, TEXT.ability.ways.s); // to (4, 3)
  [g.x, g.y] = [5, 3];
  act(g, { type: 'ability', id: 'push:chest' });
  choose(g, TEXT.ability.ways.w); // to (3, 3)
  [g.x, g.y] = [3, 2];
  act(g, { type: 'ability', id: 'push:chest' });
  choose(g, TEXT.ability.ways.s); // into the hole at (3, 4)
  assert.equal(room.chest, null);
  assert.equal(at(3, 3), 'floor');
  assert.equal(g.log.at(-1).text, TEXT.log.fallsDown(TEXT.readout.who.chest));
  const below = g.floors[1].rooms[0];
  assert.deepEqual([below.chest.x, below.chest.y, below.chest.items], [h.x, h.y, [{ key: 'torch' }]]);
  assert.equal(below.t[h.y * 7 + h.x], 'chest');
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
  const g = withRope(risen());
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
    terrainMask('floor', 2, 2, cells, 7, 0, 'tiled'), terrainMask('wall', 3, 0, cells, 7, 0, 'tiled'),
    terrainMask('wall', 0, 0, cells, 7, 0, 'tiled'), terrainMask('wall', 0, 3, cells, 7, 0, 'tiled'),
    symbolMask('bed'), symbolMask('chest'), holeMask(),
    ...Object.keys(drawnItems).map((key) => itemMask(key)),
  ];
  for (const mask of masks) assert.match(decodeURIComponent(mask), /viewBox="0 0 32 32"/);
  for (const mask of [terrainMask('floor', 2, 2, cells, 7, 0), terrainMask('wall', 3, 0, cells, 7, 0)]) {
    assert.match(decodeURIComponent(mask), /viewBox="0 0 32 32"/);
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
