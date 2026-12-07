// How the squares the systems now make are drawn (ARCHITECTURE.md section 5, wave A art): the
// new grounds, walls, waters, fires, gases and fixtures, by their terrain key or their glyph's
// drawing. Everything is his: the drawings of December 6 (drawings.js) cut, turned, flipped and
// put in order, or the drawings already in the game in another colour (the join's section 6: sand
// is the dirt dot in light yellow, straw the grass in light yellow). A system's glyph colour wins
// over the colour here; the shape is the art's.
//
// Every choice of cut and turn comes from where the square is, so a room is drawn the same every
// time; fire and gas move with the turn, by turning and flipping his drawing (one bit, no fade).
//
// lookOf(t): the look for a terrain key, or null.
// paintLook(look, cell, x, y, env): { mask, glints?, glintColor?, color?, ink?, char?, under? }.
// overLayer(glyph, x, y, env): an over glyph as { mask } or null (water, fire, gas, thorns...).

import { drawingMask, drawingId, drawingGrid, windowGrid, arrangedMask, squareMask, turnGrid, DRAWN } from './drawings.js';
import { terrainMask, grassMasks, PIPS } from './terrain.js';
import { coarseDrawing, rowsOf } from './coarse.js';
import { stamp, inkMask } from './ink.js';

// ---- variance ------------------------------------------------------------------------------------
function stir(a, b, c) {
  let h = Math.imul(a + 11, 0x9e3779b1) ^ Math.imul(b + 5, 0x85ebca6b) ^ Math.imul(c + 13, 0xc2b2ae35);
  h ^= h >>> 15;
  h = Math.imul(h, 0x2c1b3c6d);
  h ^= h >>> 12;
  return h >>> 0;
}
const pick = (list, h) => list[h % list.length];

// ---- what stands as wall -------------------------------------------------------------------------
// Everything that is drawn as part of a room's ring, for which way a wall's line runs.
export const WALL_KINDS = new Set(['wall', 'windingWall', 'thornyWall', 'crystalWall', 'nostril', 'rift', 'spring', 'greatDoor']);
const JOINS = new Set([...WALL_KINDS, 'door', 'golddoor', 'opendoor', 'stairs', 'upstairs']);
const N = 1, E = 2, S = 4, W = 8;
export function edgesOf(x, y, cells, size) {
  const at = (cx, cy) => (cx < 0 || cy < 0 || cx >= size || cy >= size ? null : cells?.[cy * size + cx]?.t ?? null);
  return (JOINS.has(at(x, y - 1)) ? N : 0) | (JOINS.has(at(x + 1, y)) ? E : 0) |
    (JOINS.has(at(x, y + 1)) ? S : 0) | (JOINS.has(at(x - 1, y)) ? W : 0);
}

// ---- the three new walls (the join: 6, 7, 18, 23 the winding wall; 17 the thorny; 37 the
// crystalline) --------------------------------------------------------------------------------------
// The thorny and the crystalline walls are upright drawings, taller than a square: a wall's square
// is a window of one, as tall as the square, its ink in the middle across, a window further down
// it for each square (chosen by where the square is), turned a quarter for a wall that runs across.
// A corner, a join and an end are the halves of windows that meet in the middle.
const STRIPS = { thornyWall: 17, crystalWall: 37 };
function stripWindow(id, along, turn) {
  // the drawing upright (turn 0) or lying across (90); the window in the middle of it across
  const grid = drawingGrid(id);
  const [w, h] = turn ? [grid.length, grid[0].length] : [grid[0].length, grid.length];
  const room = turn ? w - DRAWN : h - DRAWN; // how far the window can move along it
  const at = Math.max(0, Math.round(room * along));
  const across = Math.round(((turn ? h : w) - DRAWN) / 2);
  return turn ? windowGrid(id, at, across, { turn }) : windowGrid(id, across, at, { turn });
}

