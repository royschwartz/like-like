// Light (December 2): "I want you to program in light sources. Glowing grass is a light source,
// which doesn't illuminate behind obstacles. there are also lanterns that are attached to walls
// (see this attachment)", "light also comes out passageways between rooms".

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, act, view, currentRoom, roomLight } from '../src/game.js';
import { makeLevel, lanternSpots, TOP_FLOOR } from '../src/gen.js';
import { light, litFov, fov, frame } from '../src/fov.js';
import { makeRng } from '../src/rng.js';
import { CONFIG } from '../src/config.js';
import { paintEsoteric } from '../esoteric/edition.js';
import { drawn, lanternMask, LANTERN_AT } from '../esoteric/symbols.js';
import { putToad } from './helpers.mjs';

const at = (x, y) => y * 7 + x;
// A seven-by-seven room of floor in a ring of wall.
function bare() {
  const t = [];
  for (let y = 0; y < 7; y++) for (let x = 0; x < 7; x++) t.push(x === 0 || y === 0 || x === 6 || y === 6 ? 'wall' : 'floor');
  return t;
}
function risen(seed = 7) {
  const g = newGame({ seed, edition: 'esoteric', opening: true });
  for (let k = 0; k < 4; k++) act(g, { type: 'next' });
  act(g, { type: 'choose', index: 0 });
  return g;
}

test('a light lights what it has a straight line to, within its reach, and nothing behind a wall', () => {
  const t = bare();
  t[at(3, 2)] = 'wall'; // a pillar just below the light
  const lit = light(t, [{ x: 3, y: 1, reach: 3 }]);
  assert.ok(lit[at(3, 1)], 'the source itself');
  assert.ok(lit[at(2, 2)] && lit[at(4, 2)], 'beside the pillar');
  assert.ok(lit[at(3, 2)], 'the pillar, which the light reaches');
  assert.ok(!lit[at(3, 3)] && !lit[at(3, 4)], 'behind the pillar, dark');
  assert.ok(lit[at(1, 3)], 'in reach and in a straight line');
  assert.ok(!lit[at(1, 5)], 'out of reach: 2 across and 4 down is more than 3');
});

test('you see what is lit and in a straight line, and what is beside you in the dark', () => {
  const t = bare();
  const lit = light(t, [{ x: 5, y: 5, reach: 1 }]);
  const seen = litFov(t, 1, 1, lit, 1);
  assert.ok(seen[at(1, 1)] && seen[at(2, 2)] && seen[at(0, 0)], 'yourself and the squares round you');
  assert.ok(!seen[at(3, 3)] && !seen[at(1, 3)], 'dark squares farther off');
  assert.ok(seen[at(5, 5)] && seen[at(4, 5)], 'lit squares across the room');
  // a wall between you and the light hides what it lights
  const u = bare();
  for (const y of [1, 2, 3, 4, 5]) u[at(3, y)] = 'wall';
  assert.ok(!litFov(u, 1, 3, light(u, [{ x: 5, y: 3, reach: 2 }]), 1)[at(5, 3)]);
});

test('the first room: its glowing grass lights itself and round it; the passageways let light in; the rest is dark', () => {
  const g = newGame({ seed: 7, edition: 'esoteric' }); // in the first room, under the hole
  const room = currentRoom(g);
  assert.equal(room.grass, 'glowing');
  assert.deepEqual(room.lanterns, [], 'his drawn room: only its grass and where you come in');
  const lit = roomLight(room);
  for (const y of [1, 2]) for (const x of [1, 2]) assert.ok(lit[at(x, y)], `the grass at ${x},${y} glows`);
  assert.ok(lit[at(3, 3)] && lit[at(3, 1)], 'and a little way round it');
  assert.ok(!lit[at(4, 1)], 'but not far');
  assert.ok(lit[at(0, 3)] && lit[at(6, 3)], 'the two passageways');
  assert.ok(lit[at(1, 3)] && lit[at(5, 3)], 'light comes out of them');
  assert.ok(!lit[at(3, 4)] && !lit[at(3, 5)] && !lit[at(4, 1)], 'under the hole and below it, dark');
  // you land under the hole, at 3,4, in the dark: the glowing grass is seen across the room
  [g.x, g.y] = [5, 5];
  assert.equal(view(g).cells[at(1, 1)].state, 'visible', 'the grass, across the room');
  assert.equal(view(g).cells[at(4, 1)].state, 'unknown', 'dark and never seen');
  [g.x, g.y] = [3, 4];
  act(g, { type: 'wait' });
  assert.equal(view(g).cells[at(3, 5)].state, 'visible', 'beside you');
  // walk away and what you saw is remembered
  act(g, { type: 'move', dir: 'n' });
  act(g, { type: 'move', dir: 'n' });
  assert.equal(view(g).cells[at(3, 5)].state, 'remembered');
});

