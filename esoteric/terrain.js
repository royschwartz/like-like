import { stamp, inkMask } from './ink.js';

// ---- variance -------------------------------------------------------------------------------
// The same drawings many ways, all his pixels ("use your own judgement for this algorithm. you
// can get variance in all sorts of ways do them all"): turned, flipped, put together from
// flipped halves, moved a little, inverted, put in order with the gaps between them changed.
// Every choice comes from where the thing is, so a room is the same every time it's drawn.
function stirred(a, b, c) {
  let h = Math.imul(a + 1, 0x9e3779b1) ^ Math.imul(b + 7, 0x85ebca6b) ^ Math.imul(c + 3, 0xc2b2ae35);
  h ^= h >>> 16;
  h = Math.imul(h, 0x7feb352d);
  h ^= h >>> 15;
  h = Math.imul(h, 0x846ca68b);
  h ^= h >>> 16;
  return h >>> 0;
}
// A run of choices from one seed: each call, a whole number from 0 to n - 1.
function chooser(seed) {
  let s = seed >>> 0;
  return (n) => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) % n;
  };
}

// ---- the caves (November 19) ---------------------------------------------------------
// Each brush block is a small piece of ink on a 32-pixel tile. The long
// strokes follow individual crests in the drawing, including its chipped edges.
const swells = [
  stamp(0, 6, `........########...####
......####.###....#####
......######.....######
.......#####.......####..###
...###..#............###.####
...###................##.####
..##......................###.
..##......................####
.##..........................##
##............................##
##.............................#`),
  stamp(0, 5, `.........########...###
.......#########..#######
.......#######....########
.......####.........#######
.....#..##...........#######
...##..................######
..##.....................#####
.###........................###
###..........................###
##............................##
##.............................#
#..............................#`),
  stamp(0, 7, `.................##.#.
..........####....#####
........########...#####
......######.......#####..##
.....#####............###.##
.....####..................#
....###....................####.
..#.#.......................####
###..........................###
##............................##`),
  stamp(0, 8, `.........###...########
......####.##...#########
....####...###...#########
....##..............#######
.......................#####
..##.#..................####.#
.###......................####
####........................####
##............................##`),
];

// The bend runs from the east edge to the south. Turn the same brush to
// follow the room's frame and the walls round the toad's golden door.
const bend = stamp(9, 10, `.........#####.
.......####..#####.
.....####.....#####
.....###........####
...##............####.
...##..............####
..##.................##
.###
.###
.##
##
##
###.
####.
.###.
..###.
...##.
....#.
....##.
.....###
......##
......##`);

// A blunt, broken nib ends an exposed length of wall.
const end = stamp(0, 11, `......###.
....######.
...##...#####.
..##.....#####
.##........####.
##..........###
#............##.
..............##....##.
...............###..##
................#####.
.................##`);

// Three joined strokes. A fourth branch completes the few four-way joins.
const fork = stamp(0, 0, `...............##
...............###
...............###
..............###
.............###
.............##
............##
...........#
...........##
...........##
..........###
.........####
.....###.#####
...####....###
..###........##.
###...........##..............##
##.............###..........####
................##.........###
.................###.....####
..................#########
....................#####`);
const fourthArm = stamp(12, 19, `.....###
......###
.......###
........##
.........##
.........##
........###
........##
.......##
......##
.....##
...###
...##`);

const pillar = stamp(5, 3, `.........####.
.......####..###
......###.....###
......##.......####
....##...........##.
....##............##.
...##.............###
..##...............##.
.###...............##.
.##................###
##..................##
##..................##
#..................##
###................#.
.###.............##
..###............##
..##...........###
....#..........##
....###......####
.....###....####
......##..#####
.......##.###
........###.
.........#`);

const pips = [
  stamp(14, 14, `.##
####
.##`),
  stamp(15, 14, `.#.
###
###`),
  stamp(14, 15, `..#.
.###
###.
.##`),
  stamp(15, 15, `.##
###
.##`),
];