// The winding wall: his four long wavy lines (6, 7, 18, 23), windows of them in which the line
// runs through the square from the middle of one side to the middle of the other (a run), or of
// one side to the middle of the next (a corner), found by looking along each line (Claude's
// choice, by rule: the line meets each side it reaches within a quarter of the middle, and no other
// side). [drawing, turn, x, y] in his pixels of the drawing turned. A run goes top to bottom and a
// corner top to right as found; they are turned to fit.
const WINDING_RUNS = [[18, 90, -48, -6], [18, 90, -33, -6], [18, 90, -39, 9], [18, 90, -24, 9], [23, 0, -39, -6], [23, 0, -42, 9], [23, 0, -39, 24], [23, 90, -33, 75], [23, 90, -36, 90], [23, 90, -21, 90], [23, 90, -21, 105]];
const WINDING_CORNERS = [[6, 0, -39, -6], [6, 0, -24, 3], [6, 0, -9, 6], [6, 0, 6, 6], [6, 0, -9, 21], [6, 0, 6, 21], [6, 0, 21, 54], [6, 0, 36, 57], [6, 0, 78, 69], [6, 0, 69, 84], [6, 90, -39, 108], [6, 90, -24, 114], [6, 90, -48, 129], [6, 90, -33, 129], [7, 90, -12, 3], [7, 90, -12, 18], [7, 90, 33, 45], [7, 90, 48, 45], [7, 90, 24, 60], [7, 90, 39, 60], [18, 90, -42, 60], [18, 90, -27, 60], [18, 90, -48, 75], [18, 90, -33, 75], [23, 0, -21, 69], [23, 0, -36, 72], [23, 0, -21, 84]];
const win = ([id, turn, x, y]) => windowGrid(id, x, y, { turn });

// The shown grid turned a quarter `q` times clockwise, flipped first.
const spun = (grid, q, flip = false) => turnGrid(grid, q * 90, flip);
const half = (grid, side) => grid.map((row, y) => row.map((on, x) => on && (side === N ? y < 16 : side === S ? y >= 16 : side === W ? x < 16 : x >= 16)));
const union = (...grids) => grids[0].map((row, y) => row.map((_, x) => grids.some((g) => g[y][x])));
const blank = () => Array.from({ length: 32 }, () => new Array(32).fill(false));

// A run upright (top to bottom), for this square.
function runOf(kind, h) {
  if (kind === 'windingWall') {
    const g = win(pick(WINDING_RUNS, h));
    // turned half round or flipped across, it still runs top to bottom
    return spun(g, (h >>> 4) & 1 ? 2 : 0, !!((h >>> 5) & 1));
  }
  const g = stripWindow(STRIPS[kind], ((h >>> 3) % 5) / 4, 0);
  return (h >>> 6) & 1 ? spun(g, 0, true) : g;
}

const walls = new Map();
export function variantWallGrid(kind, x, y, cells, size, key) {
  const edges = edgesOf(x, y, cells, size);
  const h = stir(x, y, key | 0);
  const memo = `${kind}|${edges}|${h % 97}`;
  if (walls.has(memo)) return walls.get(memo);
  let grid;
  const corner = { [N | E]: 0, [E | S]: 1, [S | W]: 2, [W | N]: 3 };
  if (edges === (N | S) || edges === 0) grid = runOf(kind, h);
  else if (edges === (E | W)) grid = spun(runOf(kind, h), 1);
  else if (kind === 'windingWall' && corner[edges] != null) grid = spun(win(pick(WINDING_CORNERS, h)), corner[edges]);
  else {
    // halves meeting in the middle: an end, a corner of the upright walls, a join
    const parts = [N, E, S, W].filter((side) => edges & side).map((side, i) => {
      const run = runOf(kind, stir(h, side, i));
      return side === N || side === S ? half(run, side) : half(spun(run, 1), side);
    });
    grid = parts.length ? union(...parts) : blank();
  }
  walls.set(memo, grid);
  return grid;
}
export function variantWallMask(kind, x, y, cells, size, key) {
  return squareMask(variantWallGrid(kind, x, y, cells, size, key));
}

