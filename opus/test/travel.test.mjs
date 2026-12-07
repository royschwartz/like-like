// Travel, a fast move as Brogue's (decisions 125 to 138), in rooms seven squares across.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, act, view, currentRoom } from '../src/game.js';
import { isStep, cutsCorner } from '../src/path.js';
import { putToad, openRoom, inTheLight, masksOf, S, idx, ARRIVAL } from './helpers.mjs';

// A game in an open room: floor inside, wall round it, all of it seen; you at (x, y).
function openGame(x = 3, y = 3, seed = 31) {
  const g = newGame({ seed });
  const room = openRoom(g);
  room.seen.fill(true);
  [g.x, g.y] = [x, y];
  return { g, room };
}

const travel = (g, x, y) => act(g, { type: 'travel', x, y });
const pathOf = (g, x, y) => act(g, { type: 'look', x, y })[0].path;
const at = (g) => [g.x, g.y];

// Travel to (x, y), continuing while it goes on. The squares walked and the turns it took.
function go(g, x, y) {
  const turn = g.turn;
  const walked = [];
  let ev = travel(g, x, y);
  walked.push([g.x, g.y]);
  for (let k = 0; k < 50 && view(g).going; k++) {
    ev = act(g, { type: 'continue' });
    walked.push([g.x, g.y]);
  }
  return { turns: g.turn - turn, walked, last: ev };
}

// Every step of a path is one legal step onto a square you could stand on, as far as you know.
function assertWalkable(room, from, path) {
  const t = room.t.map((c, i) => (room.seen[i] ? c : 'floor'));
  let [x, y] = from;
  for (const c of path) {
    assert.ok(!['wall', 'void', 'golddoor'].includes(t[idx(c.x, c.y)]), `${c.x},${c.y} is ${t[idx(c.x, c.y)]}`);
    assert.ok(isStep(masksOf(t).corner, x, y, c.x, c.y), `${x},${y} to ${c.x},${c.y} is a legal step`);
    [x, y] = [c.x, c.y];
  }
}

test('look shows the way, straight as it can be, and changes nothing', () => inTheLight(() => {
  const { g, room } = openGame(1, 1);
  act(g, { type: 'wait' });
  const before = JSON.stringify(g);
  const ev = act(g, { type: 'look', x: 5, y: 3 });
  assert.equal(ev.length, 1);
  assert.deepEqual(ev[0].path.at(-1), { x: 5, y: 3 });
  assert.equal(ev[0].path.length, 4, 'four steps, eight ways');
  assert.equal(JSON.stringify(g), before, 'no turn, no line, no chance used');
  assertWalkable(room, [1, 1], ev[0].path);
  // your own square
  assert.deepEqual(act(g, { type: 'look', x: 1, y: 1 }), [{ type: 'look', x: 1, y: 1, path: [] }]);
  // off the room, or under a page
  assert.deepEqual(act(g, { type: 'look', x: S, y: 2 }), []);
  assert.deepEqual(act(g, { type: 'look', x: 2.5, y: 2 }), []);
  act(g, { type: 'menu', id: 'act' });
  assert.deepEqual(act(g, { type: 'look', x: 5, y: 3 }), []);
  assert.deepEqual(act(g, { type: 'travel', x: 5, y: 3 }), []);
}));

test('the way never crosses a wall you know of, and never cuts a corner; with no way, nothing', () => inTheLight(() => {
  const { g, room } = openGame(1, 1);
  // a wall down x = 3 with a gap at the bottom
  for (let y = 1; y <= 4; y++) room.t[idx(3, y)] = 'wall';
  const path = pathOf(g, 5, 1);
  assertWalkable(room, [1, 1], path);
  assert.ok(path.some((c) => c.x === 3 && c.y === 5), 'through the gap');
  assert.deepEqual(path.at(-1), { x: 5, y: 1 });
  const corner = masksOf(room.t).corner;
  for (let k = 1; k < path.length; k++) {
    const [a, b] = [path[k - 1], path[k]];
    assert.ok(!cutsCorner(corner, a.x, a.y, b.x - a.x, b.y - a.y));
  }
  // with the gap walled too, there is no way: no turn, nothing
  room.t[idx(3, 5)] = 'wall';
  assert.deepEqual(pathOf(g, 5, 1), []);
  const turn = g.turn;
  assert.deepEqual(travel(g, 5, 1), []);
  assert.equal(g.turn, turn);
  assert.equal(view(g).going, false);
}));

