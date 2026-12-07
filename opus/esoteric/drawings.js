// Roy's new drawings (spec/art/new-icons-numbered.png, spec/art/lords-numbered.png), cut one bit
// from his files (sheet.js), by number and by name (ARCHITECTURE.md 5.1; the join's section 6
// says which drawing is what). A glyph asks for one with `drawing`: its number on the icons sheet
// (33), 'lord-1' .. 'lord-11' for the lords' signs, or a name below ('fire', 'ladder', 'lord-mirror').
// A glyph whose drawing is not here is drawn as its character, and that is never an error.
//
// Only his pixels: a drawing is cut (a named part of it, or a window), flipped left to right,
// turned a quarter at a time, and put in order with others as they stand on his sheet (the
// squeezer is 16 over 15, the toad 38 over 39); never redrawn, never inverted, never stretched.
// It is shown as the top room's drawings are (coarse.js): his sheet is drawn at about 96 of his
// pixels to a square (the toad's face is 95 across, the chest-like box 21 is 78), so three of
// his pixels make one of the caves' 32 to a square. A drawing too big for its box (a lord's sign
// across its squares, an animal's height by its size) is shown with more of his pixels to one,
// by the same rule, one bit, never grey.
//
// DRAWINGS[id]: { id, n, name, names, rows, at, size, color, ink } for every drawing kept,
//   id its number ('33'), 'lord-N', or a composite's name ('squeezer').
// drawingId(idOrName): the drawing's id, or null.
// drawingGrid(id, cut, turn, flip): its ink as rows of true and false, his pixels.
// drawingMask(id, cut, turn, flip, { fit, size, k }): its mask (an svg url, as symbols.js makes),
//   on a square of 32 or, with `fit: [w, h]` squares, of 32 times the larger, the drawing set in
//   the middle of its w by h squares from the top-left; or null if there is no such drawing.
// windowMask(id, x, y, { turn, flip }): a square's worth of the drawing (96 of his pixels each
//   way) from (x, y) of the drawing turned and flipped, filling its square, nothing trimmed.

import { stamp, inkMask } from './ink.js';
import { COARSE, inkRows, rowsOf, coarseDrawing, coarsen } from './coarse.js';
import { ICONS, LORDS } from './sheet.js';

export const SQUARE = 32; // a square as it is shown, as the caves' walls are
export const DRAWN = SQUARE * COARSE; // his pixels to a square: 96

