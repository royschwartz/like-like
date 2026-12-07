// Light (December 2): "I want you to program in light sources. Glowing grass is a light source,
// which doesn't illuminate behind obstacles. there are also lanterns that are attached to walls
// (see this attachment)", "light also comes out passageways between rooms".

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, act, view, currentRoom, roomLight, roomTint } from '../src/game.js';
import { makeLevel, lanternSpots, TOP_FLOOR, setFurniture } from '../src/gen.js';
import { light, litFov, fov, frame } from '../src/fov.js';
import { makeRng } from '../src/rng.js';
import { CONFIG } from '../src/config.js';
import { TEXT } from '../src/text.js';
import { paintEsoteric } from '../esoteric/edition.js';
import { drawn, lanternMask, lanternGrid, lanternTop, LANTERN_HALVED } from '../esoteric/symbols.js';
import { terrainMask } from '../esoteric/terrain.js';
import { inkGrid } from '../esoteric/pixels.js';
import { coarseDrawing, inkRows } from '../esoteric/coarse.js';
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
  // the chest and the closet where they first were, by the top wall (in a game: random places)
  setFurniture(g.level.rooms[0], { chest: TOP_FLOOR.chest, closet: TOP_FLOOR.closet });
  g.level.rooms[0].seen.fill(false);
  for (let k = 0; k < 4; k++) act(g, { type: 'next' });
  act(g, { type: 'choose', index: 0 }); // rise from your bed
  act(g, { type: 'choose', index: 0 }); // rise!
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

test('the top room: two lanterns, one on either side of it, which light it all but its corners', () => {
  const g = risen();
  const room = currentRoom(g);
  assert.deepEqual(room.lanterns, TOP_FLOOR.lanterns);
  for (const { x, y } of room.lanterns) assert.equal(room.t[at(x, y)], 'wall', 'a lantern hangs on the wall, which stays wall');
  const lit = roomLight(room);
  assert.ok(lit[at(TOP_FLOOR.hole.x, TOP_FLOOR.hole.y)], 'the hole is in the light');
  assert.ok(lit[at(TOP_FLOOR.bed.x, TOP_FLOOR.bed.y)] && lit[at(TOP_FLOOR.chest.x, TOP_FLOOR.chest.y)]);
  // "for the starting chamber one torch on either side of the chamber" (December 3)
  assert.deepEqual(room.lanterns, [{ x: 0, y: 3 }, { x: 6, y: 3 }]);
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
  for (let seed = 1; seed <= 40; seed++) {
    for (const depth of [0, 1, 2, 3]) {
      for (const room of makeLevel(makeRng(seed), depth, 'esoteric').rooms) {
        for (const { x, y } of room.lanterns) {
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
  assert.ok(n > 100);
  // in the caves a wall with a lantern is a swell, never a hollow, so there is room under it
  const cells = bare().map((t) => ({ t }));
  for (let key = 0; key < 64; key++) {
    const wall = inkGrid(terrainMask('wall', 2, 0, cells, 7, key, null, true));
    assert.ok(lanternTop(wall) + lanternGrid.length <= 32);
  }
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
  const drop = page(TEXT.item.drop);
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
  act(g, { type: 'choose', index: view(g).event.options.findIndex((o) => o.label === TEXT.item.unequip) });
  assert.equal(torch.at, 'holster');
  assert.ok(!torch.lit);
});


// December 3: "a chest would be deemed below lantern level but a closet not. keep that in mind
// for these interactions".
test('tall things block light and sight: the closet does, the chest does not', () => {
  for (const [thing, blocks] of [['closet', true], ['chest', false], ['bed', false]]) {
    const t = bare();
    t[at(3, 2)] = thing;
    const lit = light(t, [{ x: 3, y: 0, reach: 6 }]);
    assert.ok(lit[at(3, 2)], `${thing}: the light reaches it`);
    assert.equal(lit[at(3, 4)], !blocks, `${thing}: behind it`);
    assert.equal(fov(t, 3, 1)[at(3, 4)], !blocks, `${thing}: seen past`);
  }
  // in the top room: pushed out from the wall, the closet throws a shadow where it stands
  // (by the left lantern alone: the two light the room from either side)
  const g = risen();
  const room = currentRoom(g);
  room.lanterns = [{ x: 0, y: 3 }];
  const before = roomLight(room);
  // pulled a square out from under it, then pushed another from above (only straight)
  [g.x, g.y] = [TOP_FLOOR.closet.x, TOP_FLOOR.closet.y + 1];
  act(g, { type: 'ability', id: 'pull:closet' });
  [g.x, g.y] = [TOP_FLOOR.closet.x, TOP_FLOOR.closet.y];
  act(g, { type: 'ability', id: 'push:closet' });
  assert.deepEqual([room.closet.x, room.closet.y], [3, 3]);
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

// December 3: "all magic entities will give off some amount of light but sometimes only 1 sq or
// 2 sq radius. living beings like monsters don't give off light, though sometimes they do, eg
// the mother/cloaked woman gives off a bright magenta light".
test('the bust gives off a little light, the mother a bright magenta one, the toad none', () => {
  const dark = () => ({ t: bare(), lanterns: [] });
  // the bust: the squares round it
  const bust = { ...dark(), statue: { x: 3, y: 3 } };
  bust.t[at(3, 3)] = 'statue';
  const lit = roomLight(bust);
  assert.ok(lit[at(2, 2)] && lit[at(4, 3)] && lit[at(3, 4)], 'beside it');
  assert.ok(!lit[at(5, 3)] && !lit[at(3, 5)], 'two squares off: dark');
  assert.ok(roomTint(bust).every((c) => c === null), 'its light has no colour');
  // the mother, in her gap in the wall
  const hers = { ...dark(), mother: { x: 0, y: 3 } };
  hers.t[at(0, 3)] = 'door';
  const glow = roomLight(hers);
  const tint = roomTint(hers);
  assert.ok(glow[at(3, 3)] && glow[at(2, 5)], 'three squares in');
  assert.equal(tint[at(3, 3)], 'magenta');
  assert.equal(tint[at(5, 3)], null, 'not across the room');
  assert.ok(CONFIG.light.mother > CONFIG.light.statue, 'bright');
  // the toad lights nothing
  const toads = { ...dark(), toad: { x: 3, y: 3, asleep: true } };
  assert.ok(roomLight(toads).every((c) => !c));
  // on the screen: the ground and walls in her light are magenta while you see them
  const g = newGame({ edition: 'esoteric', seed: 19 });
  for (const dir of ['n', 'w', 'w', 'w']) act(g, { type: 'move', dir });
  assert.ok(currentRoom(g).mother, 'her room');
  act(g, { type: 'travel', x: 1, y: 3 });
  for (let i = 0; i < 7 && g.going; i++) act(g, { type: 'continue' });
  const v = view(g);
  const env = { size: 7, key: v.room.key, style: v.room.style, cells: v.cells };
  const m = currentRoom(g).mother;
  const near = v.cells.map((c, i) => ({ c, x: i % 7, y: Math.floor(i / 7) })).filter(({ c }) => c.tint === 'magenta');
  assert.ok(near.length > 4);
  assert.ok(near.every(({ c }) => c.state === 'visible'));
  const floor = near.find(({ c }) => c.t === 'floor' && !c.thing);
  assert.equal(paintEsoteric(floor.c, floor.x, floor.y, env).fg, 'var(--light-magenta)');
  assert.equal(paintEsoteric(v.cells[m.y * 7 + m.x], m.x, m.y, env).fg, 'var(--mother)', 'she keeps her own colour');
});
