// Light (December 2): "I want you to program in light sources. Glowing grass is a light source,
// which doesn't illuminate behind obstacles. there are also lanterns that are attached to walls
// (see this attachment)", "light also comes out passageways between rooms".

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, act, view, currentRoom, roomLight, roomTint } from '../src/game.js';
import { buildDungeon } from '../src/levels/load.js';
import { fxOf, terrainKind } from '../src/core/world.js';
import { light, litFov, fov, frame } from '../src/fov.js';
import { makeRng } from '../src/rng.js';
import { CONFIG } from '../src/config.js';
import { TEXT } from '../src/text.js';
import { paintEsoteric } from '../esoteric/edition.js';
import { drawn, lanternMask, lanternGrid, lanternTop, LANTERN_HALVED } from '../esoteric/symbols.js';
import { terrainMask } from '../esoteric/terrain.js';
import { inkGrid } from '../esoteric/pixels.js';
import { coarseDrawing, inkRows } from '../esoteric/coarse.js';
import { putToad, masksOf, TOP_FLOOR, darkRoom } from './helpers.mjs';

// What blocks sight and light in a terrain array (fov.js takes these: ARCHITECTURE.md 2.9).
const opaque = (t) => masksOf(t).opaque;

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
  act(g, { type: 'choose', index: 0 }); // rise from your bed
  act(g, { type: 'choose', index: 0 }); // rise!
  return g;
}

test('a light lights what it has a straight line to, within its reach, and nothing behind a wall', () => {
  const t = bare();
  t[at(3, 2)] = 'wall'; // a pillar just below the light
  const lit = light(opaque(t), [{ x: 3, y: 1, reach: 3 }]);
  assert.ok(lit[at(3, 1)], 'the source itself');
  assert.ok(lit[at(2, 2)] && lit[at(4, 2)], 'beside the pillar');
  assert.ok(lit[at(3, 2)], 'the pillar, which the light reaches');
  assert.ok(!lit[at(3, 3)] && !lit[at(3, 4)], 'behind the pillar, dark');
  assert.ok(lit[at(1, 3)], 'in reach and in a straight line');
  assert.ok(!lit[at(1, 5)], 'out of reach: 2 across and 4 down is more than 3');
});

test('you see what is lit and in a straight line, and what is beside you in the dark', () => {
  const t = bare();
  const lit = light(opaque(t), [{ x: 5, y: 5, reach: 1 }]);
  const seen = litFov(opaque(t), 1, 1, lit, 1);
  assert.ok(seen[at(1, 1)] && seen[at(2, 2)] && seen[at(0, 0)], 'yourself and the squares round you');
  assert.ok(!seen[at(3, 3)] && !seen[at(1, 3)], 'dark squares farther off');
  assert.ok(seen[at(5, 5)] && seen[at(4, 5)], 'lit squares across the room');
  // a wall between you and the light hides what it lights
  const u = bare();
  for (const y of [1, 2, 3, 4, 5]) u[at(3, y)] = 'wall';
  assert.ok(!litFov(opaque(u), 1, 3, light(opaque(u), [{ x: 5, y: 3, reach: 2 }]), 1)[at(5, 3)]);
});