// ---- the table ---------------------------------------------------------------------------------
// Number, name, other names it answers to, and the colour or ink it is drawn in when the glyph
// gives none (the join's section 6; where it gives several, the first). Names are Claude's, by
// what each is used for; the icons index's guesses where the join did not take the drawing.
const TABLE = [
  [1, 'flier', ['bat', 'bee', 'moth'], { color: 'black' }], // bats; the Mind's golden bees
  [2, 'steps', [], { ink: 'sulphur' }], // stairs, already in the game
  [3, 'comb', ['combCells'], { color: 'deep-yellow' }], // the cells of the Mind's comb (ruling 52)
  [4, 'stone', ['urchin', 'pebble'], { color: 'light-green' }], // the urchin; every stone
  [5, 'tallHerb', ['plant', 'rootPlant'], { color: 'deep-green' }], // plants dug for their root
  [6, 'winding', ['winding1'], { ink: 'chalk' }], // the winding wall, as the cave wall
  [7, 'winding2', [], { ink: 'chalk' }],
  [8, 'bulbHerb', ['headPlant'], { color: 'deep-green' }], // plants whose heads are picked
  [9, 'reed', ['bar'], { color: 'light-green' }], // singly: a reed
  [10, 'reeds', ['twoBars'], { color: 'light-green' }],
  [11, 'panel', ['refrigerator', 'fridge'], { ink: 'chalk' }], // the refrigerator
  [14, 'hearth', ['sun', 'rays'], { color: 'red' }], // the hearth
  [15, 'table', ['altar', 'legs'], { ink: 'wood' }], // the table; the squeezer's stand
  [16, 'basin', ['bowl'], { ink: 'steel' }], // the basin; the squeezer's bowl
  [17, 'thornyWall', ['thornWall', 'branch'], { color: 'deep-green' }], // the thorny wall
  [18, 'winding3', [], { ink: 'chalk' }],
  [19, 'tile', ['ice', 'slot'], { color: 'white' }], // floors (built), ice, an empty slot
  [20, 'wallLine', [], { ink: 'chalk' }], // the top room's wall line, already in the game
  [21, 'computer', ['console'], { ink: 'chalk' }], // the computer
  [22, 'gas', ['wisp', 'wisp1', 'smoke'], { color: 'dim-white' }], // gas, as wisps
  [23, 'winding4', [], { ink: 'chalk' }],
  [25, 'claw', ['crayfish'], { color: 'light-blue' }], // the crayfish
  [26, 'wisp2', [], { color: 'dim-white' }],
  [27, 'wisp3', [], { color: 'dim-white' }],
  [28, 'foolsFire', ['marshLight'], { color: 'light-green' }], // fool's fire
  [29, 'fire', ['flame', 'burning'], { color: 'red' }], // fire
  [31, 'wallLine2', [], { ink: 'chalk' }],
  [32, 'coil', ['serpent', 'snake', 'ropeCoil'], { color: 'light-yellow' }], // serpents; a coil
  [33, 'ladder', ['strip'], { ink: 'wood' }], // every ladder
  [34, 'hatch', ['crate', 'sluice', 'trapdoor', 'box'], { color: 'white' }], // hatch, sluice, door; a crate
  [35, 'water', ['pool', 'blob'], { color: 'light-blue' }], // water (and his water file, the same)
  [36, 'rift', ['root', 'vine', 'nostril', 'crack', 'hangingGrowth'], { color: 'deep-green' }],
  [37, 'crystalWall', ['crystal', 'zigzag'], { color: 'white' }], // the crystalline wall; crystals
  [38, 'toadEyes', [], { color: 'deep-yellow' }],
  [39, 'toadMouth', [], { color: 'deep-yellow' }],
  [40, 'thorns', ['brambles', 'cluster', 'petals'], { color: 'deep-green' }], // thorns; brambles
  [41, 'healer', ['healingMachine', 'cross'], { ink: 'chalk' }], // the healing machine
  [43, 'seedling', ['seedlings', 'sprout', 'clover'], { color: 'light-green' }], // seedlings
  [44, 'fungus', ['cap', 'mushroom', 'seedHead'], { color: 'flesh' }], // every fungus
  [45, 'smallToad', [], { color: 'deep-green' }], // the small toad
  [46, 'smallToad2', [], { color: 'deep-green' }],
  [47, 'toadEyes2', [], { color: 'deep-yellow' }],
  [48, 'bird', ['eagle', 'goose', 'greenBird'], { color: 'deep-green' }], // every bird
  [49, 'toadMouth2', [], { color: 'deep-yellow' }],
];

// The eleven lords (part 06's table 3.1; the join's section 6), each in its colour. `squares`, how
// many it fills, across and down (part 06 rule 4), is the size its sign is shown at.
export const LORD_SIGNS = [
  [1, 'mirror', 'white', [1, 1]],
  [2, 'root', 'light-green', [1, 2]],
  [3, 'shell', 'black', [1, 2]],
  [4, 'waterOfHeaven', 'light-blue', [2, 2]],
  [5, 'pillar', 'deep-blue', [1, 2]],
  [6, 'heart', 'flesh', [1, 1]],
  [7, 'lantern', 'light-yellow', [1, 2]],
  [8, 'eagle', 'red', [2, 2]],
  [9, 'tree', 'deep-green', [2, 2]],
  [10, 'mind', 'deep-yellow', [1, 1]],
  [11, 'guide', 'violet', [1, 1]],
];