// ---- water (35, and his water file, the same drawing) -----------------------------------------------
// Deep water fills its square with the inside of his pool, shown two of his pixels to one (as the
// closet and the lantern are), so his pool's specks still show here and there. The polish round:
// a square of it was a window of its own, turned and flipped by the square, and wherever a speck
// or the pool's own edge met a side it bit into the square, with nothing across the line to meet
// it ("pools show black bites where squares meet"). Now the water is one sheet laid over the
// room: the largest stretch of his pool with no edge of it inside (31 of the shown pixels square,
// his 58 to 119 across and 42 to 103 down), laid again flipped on every side of itself as far as
// the room goes (his pixels flipped, put in order), and each square of water shows the part of
// the sheet it lies under. Squares of a pool run on into one another as one mass, a speck on a
// line between two is whole across it, and no side bites. Where the sheet starts is the room's
// own; running water's sheet moves on with the turn, so its specks go by.
// Shallow water is his whole pool, small in its square, turned and flipped by the square: puddles.
const POOL_K = 2;
const POOL_INSIDE = { x: 58, y: 42, w: 31, h: 31 }; // his pixels from the top left; shown pixels across
const POOL_FLOW = 3; // shown pixels running water moves on a turn
let poolInside = null;
const sheetAt = (u, n) => {
  const t = ((u % (2 * n)) + 2 * n) % (2 * n);
  return t < n ? t : 2 * n - 1 - t;
};
const sheets = new Map();
// The 32 shown pixels square of the sheet from (u, v), as rows of true and false.
export function poolSheetGrid(u, v) {
  const { w, h } = POOL_INSIDE;
  [u, v] = [((u % (2 * w)) + 2 * w) % (2 * w), ((v % (2 * h)) + 2 * h) % (2 * h)];
  const memo = `${u}|${v}`;
  if (sheets.has(memo)) return sheets.get(memo);
  poolInside ??= windowGrid(35, POOL_INSIDE.x, POOL_INSIDE.y, { k: POOL_K, w: w * POOL_K, h: h * POOL_K });
  const grid = Array.from({ length: 32 }, (_, r) => Array.from({ length: 32 }, (_, c) => poolInside[sheetAt(v + r, h)][sheetAt(u + c, w)]));
  sheets.set(memo, grid);
  return grid;
}
// Where the room's sheet starts, and so what a square at (x, y) shows of it.
function poolStart(key) {
  const k = Math.imul((key | 0) + 7, 0x9e3779b1) >>> 0;
  return [k % (2 * POOL_INSIDE.w), (k >>> 8) % (2 * POOL_INSIDE.h)];
}
const poolMasks = new Map();
function deepWater(x, y, key, turn = 0) {
  const [u0, v0] = poolStart(key);
  const u = x * 32 + u0 + turn * POOL_FLOW;
  const v = y * 32 + v0;
  const [pu, pv] = [2 * POOL_INSIDE.w, 2 * POOL_INSIDE.h];
  const memo = `${((u % pu) + pu) % pu}|${((v % pv) + pv) % pv}`;
  if (!poolMasks.has(memo)) poolMasks.set(memo, squareMask(poolSheetGrid(u, v)));
  return poolMasks.get(memo);
}
function shallowWater(h) {
  return drawingMask(35, null, ((h >>> 4) & 3) * 90, !!((h >>> 6) & 1), { size: 'medium' });
}
// deep(x, y, key, turn): the square at (x, y) of a room with that key; shallow(h): by the square's hash.
export const WATER_LOOK = { deep: deepWater, shallow: shallowWater };

// ---- fire (29), put in order: three of his flames on a burning square, flipped each turn -----------
const FLAME_SPOTS = [[[6, 52], [52, 44], [30, 8]], [[10, 8], [54, 30], [22, 54]], [[48, 4], [8, 34], [44, 56]]];
function fire(h, turn) {
  const spots = pick(FLAME_SPOTS, h);
  return arrangedMask(spots.map(([x, y], i) => ({ id: 29, x, y, flip: !!(((h >>> i) + turn + i) & 1) })));
}

// ---- gas, as wisps (22, 26, 27): thin, one wisp; thick, three; they drift with the turn ------------
const WISPS = [22, 26, 27];
const WISP_SPOTS = [[8, 10], [50, 6], [30, 40], [58, 52], [12, 58], [62, 28]];
function gas(h, turn, thick) {
  const n = thick ? 3 : 1;
  const start = (h + turn) % WISP_SPOTS.length;
  return arrangedMask(Array.from({ length: n }, (_, i) => {
    const [x, y] = WISP_SPOTS[(start + i * 2) % WISP_SPOTS.length];
    return { id: WISPS[(h + i + turn) % 3], x, y, flip: !!((turn + i) & 1) };
  }));
}

// ---- things on the ground, put in order -------------------------------------------------------------
// Small drawings set two or three to a square, so a square of seedlings or reeds is a patch.
const SCATTER = {
  seedlings: { id: 43, spots: [[[10, 12], [52, 30], [24, 60]], [[48, 8], [14, 40], [56, 62]], [[30, 30], [62, 6], [8, 64]]] },
  reeds: { id: 9, spots: [[[24, 20], [44, 30], [64, 14]], [[16, 30], [36, 14], [58, 34]], [[30, 24], [50, 18], [70, 32]]] },
};
function scatter(key, h) {
  const { id, spots } = SCATTER[key];
  return arrangedMask(pick(spots, h).map(([x, y], i) => ({ id, x, y, flip: !!((h >>> (i + 2)) & 1) })));
}