// The grass has its own 48-pixel grid. One unit is two pixels in the
// drawing: green (#), white (+), and open space between the two tips.
const grassSize = 48;
const sprig = `...+++....
...###....
...###....
..##..##++
+###...##+
+##....#++
++#...##..
.+#..##...
.....#+...
....##+...
.....++...`;
const glints = sprig.replaceAll('#', '.').replaceAll('+', '#');

function sprigMasks(points) {
  const layer = (drawing) => inkMask(grassSize,
    points.map(([x, y]) => stamp(x, y, drawing)).join(''));
  return { green: layer(sprig), white: layer(glints) };
}

// The seven sprigs of the drawing are one arrangement across four tiles.
// Cutting the same artwork at the tile edges keeps the seam-crossing leaves
// whole. Positions are measured from the upper left of the four squares.
const drawnGrass = [[43, 19], [76, 25], [27, 35], [45, 39], [60, 41], [53, 54], [30, 57]];
const grassQuarters = [[0, 0], [48, 0], [0, 48], [48, 48]].map(([left, top]) => {
  const points = drawnGrass.map(([x, y]) => [x - left, y - top])
    .filter(([x, y]) => x > -10 && x < grassSize && y > -11 && y < grassSize);
  return sprigMasks(points);
});

// Other patch shapes have room for one to three sprigs in each square.
// The whole grouping leans toward the adjoining grass, with a different
// arrangement as its length or direction changes.
const looseGrass = [
  [[9, 16], [23, 23]],
  [[18, 18]],
  [[10, 25], [23, 9]],
  [[8, 16], [22, 9], [25, 28]],
];
const looseMasks = new Map();

// The sprigs are laid out from the grass as it is in the room, seen or not, so a
// patch keeps its arrangement as more of it comes into view (decision 282).
export function grassMasks(x, y, cells, size, roomKey) {
  function grassAt(cx, cy) {
    if (cx < 0 || cy < 0 || cx >= size || cy >= size) return false;
    return cells[cy * size + cx]?.t === 'grass';
  }
  const west = grassAt(x - 1, y);
  const east = grassAt(x + 1, y);
  const north = grassAt(x, y - 1);
  const south = grassAt(x, y + 1);
  const dx = Number(east) - Number(west);
  const dy = Number(south) - Number(north);
  if (dx && dy && grassAt(x + dx, y + dy)) {
    const left = Math.min(x, x + dx);
    const top = Math.min(y, y + dy);
    const extendsAcross = [top, top + 1].some(cy => grassAt(left - 1, cy) || grassAt(left + 2, cy));
    const extendsDown = [left, left + 1].some(cx => grassAt(cx, top - 1) || grassAt(cx, top + 2));
    if (!extendsAcross && !extendsDown) return grassQuarters[(y - top) * 2 + x - left];
  }
  const variation = (Math.imul(x + 1, 3) ^ (y + 1) ^ roomKey ^ (roomKey >>> 6)) & 3;
  const key = (dy + 1) * 12 + (dx + 1) * 4 + variation;
  if (!looseMasks.has(key)) {
    const points = looseGrass[variation].map(([sx, sy]) => [sx + dx * 6, sy + dy * 6]);
    looseMasks.set(key, sprigMasks(points));
  }
  return looseMasks.get(key);
}

const mask = (path, transform) => inkMask(32, path, transform);

function rotate(degrees) {
  return `rotate(${degrees} 16 16)`;
}

const floorMasks = pips.map((path) => mask(path));
const caps = [0, 90, 180, 270].map((angle) => mask(end, rotate(angle)));
const corners = [0, 90, 180, 270].map((angle) => mask(bend, rotate(angle)));
const forks = [0, 90, 180, 270].map((angle) => mask(fork, rotate(angle)));
const crossing = mask(fork + fourthArm);
const stone = mask(pillar);
const waves = [0, 1, 2, 3].map((orientation) => {
  const turn = orientation >= 2 ? rotate(90) : '';
  const flip = orientation % 2 ? 'translate(0 32) scale(1 -1)' : '';
  return swells.map((stroke) => mask(stroke, `${turn} ${flip}`));
});
// Most swells flow into a hollow. Occasionally two swells meet at a point,
// as they do along the top of the drawn room.
const rhythm = [0, 1, 0, 1, 1, 0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1];