// Drawings put in order as they stand on his sheet: each part where it is there.
const COMPOSITES = [
  ['squeezer', [16, 15], ['press'], { ink: 'steel' }], // "15 under 16" (the join)
  ['toad', [38, 39], ['toadFace', 'goldenToad'], { color: 'deep-yellow' }],
  ['toad2', [47, 49], [], { color: 'deep-yellow' }],
  ['bars', [9, 10], ['barred', 'gate'], { color: 'white' }], // 9 and 10 together: bars
];

export const DRAWINGS = {};
const NAMES = {};
function keep(id, entry, names) {
  DRAWINGS[id] = { id, ...entry, names };
  for (const name of [entry.name, ...names]) {
    if (NAMES[name] && NAMES[name] !== id) throw new Error(`drawing name ${name} given twice`);
    NAMES[name] = id;
  }
}
for (const [n, name, names, look] of TABLE) {
  const cut = ICONS[n];
  if (!cut) throw new Error(`drawing ${n} is not cut`);
  keep(String(n), { n, name, sheet: 'icons', rows: cut.rows, at: cut.at, size: cut.size, ...look }, names);
}
for (const [n, name, color, squares] of LORD_SIGNS) {
  const cut = LORDS[n];
  keep(`lord-${n}`, { n, name: `lord-${name}`, sheet: 'lords', rows: cut.rows, at: cut.at, size: cut.size, color, squares }, []);
}
for (const [name, parts, names, look] of COMPOSITES) {
  const at = [Math.min(...parts.map((p) => ICONS[p].at[0])), Math.min(...parts.map((p) => ICONS[p].at[1]))];
  const right = Math.max(...parts.map((p) => ICONS[p].at[0] + ICONS[p].size[0]));
  const bottom = Math.max(...parts.map((p) => ICONS[p].at[1] + ICONS[p].size[1]));
  keep(name, { n: null, name, sheet: 'icons', parts, at, size: [right - at[0], bottom - at[1]], ...look }, names);
}

// The drawing's id, from its number, id or any of its names; null if there is none.
export function drawingId(id) {
  if (id == null) return null;
  const key = String(id);
  if (DRAWINGS[key]) return key;
  return NAMES[key] ?? null;
}

// ---- its pixels --------------------------------------------------------------------------------
const grids = new Map();
function rawGrid(id) {
  if (grids.has(id)) return grids.get(id);
  const d = DRAWINGS[id];
  let grid;
  if (d.parts) {
    // put in order: each part where it stands on the sheet
    grid = Array.from({ length: d.size[1] }, () => new Array(d.size[0]).fill(false));
    for (const p of d.parts) {
      const part = inkRows(ICONS[p].rows.replace(/^\n/, ''));
      const [ox, oy] = [ICONS[p].at[0] - d.at[0], ICONS[p].at[1] - d.at[1]];
      part.forEach((row, y) => row.forEach((on, x) => { if (on) grid[oy + y][ox + x] = true; }));
    }
  } else {
    grid = inkRows(d.rows.replace(/^\n/, ''));
    // as wide as it is, rows padded
    const wide = d.size[0];
    grid = grid.map((row) => (row.length < wide ? [...row, ...new Array(wide - row.length).fill(false)] : row));
  }
  grids.set(id, grid);
  return grid;
}