// ---- the ant heap: the cave floor's dots, his, put in order as a mound ------------------------------
// The polish round: two lays of the cave's one dot to a square read as one tiny dot. Now his dots
// are piled five, four, three, two and one from the ground up, each touching the ones beside it and
// under it (joined dots, never redrawn), which of his four by the square; the mound stands on the
// lower part of its square.
const HEAP_ROWS = [5, 4, 3, 2, 1];
const HEAP_STEP = 3; // a dot's width and height on the 32, so the dots meet
const HEAP_FOOT = 25; // the row of the square the mound stands on
const heaps = new Map();
function heapMask(h) {
  const memo = h & 0x3fff; // every bit the dots are chosen by
  if (heaps.has(memo)) return heaps.get(memo);
  let path = '';
  HEAP_ROWS.forEach((n, r) => {
    for (let i = 0; i < n; i++) {
      const rows = PIPS[(h >>> (r * 3 + i)) & 3][2];
      const left = Math.round(16 - (n * HEAP_STEP) / 2 - 0.5) + i * HEAP_STEP;
      const top = HEAP_FOOT - r * HEAP_STEP - rows.split('\n').length + 1;
      path += stamp(left, top, rows);
    }
  });
  heaps.set(memo, inkMask(32, path));
  return heaps.get(memo);
}

// ---- the looks by terrain key ------------------------------------------------------------------------
// kind: 'dots' (the dirt dot, the cave floor's), 'sprigs' (the grass), 'drawing' (one of his, in the
// middle of its square, turned or flipped by the square if `vary`), 'window' (a long drawing cut a
// square at a time: roots), 'scatter', 'water', 'wall' (the new walls), 'wallWith' (a cave wall
// with a drawing over it: a crack in the wall), 'char' (a character of the game's font).
const LOOKS = {
  // grounds: the join's section 6
  sand: { kind: 'dots', color: 'light-yellow' },
  saltCrust: { kind: 'dots', color: 'white' },
  ash: { kind: 'dots', color: 'dim-white' },
  embers: { kind: 'dots', color: 'red' },
  hotGround: { kind: 'dots', ink: 'flame' },
  bareRock: { kind: 'dots', color: 'black' },
  antHeap: { kind: 'dots', color: 'deep-blue', heaped: true },
  straw: { kind: 'sprigs', color: 'light-yellow' },
  villi: { kind: 'sprigs', color: 'violet', lower: true },
  ice: { kind: 'drawing', id: 19, color: 'white' },
  mud: { kind: 'char', char: '~', color: 'deep-green' },
  crackedMud: { kind: 'char', char: ':', color: 'light-yellow' },
  rubble: { kind: 'char', char: ',', color: 'dim-white' },
  bones: { kind: 'char', char: ';', color: 'white' },
  shards: { kind: 'char', char: "'", color: 'light-blue' },
  web: { kind: 'char', char: 'x', color: 'dim-white' },
  thorns: { kind: 'drawing', id: 40, color: 'deep-green', vary: true },
  brambles: { kind: 'drawing', id: 40, color: 'light-green', vary: true },
  seedlings: { kind: 'scatter', key: 'seedlings', color: 'light-green' },
  reeds: { kind: 'scatter', key: 'reeds', color: 'light-green' },
  roots: { kind: 'window', id: 36, color: 'deep-green' },
  gardenPlants: { kind: 'drawing', ids: [5, 8], color: 'deep-green', vary: true },
  // waters (part 01's 3.4): light blue shallow, deep blue deep, the others their own
  shallowWater: { kind: 'water', depth: 'shallow', color: 'light-blue' },
  deepWater: { kind: 'water', depth: 'deep', color: 'deep-blue' },
  runningWater: { kind: 'water', depth: 'deep', color: 'light-blue', flows: true },
  foulWater: { kind: 'water', depth: 'deep', color: 'violet' },
  strongWater: { kind: 'water', depth: 'deep', color: 'light-yellow' },
  hotWater: { kind: 'water', depth: 'deep', color: 'light-blue', over: { char: '°', drawing: 'gas', color: 'white' } },
  blackWater: { kind: 'water', depth: 'deep', color: 'dim-white' },
  coldWater: { kind: 'water', depth: 'deep', color: 'white' },
  burningWater: { kind: 'water', depth: 'deep', color: 'red', over: { char: '^', drawing: 'fire', ink: 'flame' } },
  // a flooded passage: deep water's fill, so it runs on from the pool it joins (review fixes: it was
  // his whole pool small, joined by a neck)
  floodedGap: { kind: 'water', depth: 'deep', color: 'deep-blue' },
  // walls
  windingWall: { kind: 'wall', ink: 'chalk' },
  thornyWall: { kind: 'wall', color: 'deep-green' },
  crystalWall: { kind: 'wall', color: 'white' },
  nostril: { kind: 'wallWith', id: 36, color: 'white' },
  rift: { kind: 'wallWith', id: 36, color: 'dim-white' },
  spring: { kind: 'wallWith', id: 36, color: 'light-blue' },
  greatDoor: { kind: 'row', id: 34, n: 3, color: 'white' },
  // fixtures and ways
  refrigerator: { kind: 'drawing', id: 11, ink: 'chalk' },
  squeezer: { kind: 'drawing', id: 'squeezer', ink: 'steel' },
  healingMachine: { kind: 'drawing', id: 41, ink: 'chalk' },
  table: { kind: 'drawing', id: 15, ink: 'wood' },
  computer: { kind: 'drawing', id: 21, ink: 'chalk' },
  crystal: { kind: 'drawing', id: 37, cut: 'tooth2', color: 'white' },
  hatch: { kind: 'drawing', id: 34, color: 'white' },
  hive: { kind: 'char', char: '#', color: 'light-yellow' },
  treeTrunk: { kind: 'window', id: 36, color: 'deep-green' },
  // the ways: the slope a character, as the design draws it; the abyss his hole from below, solid,
  // dark; a spout of the fountain his ragged upright line, light blue (Claude's choices)
  slope: { kind: 'char', char: '/', color: 'dim-white' },
  abyss: { kind: 'built', name: 'solidHole', color: 'black' },
  spout: { kind: 'window', id: 36, color: 'light-blue' },
};