const N = 1, E = 2, S = 4, W = 8;
const wallMasks = {
  0: stone,
  [W]: caps[0], [N]: caps[1], [E]: caps[2], [S]: caps[3],
  [E | S]: corners[0], [S | W]: corners[1], [W | N]: corners[2], [N | E]: corners[3],
  [W | N | E]: forks[0], [N | E | S]: forks[1],
  [E | S | W]: forks[2], [S | W | N]: forks[3],
  [N | E | S | W]: crossing,
};

function wallEdges(x, y, cells, size) {
  function joins(cx, cy) {
    if (cx < 0 || cy < 0 || cx >= size || cy >= size) return false;
    const cell = cells[cy * size + cx];
    return !!cell &&
      (cell.t === 'wall' || cell.t === 'door' || cell.t === 'golddoor' || cell.t === 'opendoor' ||
        cell.t === 'stairs' || cell.t === 'upstairs');
  }
  return (joins(x, y - 1) ? N : 0) | (joins(x + 1, y) ? E : 0) |
    (joins(x, y + 1) ? S : 0) | (joins(x - 1, y) ? W : 0);
}
// ---- the top floor's room (November 28) ---------------------------------------------------
// On a square of 96 of his pixels, the scale of his drawing of the first room (as the bed in
// symbols.js). Everything here is one bit ("keep it 1 bit") and his pixels exactly ("use my
// art exactly ... flip lines around, invert, put in order").
//
// The walls: "the walls which are different than the lower level", the long double line
// under the bed in his first drawing (from-roy/2026-11-28-bed.png), two strokes of 119 and
// 120 pixels with a gap of 18 between, 18 across. They are put in order along every wall:
// the strip runs on from square to square, the gap after the second stroke as long as the
// one between them, so a wall is his two strokes again and again, unbroken by the squares.
// Across the room it lies on its side (turned, the strip's rows becoming columns). A corner
// is the half of each that meets it.
const DRAWN = 96;
const WALL_STRIP = `
...........#......
...........#.....#
##.........#.....#
##.........#.....#
##.........#.....#
##.........#.....#
##.##......#.....#
##..#............#
##..#............#
##..#............#
##..#...........#.
##..#...........#.
##..#...........#.
##..#...........#.
##..#...........#.
##..#...........#.
.#..#...........#.
.#..#...........#.
.#..#...........#.
.#..#...........#.
.#..#...........#.
.#..#...........#.
.#..#...........#.
.#..#...........#.
.#..#...........#.
.#..#...........#.
.#.#............#.
.#.#............#.
...#..............
...#..............
...#........#.....
...#........#.....
...#........#..#..
...#........#..#..
...#.......##..#..
..##.......##..#..
..##.......##..#..
..##.......##..#..
...#.......##..#..
...#.......##..#..
...#.......##..#..
...#.......##..#..
...........##..#..
...........##..#..
...#.......##..#..
...#.......##..#..
...#.......##..#..
..#........##..#..
..#........##..#..
..#........##..#..
..#........##..#..
..#........##..#..
..#........##..#..
..#........##..#..
..#........##.##..
..#........##.##..
..#........#..##..
..##.......#..##..
..##.......#..##..
..##.......#..##..
..##.......#..##..
..##.......#..##..
..##.......#..##..
..##.......#..##..
..##.......#..##..
..##.......#..##..
..##.......#..##..
..###......#..##..
..###......#..##..
..###......#..##..
..###......#...#..
..###......#...#..
..###..........#..
..###..........#..
..###..........#..
..###..........#..
..###..........#..
..###..........#..
..###..........#..
..###..........#..
..###..........#..
..###..........#..
..###..........#..
..###..........#..
..###..........#..
..#.#..........#..
..#.#..........#..
..#.#..........##.
..#.#..........##.
..#.#..........##.
..#.#..........##.
..#.#..........##.
.##.#..........##.
.##.#..........##.
.##.#..........##.
.##.#..........##.
.##.#.#.........#.
.##.#.#.........#.
.##.#.#.........#.
.##.#.#......#..#.
.#..#.#......#..#.
.#..#.#......#...#
.#..##.......#...#
.#..##.......#...#
.#..##.....#.#...#
.#..##.....#.#...#
.#..##.....#.#...#
.#...#.....#.#...#
.#...#.....#.#....
.#...#.....#.#....
.#...#.....#.#....
.#...#.....#.#....
.#...#....##.#....
.#...#....##.#....
.#...#....##.#....
.#...#....##.#....
.#...#....##.#....
.#...#.......#....
.#...........#....
..................
..................
..................
..................
..................
..................
..................
..................
..................
..................
..................
..................
..................
..................
..................
..................
..................
..................
..............#...
...#..........#...
..##...#......#...
..##...#......##..
..##...#......##..
..##...#......##..
..#....#......##..
..#....#......##..
.......#.....#.#..
.......#.....#.#..
.......#.....#.#..
.......#.....#.#..
.......#.....##...
.......#.....##...
.......#.....##...
.....#.#.....##...
.....#.#.....##...
.....#.#.....##...
.....#.#.....##...
.....#.......##...
.....#.......##...
.....#.......##...
.....#......#.#...
.....#......#.#...
.....#......#.#...
.....#......#.#...
.....#......#.#...
.....#......#.#...
.....#......###...
.....#......###...
.....#......#.....
.....#......#.....
.....#......#.....
.....#......#.....
.....#.....##.....
..##.#.....##.....
...#.#.....##.....
...###.....#......
...###.....#......
...###.....#......
...###.....#......
...###.....#......
...###..#..#......
...###..#..#......
...###..#..#......
..#.##..#..#......
..#.##..#..#......
..#.##..#..#......
..#.##..#..#......
..#.##..#..#......
..#.##..#..#......
..#.##..#..#......
..#.##..#.##......
..#.##...###......
..#.#....###......
..#.#....###......
..#.#....###......
..#......###......
..#......###......
..#......###......
..#......###......
..........##......
...#......##......
...#......##......
...#......##......
...#......##......
...##....###......
...##....###......
...##....###......
...##....###......
...##....###......
..#.#....###......
..#.#....#........
....#....#........
....#.............
....#.............
....#.............
....#.............
....#...##........
....#...##........
....#...##........
....#...##..#.....
....#...##..#.....
....#.......#.....
....#.......##....
....#.......##....
....#........#....
....#........#....
....#........#....
....#........##...
....#........##...
....#........##...
....#........##...
....#.......#.#...
....#.......#.#...
....#.......#.#...
....#.......#.#...
....#.......#.#...
....#.........#...
....#.........#...
....#........##...
....#........##...
....#........##...
....#.........##..
....#.........##..
....#..........#..
....#..........#..
....#..........#..
..#.#..........#..
..#.#..........#..
..#.#..........#..
..#.#..........#..
..#.#.............
.##.###...........
.##.###...........
.#.####...........
.#.####...........
.#.####...........
....###...........
....#.............`.trim().split('\n');
const WALL_GAP = 18;
const WALL_PERIOD = WALL_STRIP.length + WALL_GAP;
const WALL_ACROSS = WALL_STRIP[0].length;
const WALL_LEFT = Math.floor((DRAWN - WALL_ACROSS) / 2);