test('dark squares are open ground: the way goes into the dark and to a dark square', () => inTheLight(() => {
  const { g, room } = openGame(1, 3);
  for (let i = 0; i < S * S; i++) if (i % S >= 4) room.seen[i] = false;
  const path = pathOf(g, 5, 3);
  assert.deepEqual(path.at(-1), { x: 5, y: 3 });
  const turn = g.turn;
  const ev = travel(g, 5, 3);
  assert.equal(g.turn, turn + 1);
  assert.deepEqual({ x: g.x, y: g.y }, path[0]);
  assert.ok(ev.some((e) => e.type === 'travel'));
  assert.equal(view(g).going, true);
}));

test('travel walks a far square in as many turns as steps, eight ways', () => inTheLight(() => {
  const { g } = openGame(1, 1);
  const r = go(g, 5, 5);
  assert.deepEqual(at(g), [5, 5]);
  assert.equal(r.turns, 4);
  assert.equal(view(g).going, false);
}));

test('a tap on yourself opens the inventory; no turn', () => {
  const { g } = openGame(3, 3);
  const turn = g.turn;
  travel(g, 3, 3);
  assert.equal(view(g).event.id, 'inventory');
  assert.equal(g.turn, turn);
});

test('travel to the sleeping toad stops beside it without a blow; again, its page; awake, you strike', () => inTheLight(() => {
  const { g } = openGame(1, 3);
  const toad = putToad(g, 5, 3, true);
  go(g, 5, 3);
  assert.equal(view(g).event?.id, 'toad', 'the last step, into it: its page');
  assert.deepEqual(at(g), [4, 3]);
  assert.equal(toad.asleep, true);
  act(g, { type: 'back' });
  toad.asleep = false;
  toad.calm = false;
  const ev = travel(g, 5, 3);
  assert.ok(ev.some((e) => e.type === 'attack' && e.by === 'player'));
}));

test('travel into a gap changes room and stops', () => inTheLight(() => {
  const g = newGame({ seed: 5 });
  const room = currentRoom(g);
  room.seen.fill(true);
  g.level.rooms[room.nb.e].toad = null;
  [g.x, g.y] = [1, 3];
  const r = go(g, S - 1, 3);
  assert.equal(g.room, room.nb.e);
  assert.deepEqual(at(g), ARRIVAL.w);
  assert.ok(r.turns >= 1);
  assert.equal(view(g).going, false);
}));

test('travel stops when a toad comes into view', () => {
  const { g, room } = openGame(1, 1);
  // dark but near you: it comes into view as you near it
  const toad = putToad(g, 4, 2, true);
  // no light at all: no lanterns, and no gaps for light to come through
  room.lanterns = [];
  room.t = room.t.map((c) => (c === 'door' ? 'wall' : c));
  const r = go(g, 5, 1);
  assert.ok(r.walked.length >= 1);
  assert.notDeepEqual(at(g), [5, 1], 'stopped before it got there');
  assert.equal(view(g).cells[idx(toad.x, toad.y)].thing?.key, 'goldenToad');
});

test('any other action ends a travel; stop says so once', () => inTheLight(() => {
  const { g } = openGame(1, 1);
  travel(g, 5, 5);
  assert.equal(view(g).going, true);
  assert.deepEqual(act(g, { type: 'stop' }), [{ type: 'stop' }]);
  assert.equal(view(g).going, false);
  assert.deepEqual(act(g, { type: 'stop' }), []);
  travel(g, 5, 5);
  act(g, { type: 'wait' });
  assert.equal(view(g).going, false);
  assert.deepEqual(act(g, { type: 'continue' }), []);
}));

test('a step can go diagonally; the corner rule holds for you', () => inTheLight(() => {
  const { g, room } = openGame(2, 2);
  act(g, { type: 'travel', x: 3, y: 3 });
  assert.deepEqual(at(g), [3, 3]);
  // a wall at (4, 3): no diagonal from (3, 3) to (4, 4) past it
  room.t[idx(4, 3)] = 'wall';
  const turn = g.turn;
  act(g, { type: 'travel', x: 4, y: 4 });
  assert.notDeepEqual(at(g), [4, 4], 'not in one step');
  assert.ok(g.turn > turn);
}));