test('the room you land in: its glowing grass lights itself and round it, and a lantern; the passageways let light in', () => {
  const g = newGame({ seed: 7, edition: 'esoteric' }); // in the soft grass room, under the hole
  const room = currentRoom(g);
  assert.equal(room.grass, 'glowing');
  assert.deepEqual(room.lanterns, [{ x: 1, y: 0, lit: true }]);
  // glowing grass and plain, checkered: only the glowing lights
  const glowing = Object.entries(room.grassAt).filter(([, k]) => k === 'glowing').map(([i]) => Number(i));
  const plain = Object.entries(room.grassAt).filter(([, k]) => k === null).map(([i]) => Number(i));
  assert.ok(glowing.length > 5 && plain.length > 5);
  const byGrass = roomLight({ ...room, lanterns: [], t: room.t.map((c) => (c === 'door' ? 'wall' : c)) });
  for (const i of glowing) assert.ok(byGrass[i], `the grass at ${i % 7},${Math.floor(i / 7)} glows`);
  // plain grass gives no light of its own
  const none = roomLight({ ...room, lanterns: [], grassAt: Object.fromEntries(Object.keys(room.grassAt).map((i) => [i, null])), t: room.t.map((c) => (c === 'door' ? 'wall' : c)) });
  assert.ok(none.every((c) => !c));
  const lit = roomLight(room);
  assert.ok(lit[at(0, 3)] && lit[at(6, 3)] && lit[at(3, 0)] && lit[at(3, 6)], 'the passageways');
  for (let y = 1; y < 6; y++) for (let x = 1; x < 6; x++) assert.ok(lit[at(x, y)], `${x},${y} in the light`);
  // you land under the hole, at 3,4, on dirt, and see the room
  assert.equal(room.t[at(3, 4)], 'floor');
  assert.equal(view(g).cells[at(1, 1)].state, 'visible', 'the grass, across the room');
  // walk away and what you saw is remembered
  act(g, { type: 'move', dir: 'n' });
  act(g, { type: 'move', dir: 'e' });
  act(g, { type: 'move', dir: 'e' });
  act(g, { type: 'move', dir: 'e' });
  assert.equal(g.room, 5, 'east, into the worm ground');
  assert.ok(g.level.places[4].seen[at(3, 4)], 'the room you left is remembered');
  assert.equal(view(g).cells[at(5, 5)].state, 'visible', 'the worm ground, lit by its lantern');
});

test('the top room: two lanterns, one on either side of it, which light it all but its corners', () => {
  const g = risen();
  const room = currentRoom(g);
  assert.deepEqual(room.lanterns, TOP_FLOOR.lanterns);
  for (const { x, y } of room.lanterns) assert.equal(room.t[at(x, y)], 'wall', 'a lantern hangs on the wall, which stays wall');
  const lit = roomLight(room);
  assert.ok(lit[at(TOP_FLOOR.hole.x, TOP_FLOOR.hole.y)], 'the hole is in the light');
  assert.ok(lit[at(TOP_FLOOR.bed.x, TOP_FLOOR.bed.y)] && lit[at(TOP_FLOOR.chest.x, TOP_FLOOR.chest.y)]);
  // "for the starting chamber one torch on either side of the chamber" (December 3)
  assert.deepEqual(room.lanterns.map(({ x, y }) => [x, y]), [[0, 3], [6, 3]]);
  for (let y = 1; y < 6; y++) for (let x = 1; x < 6; x++) assert.ok(lit[at(x, y)], `${x},${y} in the light`);
  const v = view(g);
  const cell = v.cells[at(0, 3)];
  assert.equal(cell.lantern, true);
  assert.equal(v.cells[at(0, 2)].lantern, undefined);
  // drawn: the wall, and his lantern over it in its own ink
  const env = { size: 7, key: v.room.key, style: v.room.style, cells: v.cells };
  const paint = paintEsoteric(cell, 0, 3, env);
  const plain = paintEsoteric({ ...cell, lantern: undefined }, 0, 3, env);
  // set in the wall's line, which is left empty where it sits (December 3: "push the lanterns
  // in a little bit more too"): the wall elsewhere is drawn as ever
  const [hung, bare32] = [inkGrid(paint.mask), inkGrid(plain.mask)];
  assert.equal(hung.length, 64, 'a wall’s drawing is on a square twice its own');
  for (let r = 0; r < 64; r++) for (let c = 0; c < 64; c++) {
    const set = r >= 16 + 9 && r < 16 + 9 + 13;
    assert.equal(hung[r][c], set ? false : bare32[r][c], `the wall at ${c},${r}`);
  }
  assert.equal(paint.wide, 2);
  assert.equal(paint.glintsWide, 2);
  assert.equal(paint.glints, lanternMask(paint.mask, 'w'), 'in the left wall, upright');
  assert.equal(paintEsoteric(v.cells[at(6, 3)], 6, 3, env).glints, lanternMask(paintEsoteric(v.cells[at(6, 3)], 6, 3, env).mask, 'e'));
  assert.match(paint.glintInk, /--sulphur/);
  assert.equal(paint.label, 'lantern');
  // holding on it says its name, his word
  act(g, { type: 'observe', x: 0, y: 3 });
  assert.equal(g.log.at(-1).text, 'lantern');
});