// The walls vary ("same with the walls and stuff. use my drawings remember"). Along each wall
// his strokes follow one another, each chosen afresh: either of his two strokes; one in six
// only a length of one, at least 40 of its pixels; flipped along its length or not; flipped
// across or not; moved a pixel to one side, the other, or not at all; and one in twelve
// inverted, ink and none swapped across its own 18 by its length. The gaps between run from
// 12 to 24 of his pixels (his was 18), and the first begins somewhere near the corner, so
// walls side by side never start together. His strokes are the strip's runs of rows with ink:
// the first 119 rows, then after his gap the next 120.
const STROKES = (() => {
  const runs = [];
  WALL_STRIP.forEach((row, k) => {
    const ink = row.includes('#');
    const last = runs[runs.length - 1];
    if (ink && last && last.end === k) last.end = k + 1;
    else if (ink) runs.push({ start: k, end: k + 1 });
  });
  return runs;
})();
export const WALL_INVERTED = 12; // tuning, provisional, as are the four below
const WALL_PIECE = 6;
const WALL_PIECE_LEAST = 40;
const WALL_GAPS = [12, 24];
const WALL_SHIFT = 1;
const wallLines = new Map();
// The strokes along wall `line` (a column's if `upright`, else a row's), from its start, in
// his pixels from the room's corner.
export function wallLine(line, upright) {
  const key = `${upright ? 'v' : 'h'}${line}`;
  if (wallLines.has(key)) return wallLines.get(key);
  const next = chooser(stirred(line, upright ? 1 : 2, 5));
  const strokes = [];
  let k = -next(WALL_GAPS[1] + 1);
  while (k < DRAWN * 12) {
    const src = next(STROKES.length);
    const whole = STROKES[src].end - STROKES[src].start;
    let from = 0;
    let len = whole;
    if (next(WALL_PIECE) === 0) {
      len = WALL_PIECE_LEAST + next(whole - WALL_PIECE_LEAST + 1);
      from = next(whole - len + 1);
    }
    strokes.push({
      start: k, len, src, from,
      along: next(2) === 1,
      across: next(2) === 1,
      shift: next(2 * WALL_SHIFT + 1) - WALL_SHIFT,
      inverted: next(WALL_INVERTED) === 0,
    });
    k += len + WALL_GAPS[0] + next(WALL_GAPS[1] - WALL_GAPS[0] + 1);
  }
  wallLines.set(key, strokes);
  return strokes;
}
// Ink at `k` along wall `line`, `c` across the strip (which may be a pixel outside it).
function wallInk(line, k, c, upright) {
  const st = wallLine(line, upright).find((one) => k >= one.start && k < one.start + one.len);
  if (!st) return false;
  const col = c - st.shift;
  if (col < 0 || col >= WALL_ACROSS) return false;
  const off = k - st.start;
  const r = STROKES[st.src].start + st.from + (st.along ? st.len - 1 - off : off);
  const ink = WALL_STRIP[r][st.across ? WALL_ACROSS - 1 - col : col] === '#';
  return st.inverted ? !ink : ink;
}