test('the top room: two lanterns on its top wall, which light it down to the hole; its foot is dark', () => {
  const g = risen();
  const room = currentRoom(g);
  assert.deepEqual(room.lanterns, TOP_FLOOR.lanterns);
  for (const { x, y } of room.lanterns) assert.equal(room.t[at(x, y)], 'wall', 'a lantern hangs on the wall, which stays wall');
  const lit = roomLight(room);
  assert.ok(lit[at(TOP_FLOOR.hole.x, TOP_FLOOR.hole.y)], 'the hole is in the light');
  assert.ok(lit[at(TOP_FLOOR.bed.x, TOP_FLOOR.bed.y)] && lit[at(TOP_FLOOR.chest.x, TOP_FLOOR.chest.y)]);
  assert.ok(!lit[at(3, 5)] && !lit[at(1, 5)], 'the foot of the room is dark');
  const v = view(g);
  const cell = v.cells[at(2, 0)];
  assert.equal(cell.lantern, true);
  assert.equal(v.cells[at(1, 0)].lantern, undefined);
  // drawn: the wall, and his lantern over it in its own ink
  const env = { size: 7, key: v.room.key, style: v.room.style, cells: v.cells };
  const paint = paintEsoteric(cell, 2, 0, env);
  const plain = paintEsoteric({ ...cell, lantern: undefined }, 2, 0, env);
  assert.equal(paint.mask, plain.mask, 'the wall under it is drawn as ever');
  assert.equal(paint.glints, lanternMask());
  assert.match(paint.glintInk, /--sulphur/);
  assert.equal(paint.label, 'lantern');
  // holding on it says its name, his word
  act(g, { type: 'observe', x: 2, y: 0 });
  assert.equal(g.log.at(-1).text, 'lantern');
});

test('his lantern is drawn exactly, 25 by 16, one of his pixels to one, at the foot of the wall square', () => {
  const rows = drawn.lantern.trim().split('\n');
  assert.equal(rows.length, 16);
  assert.equal(Math.max(...rows.map((r) => r.length)), 25);
  assert.ok(rows.every((r) => /^[.#]+$/.test(r)), 'one bit');
  assert.deepEqual(LANTERN_AT, { left: 3, top: 16 });
  const svg = decodeURIComponent(lanternMask());
  assert.match(svg, /viewBox="0 0 32 32"/);
  assert.match(svg, /crispEdges/);
  // every run of his ink is one rectangle, a pixel high, where he put it
  const runs = rows.flatMap((r) => [...r.matchAll(/#+/g)]).length;
  assert.equal(svg.match(/M[\d.]+ [\d.]+h/g).length, runs);
});

test('lanterns hang on a straight run of wall over open ground, never beside a gap; below the first floor, by chance', () => {
  let rooms = 0;
  let lanterns = 0;
  for (let seed = 1; seed <= 60; seed++) {
    for (const depth of [1, 2, 3]) {
      const level = makeLevel(makeRng(seed), depth, 'esoteric');
      const again = makeLevel(makeRng(seed), depth, 'esoteric');
      level.rooms.forEach((room, k) => {
        assert.deepEqual(room.lanterns, again.rooms[k].lanterns, 'the same seed, the same lanterns');
        assert.ok(room.lanterns.length <= 1);
        for (const { x, y } of room.lanterns) {
          assert.ok(lanternSpots(room.t).some(([sx, sy]) => sx === x && sy === y));
          assert.equal(room.t[at(x, y)], 'wall');
          assert.ok(['floor', 'grass'].includes(room.t[at(x, y + 1)]), 'over open ground');
          assert.ok(room.t[at(x - 1, y)] === 'wall' && room.t[at(x + 1, y)] === 'wall', 'wall either side');
        }
        if (depth >= 2) {
          rooms++;
          lanterns += room.lanterns.length;
        }
      });
      if (depth === 1) {
        assert.deepEqual(level.rooms[0].lanterns, [], 'the first room: none');
        assert.deepEqual(level.rooms[1].lanterns, [], 'her room: none');
        assert.equal(level.rooms[2].lanterns.length, 1, 'the toad’s room: one');
      }
    }
  }
  const share = lanterns / rooms;
  assert.ok(share > CONFIG.light.lanternChance - 0.2 && share < CONFIG.light.lanternChance + 0.1, `about half the rooms: ${share}`);
  // the original has no lanterns and no dark
  const original = makeLevel(makeRng(5), 2, 'original');
  assert.ok(original.rooms.every((r) => r.lanterns.length === 0));
});

test('the toad in the dark: you do not see it, but it sees you', () => {
  const g = newGame({ seed: 7, edition: 'esoteric' });
  const room = currentRoom(g);
  [g.x, g.y] = [1, 5];
  assert.equal(room.t[at(4, 5)], 'floor');
  const toad = putToad(g, 4, 5, true);
  toad.key = false;
  assert.equal(view(g).cells[at(4, 5)].thing, null, 'asleep in the dark, not drawn');
  act(g, { type: 'move', dir: 'e' });
  assert.equal(view(g).cells[at(4, 5)].thing, null, 'two squares off, still not');
  act(g, { type: 'move', dir: 'e' }); // now beside it
  assert.equal(view(g).cells[at(4, 5)].thing?.kind, 'toad', 'beside you, you make it out');
  // awake in the dark, it still comes for you
  const h = newGame({ seed: 7, edition: 'esoteric' });
  [h.x, h.y] = [1, 5];
  const awake = putToad(h, 4, 5, false);
  awake.key = false;
  assert.equal(view(h).cells[at(4, 5)].thing, null);
  act(h, { type: 'wait' });
  assert.deepEqual(currentRoom(h).toad.lastSeen, { x: 1, y: 5 }, 'it saw you, in the dark');
});

test('the archived original has no dark: all in a straight line is seen', () => {
  for (const seed of [3, 7, 11]) {
    const g = newGame({ seed, edition: 'original' });
    const room = currentRoom(g);
    const inLine = frame(room.t, fov(room.t, g.x, g.y));
    view(g).cells.forEach((c, i) => assert.equal(c.state === 'visible', inLine[i]));
  }
});