export function lookOf(t) {
  return LOOKS[t] ?? null;
}
export const LOOK_KEYS = Object.keys(LOOKS);

// A crystal's size, from its glyph's cut or the fixture's size, as teeth (the join: one, two or
// three teeth for small, plain, great).
const TEETH = { small: 'tooth1', plain: 'tooth2', great: 'tooth3', tooth1: 'tooth1', tooth2: 'tooth2', tooth3: 'tooth3' };

const straws = new WeakMap();
// The room's squares with every square of `t` counted as grass, for laying out its sprigs.
function asGrass(cells, t) {
  let byKind = straws.get(cells);
  if (!byKind) straws.set(cells, (byKind = {}));
  if (!byKind[t]) byKind[t] = cells.map((c) => (c && c.t === t ? { ...c, t: 'grass' } : c && c.t === 'grass' ? { ...c, t: 'grass-other' } : c));
  return byKind[t];
}

export function paintLook(look, cell, x, y, env) {
  const h = stir(x, y, env.key | 0);
  const glyph = cell?.glyph ?? null;
  const color = glyph?.color ?? (glyph?.ink ? null : look.color ?? null);
  const ink = color ? null : glyph?.ink ?? look.ink ?? null;
  const out = { color, ink };
  switch (look.kind) {
    case 'dots': {
      // heaped: the cave's dots piled into a mound (the ant heap)
      out.mask = look.heaped ? heapMask(h) : terrainMask('floor', x, y, env.cells, env.size, env.key, null);
      break;
    }
    case 'sprigs': {
      const { green, white } = grassMasks(x, y, asGrass(env.cells, cell.t), env.size, env.key);
      out.mask = green;
      if (!look.lower) out.glints = white;
      break;
    }
    case 'drawing': {
      const id = look.ids ? pick(look.ids, h >>> 3) : look.id;
      const cut = look.id === 37 ? TEETH[glyph?.cut] ?? TEETH[cell?.size] ?? look.cut : glyph?.cut ?? look.cut ?? null;
      out.mask = drawingMask(id, cut, look.vary ? ((h >>> 5) & 3) * 90 : 0, look.vary ? !!(h & 1) : false);
      break;
    }
    case 'window': {
      // a long upright drawing cut a square at a time down its length, by where the square is
      const along = (h >>> 3) % 3;
      out.mask = squareMask(windowGrid(look.id, -Math.round((DRAWN - 72) / 2), along * 96 + 12, { flip: !!(h & 1) }));
      break;
    }
    case 'scatter':
      out.mask = scatter(look.key, h);
      break;
    case 'water':
      out.mask = look.depth === 'deep' ? deepWater(x, y, env.key, look.flows ? env.turn ?? 0 : 0) : shallowWater(h);
      out.fill = look.depth === 'deep';
      if (look.over) out.over = look.over;
      break;
    case 'wall':
      out.mask = variantWallMask(cell.t, x, y, env.cells, env.size, env.key);
      break;
    case 'wallWith': {
      // the cave's own wall, and his crack in it along the wall's line
      out.mask = terrainMask('wall', x, y, env.cells, env.size, env.key, null) ?? null;
      const edges = edgesOf(x, y, env.cells, env.size);
      const across = edges === (E | W) || (edges & (E | W) && !(edges & (N | S)));
      const g = windowGrid(look.id, -12, ((h >>> 3) % 3) * 96 + 12);
      out.glints = squareMask(across ? spun(g, 1) : g);
      out.glintColor = color;
      out.color = null;
      out.ink = 'chalk';
      break;
    }
    case 'row':
      // his hatch three side by side, in one square: the great door's three slots
      out.mask = rowMask(look.id, look.n);
      break;
    case 'char':
      // the system's own character, where its glyph gives one
      out.char = glyph?.char ?? look.char;
      break;
  }
  return out;
}