// The floor's square, "this room is tiled (the squares)": his square, his pixels exactly,
// one bit, cut from his sheet of drawings (from-roy/2026-11-29-icons.png), 51 by 54
// from (1255, 338). The sheet is at the scale of his bed, so the square is on the
// bed's square of 96: one to each square of the floor, in its middle and smaller than it
// ("tiles should be smaller"), each lying its own way ("make them variable while using
// inversion flips and so on"), as below.
const TILE = `
............##
.......##########.............#######
....#######..........#...............####....##
...#######.................................#####
............................................####
.............................................###
..............................................##
...............................................#
...............................................#

.####
.####
.####
.###
.###
.#

.................................................#
.................................................#
.................................................#
.................................................#
.................................................#
................................................##
................................................##
................................................##
................................................##
................................................##
................................................##
................................................##
................................................##
................................................##
..#.............................................#
.##.............................................#
.##.............................................#
.##
.##
.##
.##
.###
.###
.###
####............................................#
####...........................................##
####...........................................##
####...........................................###
####...........................................###
####...........................................###
................................................###
................................................###
................................................###
.................................................##
........................####.....................##
............################################.....#
..###############..........############`.slice(1).split('\n');
const TILE_WIDE = Math.max(...TILE.map((row) => row.length));

const drawnSquare = (path) => inkMask(DRAWN, path);
// A one-bit grid of DRAWN squares, as rows of # and ., into a mask.
function gridMask(grid) {
  return drawnSquare(stamp(0, 0, grid.map((row) => row.map((on) => (on ? '#' : '.')).join('')).join('\n')));
}
// Three kinds of tile. Most are "plain" tiles (November 29: "make the tiles smaller and more
// uniform not the solid or half solid one, make them noted as "plain" tiles"): his square
// whole, in the middle of its square, smaller than the others, lying as drawn or one of the
// seven other ways a square can lie (turned on its side, flipped). The others are as they
// were: one in fourteen "solid", inverted, ink and none swapped across the drawing's own box;
// and, of those in two halves, one in fourteen "half solid", one half inverted: two or three
// in a room. These two may be in halves (left and right, or top and bottom), each half from
// his square flipped its own way, so its lines break and meet in new places, and are moved
// up to 6 of his pixels each way from the middle of their square. All tuning, provisional.
export const TILE_INVERTED = 14;
const TILE_HALF_INVERTED = 14;
const TILE_NUDGE = 6;
export function tileWay(x, y, roomKey) {
  const next = chooser(stirred(x, y, roomKey | 0));
  const turned = next(2) === 1;
  const split = ['', 'across', 'down'][next(3)];
  const a = next(4);
  const b = split ? next(4) : a;
  let inverted = '';
  if (next(TILE_INVERTED) === 0) inverted = 'whole';
  else if (split && next(TILE_HALF_INVERTED) === 0) inverted = next(2) ? 'second' : 'first';
  const dx = next(2 * TILE_NUDGE + 1) - TILE_NUDGE;
  const dy = next(2 * TILE_NUDGE + 1) - TILE_NUDGE;
  // the same choices as before for every square, so the solid and half solid ones stay where
  // they were; a plain one keeps only how it lies
  if (!inverted) return { kind: 'plain', turned, split: '', a, b: a, inverted, dx: 0, dy: 0 };
  return { kind: inverted === 'whole' ? 'solid' : 'half solid', turned, split, a, b, inverted, dx, dy };
}
const flipGrid = (g, f) => {
  let out = g;
  if (f & 1) out = out.map((row) => [...row].reverse());
  if (f & 2) out = [...out].reverse();
  return out;
};
export function tileGrid(way) {
  let base = TILE.map((row) => Array.from({ length: TILE_WIDE }, (_, x) => row[x] === '#'));
  if (way.turned) base = base[0].map((_, x) => base.map((row) => row[x]));
  const first = flipGrid(base, way.a);
  const second = flipGrid(base, way.b);
  const midX = Math.floor(base[0].length / 2);
  const midY = Math.floor(base.length / 2);
  return base.map((row, y) => row.map((_, x) => {
    const isSecond = way.split === 'across' ? x >= midX : way.split === 'down' ? y >= midY : false;
    const on = (isSecond ? second : first)[y][x];
    const inv = way.inverted === 'whole' || way.inverted === (isSecond ? 'second' : 'first');
    return inv ? !on : on;
  }));
}
// The tile smaller than its square ("make tiles much smaller / should be 1/3 size", "no not 3x3
// just one smaller square in the middle"): one to a square, in the middle, lying its own way.
// The solid and half solid ones are drawn on a square of three times 96 of his pixels, so his
// square is shown a third the size; the plain ones smaller still ("make the tiles smaller"),
// on four times 96, a quarter the size (tuning, provisional). pixels.js fits each to the
// screen with each of his lines kept at least a pixel wide, never greyed and never lost.
export const TILE_SCALE = { plain: 4, solid: 3, 'half solid': 3 };
const floorTiles = new Map();
function floorTile(x, y, roomKey) {
  const way = tileWay(x, y, roomKey);
  const key = JSON.stringify(way);
  if (!floorTiles.has(key)) {
    const square = DRAWN * TILE_SCALE[way.kind];
    const tile = tileGrid(way);
    const grid = Array.from({ length: square }, () => Array(square).fill(false));
    const left = Math.floor((square - tile[0].length) / 2) + way.dx;
    const top = Math.floor((square - tile.length) / 2) + way.dy;
    tile.forEach((row, ty) => row.forEach((on, tx) => { if (on) grid[top + ty][left + tx] = true; }));
    const rows = grid.map((row) => row.map((on) => (on ? '#' : '.')).join('')).join('\n');
    floorTiles.set(key, inkMask(square, stamp(0, 0, rows)));
  }
  return floorTiles.get(key);
}