// Named cuts: rows (or columns) of his pixels, from the drawing as he drew it.
//   upper, lower, left, right: its halves (a lord's crown is its upper half, the lord dead its
//   lower: part 06 rule 3);
//   tooth1, tooth2, tooth3: the crystalline wall cut to one, two or three of its teeth, for a
//   crystal small, plain or great (the join: "crystals, cut to one, two or three teeth"); each
//   tooth runs from one right-hand bend of the zigzag to the next.
const TEETH = { tooth1: [0, 37], tooth2: [0, 70], tooth3: [0, 104] };
function cutOf(grid, cut, id) {
  if (!cut) return grid;
  const h = grid.length;
  const w = grid[0].length;
  if (Array.isArray(cut)) {
    const [x, y, cw, ch] = cut;
    return Array.from({ length: ch }, (_, r) => Array.from({ length: cw }, (_, c) => !!grid[y + r]?.[x + c]));
  }
  if (cut === 'upper') return grid.slice(0, Math.ceil(h / 2));
  if (cut === 'lower') return grid.slice(Math.floor(h / 2));
  if (cut === 'left') return grid.map((row) => row.slice(0, Math.ceil(w / 2)));
  if (cut === 'right') return grid.map((row) => row.slice(Math.floor(w / 2)));
  if (TEETH[cut] && id === '37') return grid.slice(...TEETH[cut]);
  return grid;
}
const flipped = (grid) => grid.map((row) => [...row].reverse());
// a quarter turn clockwise
const turned = (grid) => grid[0].map((_, c) => grid.map((row) => row[c]).reverse());
export function turnGrid(grid, turn = 0, flip = false) {
  let out = flip ? flipped(grid) : grid;
  const q = (((Math.round(turn / 90) % 4) + 4) % 4);
  for (let i = 0; i < q; i++) out = turned(out);
  return out;
}

// Its ink, cut, flipped and turned: rows of true and false, his pixels, empty edges trimmed for a
// named cut. Null if there is no such drawing.
export function drawingGrid(id, cut = null, turn = 0, flip = false) {
  const key = drawingId(id);
  if (!key) return null;
  const memo = `${key}|${Array.isArray(cut) ? cut.join(',') : cut ?? ''}|${turn}|${flip}`;
  if (grids.has(memo)) return grids.get(memo);
  let grid = cutOf(rawGrid(key), cut, key);
  if (!Array.isArray(cut)) grid = trim(grid);
  grid = turnGrid(grid, turn, flip);
  grids.set(memo, grid);
  return grid;
}

function trim(grid) {
  const rows = grid.map((row) => row.some(Boolean));
  const top = rows.indexOf(true);
  if (top < 0) return grid;
  const bottom = rows.lastIndexOf(true);
  const cols = grid[0].map((_, x) => grid.some((row) => row[x]));
  return grid.slice(top, bottom + 1).map((row) => row.slice(cols.indexOf(true), cols.lastIndexOf(true) + 1));
}

// ---- shown -------------------------------------------------------------------------------------
// How high a living thing stands in its square, by its size (part 03 rule 3): small half a square,
// medium two thirds, large the whole. Only a drawing too tall for that is shown smaller.
export const SIZE_HIGH = { tiny: 1 / 3, small: 1 / 2, medium: 2 / 3, large: 1 };

// A drawing too large for its box is shown with this many more of his pixels to one, at most:
// past it the drawing would be lost, so it is shown at this and runs over its box (tuning).
const MOST = 8;
// The fewest of his pixels to one a living thing is shown with, to stand its height (tuning).
const LEAST_K = 2;

const masks = new Map();
export function drawingMask(id, cut = null, turn = 0, flip = false, { fit = null, size = null, k = null } = {}) {
  const key = drawingId(id);
  if (!key) return null;
  const memo = `${key}|${Array.isArray(cut) ? cut.join(',') : cut ?? ''}|${turn}|${!!flip}|${fit ?? ''}|${size ?? ''}|${k ?? ''}`;
  if (masks.has(memo)) return masks.get(memo);
  const grid = drawingGrid(key, cut, turn, flip);
  const [fw, fh] = fit ?? [1, 1];
  const boxW = fw * SQUARE;
  const boxH = fh * SQUARE * (size ? SIZE_HIGH[size] ?? 1 : 1);
  // three of his pixels to one; a living thing by its size as near its height as two to one
  // allows (the closet and the lantern are shown two to one), never larger
  const need = Math.max(size ? LEAST_K : COARSE, grid[0].length / boxW, size ? grid.length / boxH : grid.length / boxH);
  const scale = k ?? Math.min(MOST, need);
  // large drawings shown once (a lord's sign) are laid four ways each way, not twelve: cheaper
  const tries = Number.isInteger(scale) ? null : grid.length * grid[0].length > 6000 ? 4 : null;
  const shown = coarseDrawing(grid, scale, tries);
  const side = Math.max(fw, fh) * SQUARE;
  const left = Math.floor((boxW - shown[0].length) / 2);
  // in the middle of its box; a living thing stands on the square's floor line, a little up
  const top = size ? Math.floor(fh * SQUARE - shown.length - (fh * SQUARE - boxH) / 2) : Math.floor((fh * SQUARE - shown.length) / 2);
  const mask = inkMask(side, stamp(left, top, rowsOf(shown)));
  masks.set(memo, mask);
  return mask;
}