// n of a drawing side by side in one square, put in order as one drawing: shown as one.
const rows = new Map();
function rowMask(id, n) {
  const memo = `${id}|${n}`;
  if (!rows.has(memo)) {
    const g = drawingGrid(id);
    const gap = 6;
    const w = g[0].length;
    const parts = Array.from({ length: n }, (_, i) => ({ id, x: i * (w + gap), y: 0 }));
    const width = n * w + (n - 1) * gap;
    // put in order on a square as wide as the row, then shown so the row fits its square
    const k = width / 32;
    const square = Array.from({ length: Math.max(width, g.length) }, () => new Array(width).fill(false));
    for (const p of parts) g.forEach((row, r) => row.forEach((on, c) => { if (on) square[r][p.x + c] = true; }));
    rows.set(memo, { square, k });
  }
  const { square, k } = rows.get(memo);
  return gridMask(square, k);
}
function gridMask(grid, k) {
  const shown = coarseDrawing(grid, k);
  const left = Math.floor((32 - shown[0].length) / 2);
  const top = Math.floor((32 - shown.length) / 2);
  return inkMask(32, stamp(left, top, rowsOf(shown)));
}

// ---- what lies over a square ----------------------------------------------------------------------
// An over glyph (ARCHITECTURE.md 5.1) by its drawing: water by its depth (its cut 'deep' or
// 'shallow', else deep blue is deep), fire, gas (its cut 'thick' for three wisps), thorns; any other
// drawing in the middle of its square; none, its character.
export function overLayer(glyph, x, y, env) {
  if (!glyph) return null;
  const id = drawingId(glyph.drawing);
  const h = stir(x, y, env.key | 0);
  const turn = env.turn ?? 0;
  if (id === '35') {
    const deep = glyph.cut === 'deep' || glyph.cut === 'under' || glyph.cut === 'running' || (glyph.cut !== 'shallow' && glyph.color === 'deep-blue');
    return { mask: deep ? deepWater(x, y, env.key, glyph.cut === 'running' ? turn : 0) : shallowWater(h), fill: deep };
  }
  if (id === '29') return { mask: fire(h, turn) };
  if (id === '22' || id === '26' || id === '27') return { mask: gas(h, turn, glyph.cut === 'thick' || glyph.much === 'thick') };
  if (id === '40') return { mask: drawingMask(40, null, ((h >>> 5) & 3) * 90, !!(h & 1)) };
  if (id === '9' || id === 'bars') return { mask: drawingMask(id, glyph.cut ?? null, glyph.turn ?? 0, !!glyph.flip) };
  if (id) return { mask: drawingMask(id, glyph.cut ?? null, glyph.turn ?? 0, !!glyph.flip, glyph.size ? { size: glyph.size } : {}) };
  return glyph.char ? { char: glyph.char } : null;
}