// A wall square at (x, y) with walls on the sides in `edges`: the strip running down a
// column for north and south, across a row for east and west, each from the middle out.
const builtWalls = new Map();
function builtWall(x, y, edges) {
  const key = `${x},${y},${edges}`;
  if (builtWalls.has(key)) return builtWalls.get(key);
  const grid = Array.from({ length: DRAWN }, () => Array(DRAWN).fill(false));
  const half = DRAWN / 2;
  const down = (from, to) => {
    for (let r = from; r < to; r++) {
      for (let c = -WALL_SHIFT; c < WALL_ACROSS + WALL_SHIFT; c++) if (wallInk(x, y * DRAWN + r, c, true)) grid[r][WALL_LEFT + c] = true;
    }
  };
  const across = (from, to) => {
    for (let c = from; c < to; c++) {
      for (let k = -WALL_SHIFT; k < WALL_ACROSS + WALL_SHIFT; k++) if (wallInk(y, x * DRAWN + c, k, false)) grid[WALL_LEFT + k][c] = true;
    }
  };
  if (edges & N) down(0, half);
  if (edges & S) down(half, DRAWN);
  if (edges & W) across(0, half);
  if (edges & E) across(half, DRAWN);
  if (!edges) down(0, DRAWN); // a wall on its own: one length, upright
  const mask = gridMask(grid);
  builtWalls.set(key, mask);
  return mask;
}