// The drawing shown, as rows of true and false (for the study and the tests).
export function shownGrid(id, cut = null, turn = 0, flip = false, k = COARSE) {
  const grid = drawingGrid(id, cut, turn, flip);
  return grid ? coarseDrawing(grid, k) : null;
}

// A window of the drawing, turned and flipped first: 96 of his pixels each way from (x, y),
// shown three to one (or `k` to one, 32 times k of his pixels), the whole square, nothing
// trimmed: for what runs from square to square (water, the walls).
const windows = new Map();
export function windowGrid(id, x, y, { turn = 0, flip = false, k = COARSE, w = SQUARE * k, h = SQUARE * k } = {}) {
  const key = drawingId(id);
  if (!key) return null;
  const memo = `${key}|${x}|${y}|${turn}|${!!flip}|${w}|${h}|${k}`;
  if (windows.has(memo)) return windows.get(memo);
  const grid = turnedRaw(key, turn, flip);
  const cut = Array.from({ length: h }, (_, r) => Array.from({ length: w }, (_, c) => !!grid[y + r]?.[x + c]));
  const shown = coarsen(cut, k, 0, 0);
  windows.set(memo, shown);
  return shown;
}
export function windowMask(id, x, y, opts = {}) {
  const shown = windowGrid(id, x, y, opts);
  return shown ? squareMask(shown) : null;
}
const turnedRaws = new Map();
export function turnedRaw(id, turn = 0, flip = false) {
  const key = drawingId(id);
  const memo = `${key}|${turn}|${!!flip}`;
  if (!turnedRaws.has(memo)) turnedRaws.set(memo, turnGrid(rawGrid(key), turn, flip));
  return turnedRaws.get(memo);
}

// A square's worth of rows of true and false (32 each way) as its mask.
export function squareMask(shown) {
  return inkMask(SQUARE, stamp(0, 0, rowsOf(shown)));
}

// Drawings put in order on one square (decision 514: "putting his pixels in order"): parts
// [{ id, x, y, cut, turn, flip }], each set with its top-left at (x, y) of the square's 96 of
// his pixels each way, what runs over the square's edge cut off; shown three to one, the whole
// square. Where two parts meet, ink is ink.
export function arrangedGrid(parts) {
  const square = Array.from({ length: DRAWN }, () => new Array(DRAWN).fill(false));
  for (const { id, x = 0, y = 0, cut = null, turn = 0, flip = false } of parts) {
    const grid = drawingGrid(id, cut, turn, flip);
    if (!grid) continue;
    grid.forEach((row, r) => row.forEach((on, c) => {
      if (on && y + r >= 0 && y + r < DRAWN && x + c >= 0 && x + c < DRAWN) square[y + r][x + c] = true;
    }));
  }
  return coarsen(square, COARSE, 0, 0);
}
const arranged = new Map();
export function arrangedMask(parts) {
  const memo = JSON.stringify(parts);
  if (!arranged.has(memo)) arranged.set(memo, squareMask(arrangedGrid(parts)));
  return arranged.get(memo);
}

// The default look of a drawing: { color } or { ink }.
export function drawingLook(id) {
  const d = DRAWINGS[drawingId(id)];
  if (!d) return null;
  return d.color ? { color: d.color } : d.ink ? { ink: d.ink } : null;
}