test('his lantern, cut exactly, 25 by 16, is shown at half that, one bit: "much smaller 50% at least"', () => {
  const rows = drawn.lantern.trim().split('\n');
  assert.equal(rows.length, 16);
  assert.equal(Math.max(...rows.map((r) => r.length)), 25);
  assert.ok(rows.every((r) => /^[.#]+$/.test(r)), 'one bit');
  assert.equal(LANTERN_HALVED, 2);
  assert.deepEqual(lanternGrid, coarseDrawing(inkRows(drawn.lantern.trim()), 2), 'two of his pixels to one, by the closet’s rule');
  assert.equal(lanternGrid[0].length, 13);
  assert.equal(lanternGrid.length, 8);
  const svg = decodeURIComponent(lanternMask(null));
  assert.match(svg, /viewBox="0 0 32 32"/);
  assert.match(svg, /crispEdges/);
});

test('every lantern touches the wall it hangs on, and never crosses its line', () => {
  let n = 0;
  const seed = 'the dungeon';
  for (const level of buildDungeon()) {
    const depth = level.depth;
    {
      for (const room of level.rooms) {
        // the built drawing places a lantern in a cave's top wall and in the chamber's side walls;
        // the level pictures hang them in every wall, which wave A art places (NOTES.md, F2)
        const drawnFor = ({ x, y }) => (room.style === 'tiled' ? x === 0 || x === 6 : y === 0);
        for (const { x, y } of room.lanterns.filter(drawnFor)) {
          const cells = room.t.map((t) => ({ t, lantern: t === 'wall' && room.lanterns.some((l) => l.x === x && l.y === y) }));
          const paint = paintEsoteric({ ...cells[at(x, y)], state: 'visible', lantern: true }, x, y, { size: 7, key: room.key, style: room.style ?? null, cells });
          const wall = inkGrid(paint.mask);
          const lamp = inkGrid(paint.glints);
          // in the top room both on a square twice the wall's, the wall's own in its middle:
          // its wall lies along the edge of the open ground (December 3, the walls pushed in).
          // In the caves, on the wall's own square, as ever.
          const tiled = room.style === 'tiled';
          assert.equal(paint.wide, tiled ? 2 : undefined);
          assert.equal(paint.glintsWide, tiled ? 2 : undefined);
          assert.equal(lamp.length, tiled ? 64 : 32);
          assert.equal(wall.length, tiled ? 64 : 32);
          let touches = false;
          const cols = [];
          for (let r = 0; r < lamp.length; r++) {
            for (let c = 0; c < lamp.length; c++) {
              if (!lamp[r][c]) continue;
              cols.push(c);
              assert.ok(!wall[r][c], `seed ${seed}, floor ${depth}: the lantern crosses the wall at ${c},${r}`);
              if (wall[r - 1]?.[c] || wall[r][c - 1] || wall[r][c + 1]) touches = true;
            }
          }
          if (room.style === 'tiled') {
            // set in the top room's line, where the line is left empty: across the same pixels
            const line = [];
            wall.forEach((row) => row.forEach((on, c) => on && line.push(c)));
            assert.ok(Math.min(...cols) <= Math.min(...line) && Math.max(...cols) >= Math.max(...line) - 1, `seed ${seed}: the lantern at ${x},${y} is in the line`);
          } else assert.ok(touches, `seed ${seed}, floor ${depth}: the lantern at ${x},${y} touches its wall`);
          n++;
        }
      }
    }
  }
  assert.ok(n >= 10, `${n} lanterns`);
  // in the caves a wall with a lantern is a swell, never a hollow, so there is room under it
  const cells = bare().map((t) => ({ t }));
  for (let key = 0; key < 64; key++) {
    const wall = inkGrid(terrainMask('wall', 2, 0, cells, 7, key, null, true));
    assert.ok(lanternTop(wall) + lanternGrid.length <= 32);
  }
});

test('lanterns hang where the level files set them, in a wall over open ground; every room of level 1 has one', () => {
  const levels = buildDungeon();
  let lanterns = 0;
  for (const level of levels) {
    for (const room of level.rooms) {
      for (const { x, y, lit } of room.lanterns) {
        lanterns++;
        assert.equal(room.t[at(x, y)], 'wall', `level ${level.depth}: a lantern on a wall`);
        assert.equal(lit, true);
        // open ground: any you may stand on that is not a way or a thing (sand, bones, water...)
        const beside = [[0, -1], [1, 0], [0, 1], [-1, 0]].some(([dx, dy]) => {
          const k = terrainKind(room.t[at(x + dx, y + dy)] ?? 'void');
          return k.walk && !k.bump && !k.passage;
        });
        assert.ok(beside, `level ${level.depth} ${room.id}: over open ground at ${x},${y}`);
      }
    }
  }
  assert.ok(levels[1].rooms.every((r) => r.lanterns.length >= 1), 'level 1: a lantern in every room');
  assert.equal(levels[0].rooms[0].lanterns.length, 2);
  assert.ok(levels[4].rooms.every((r) => !r.lanterns.length), 'level 4, the black sand: none');
  assert.ok(lanterns >= 40);
});

test('the toad in the dark: you do not see it, but it sees you', () => {
  const g = newGame({ seed: 7, edition: 'esoteric' });
  const room = darkRoom(g);
  [g.x, g.y] = [1, 5];
  assert.equal(room.t[at(4, 5)], 'floor');
  const toad = putToad(g, 4, 5, true);
  toad.carries = [];
  assert.equal(view(g).cells[at(4, 5)].thing, null, 'asleep in the dark, not drawn');
  act(g, { type: 'move', dir: 'e' });
  assert.equal(view(g).cells[at(4, 5)].thing, null, 'two squares off, still not');
  act(g, { type: 'move', dir: 'e' }); // now beside it
  assert.equal(view(g).cells[at(4, 5)].thing?.key, 'goldenToad', 'beside you, you make it out');
  // awake in the dark, it still comes for you
  const h = newGame({ seed: 7, edition: 'esoteric' });
  darkRoom(h);
  [h.x, h.y] = [1, 5];
  const awake = putToad(h, 4, 5, false);
  awake.carries = [];
  assert.equal(view(h).cells[at(4, 5)].thing, null);
  act(h, { type: 'wait' });
  assert.deepEqual(awake.lastSeen, { x: 1, y: 5 }, 'it saw you, in the dark');
});

// "yes torch lights you can light it on lanterns" (December 2)
function withTorch(g) {
  g.items.push({ key: 'torch', at: 'hand', inHand: true });
  return g.items.at(-1);
}

test('the torch: lit at a lantern beside you, it lights round you while it is in your hands', () => {
  const g = risen();
  const room = currentRoom(g);
  const torch = withTorch(g);
  const ids = () => view(g).abilities.map((a) => a.id);
  [g.x, g.y] = [3, 4]; // by the hole, no lantern beside you
  assert.ok(!ids().includes('light'));
  [g.x, g.y] = [1, 3]; // beside the left lantern
  assert.ok(ids().includes('light'));
  assert.equal(view(g).abilities.find((a) => a.id === 'light').label, 'light torch');
  const turn = g.turn;
  act(g, { type: 'ability', id: 'light' });
  assert.equal(torch.lit, true);
  assert.equal(g.turn, turn + 1, 'it takes a turn');
  assert.ok(!ids().includes('light'), 'lit, there is nothing more to light');
  // diagonally beside a lantern will do too
  torch.lit = false;
  [g.x, g.y] = [1, 2];
  assert.ok(ids().includes('light'));
  torch.lit = true;
  // with the lanterns gone, the foot of the room is dark, and it lights round you
  room.lanterns = [];
  [g.x, g.y] = [1, 5];
  act(g, { type: 'wait' });
  assert.ok(!roomLight(room)[at(3, 5)], 'the foot of the room is dark');
  assert.equal(view(g).cells[at(3, 5)].state, 'visible', 'two squares off, lit by the torch');
  torch.lit = false;
  assert.equal(view(g).cells[at(3, 5)].state, 'remembered', 'unlit, it is dark again');
  // no torch in your hands, nothing to light
  const h = risen();
  [h.x, h.y] = [2, 1];
  assert.ok(!view(h).abilities.some((a) => a.id === 'light'));
});

test('a lit torch goes out when it leaves your hands', () => {
  const g = risen();
  const torch = withTorch(g);
  torch.lit = true;
  [g.x, g.y] = [2, 2]; // off the bed
  // dropped and taken up again
  const i = g.items.indexOf(torch);
  act(g, { type: 'menu', id: 'inv' });
  const page = (label) => view(g).event.options.findIndex((o) => o.label === label);
  act(g, { type: 'choose', index: i });
  assert.ok(view(g).event, 'its page');
  const drop = page(TEXT.items.item.drop);
  assert.notEqual(drop, -1);
  act(g, { type: 'choose', index: drop });
  assert.ok(!g.items.some((it) => it.key === 'torch'));
  act(g, { type: 'back' });
  act(g, { type: 'move', dir: 'e' });
  act(g, { type: 'move', dir: 'w' });
  const again = g.items.find((it) => it.key === 'torch');
  assert.ok(again, 'taken up again');
  assert.ok(!again.lit, 'it went out');
});

test('a lit torch put away in a holster goes out', () => {
  const g = risen();
  g.items.push({ key: 'belt', at: 'worn', inHand: false });
  const torch = withTorch(g);
  torch.lit = true;
  act(g, { type: 'menu', id: 'inv' });
  act(g, { type: 'choose', index: g.items.indexOf(torch) });
  act(g, { type: 'choose', index: view(g).event.options.findIndex((o) => o.label === TEXT.items.item.unequip) });
  assert.equal(torch.at, 'holster');
  assert.ok(!torch.lit);
});


// December 3: "a chest would be deemed below lantern level but a closet not. keep that in mind
// for these interactions".
test('tall things block light and sight: the closet does, the chest does not', () => {
  for (const [thing, blocks] of [['closet', true], ['chest', false], ['bed', false]]) {
    const t = bare();
    t[at(3, 2)] = thing;
    const lit = light(opaque(t), [{ x: 3, y: 0, reach: 6 }]);
    assert.ok(lit[at(3, 2)], `${thing}: the light reaches it`);
    assert.equal(lit[at(3, 4)], !blocks, `${thing}: behind it`);
    assert.equal(fov(opaque(t), 3, 1)[at(3, 4)], !blocks, `${thing}: seen past`);
  }
  // in the top room: pushed out from the wall, the closet throws a shadow where it stands
  // (by the left lantern alone: the two light the room from either side)
  const g = risen();
  const room = currentRoom(g);
  room.lanterns = [{ x: 0, y: 3, lit: true }];
  const before = roomLight(room);
  // pulled a square out from under it, then pushed another from above (only straight)
  [g.x, g.y] = [TOP_FLOOR.closet.x, TOP_FLOOR.closet.y + 1];
  act(g, { type: 'ability', id: 'pull:closet' });
  [g.x, g.y] = [TOP_FLOOR.closet.x, TOP_FLOOR.closet.y];
  act(g, { type: 'ability', id: 'push:closet' });
  assert.deepEqual([fxOf(room, 'closet').x, fxOf(room, 'closet').y], [3, 3]);
  const after = roomLight(room);
  const lost = before.map((was, i) => was && !after[i]).filter(Boolean).length;
  assert.ok(lost > 0, 'some of the room is in its shadow now');
  // the chest in the same place throws none
  const h = risen();
  const other = currentRoom(h);
  other.t[at(5, 1)] = 'floor';
  other.t[at(3, 1)] = 'floor';
  other.t[at(3, 3)] = 'chest';
  const plain = roomLight({ ...other, t: other.t.map((c) => (c === 'chest' ? 'floor' : c)) });
  assert.deepEqual(roomLight(other), plain);
});

// December 3: "living beings like monsters don't give off light" (the bust's light and the
// mother's went with the story layer, December 6).
test('the toad gives off no light, and no room\'s light has a colour now', () => {
  const dark = () => ({ t: bare(), lanterns: [] });
  const toads = { ...dark(), animals: [{ kind: 'goldenToad', x: 3, y: 3, asleep: true }] };
  assert.ok(roomLight(toads).every((c) => !c));
  assert.ok(roomTint(toads).every((c) => c === null));
});