// A wall is shaped by the walls really beside it, seen or not, so what you see of it
// never changes as more of the room comes into view (decision 282): a length of wall
// running out of sight is never drawn as a pillar first.
// style: 'tiled' for the top floor's room (its tiles and its walls), else the caves below.
export function terrainMask(tile, x, y, cells, size, roomKey, style = null) {
  if (style === 'tiled') {
    if (tile === 'floor') return floorTile(x, y, roomKey);
    if (tile !== 'wall') return null;
    return builtWall(x, y, wallEdges(x, y, cells, size));
  }
  const seed = Math.imul(x + 1, 179) ^ Math.imul(y + 1, 541) ^ (roomKey | 0);
  const variation = (seed ^ (seed >>> 3) ^ (seed >>> 7)) & 3;
  if (tile === 'floor') return floorMasks[variation];
  if (tile !== 'wall') return null;
  const edges = wallEdges(x, y, cells, size);
  if (edges === (E | W)) {
    // Match the height of one crest beside the central passage on each rim.
    // The rest of the wall keeps its irregular rhythm.
    if (x === Math.floor(size / 2) - 1 && (y === 0 || y === size - 1)) {
      return waves[y === 0 ? 0 : 1][1];
    }
    const beat = rhythm[(x + 3 * y + (roomKey >>> 2)) & 15];
    return waves[beat][variation];
  }
  if (edges === (N | S)) {
    const beat = rhythm[(y + 3 * x + (roomKey >>> 6)) & 15];
    return waves[2 + beat][variation];
  }
  return wallMasks[edges];
}
