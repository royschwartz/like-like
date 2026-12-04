import { stamp, inkMask, inkMaskOf } from './ink.js';
import { COARSE, coarsen, rowsOf } from './coarse.js';
// ---- variance -------------------------------------------------------------------------------
// The same drawings many ways, all his pixels ("use your own judgement for this algorithm. you
// can get variance in all sorts of ways do them all"): turned, flipped, put in order with the
// gaps between them changed; never inverted (November 29: "the inverted walls and inversion in
// general should not be used"). Every choice comes from where the thing is, so a room is the
// same every time it's drawn.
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

// ---- walls along the edge of the open ground (December 3) -----------------------------------
// "I think the walls should be pushed in so the things near the edge are actually near the edge",
// "they should be pushed in for the lower levels too", "closet should be almost against the
// wall"; then "in general the walls might be pushed in even further, maybe close to where the @
// symbol is if its near them", "where the border of the @ symbol is at least". A wall was drawn
// through the middle of its own square, half a square and more from whatever stood beside it.
// Now a wall is drawn along the edge of the open ground it faces: one length of wall to each
// side of its square that has open ground beyond, on the line between the two squares, so two
// lengths that turn a corner meet at the corner of the squares, and a wall with ground on both
// sides shows both its faces. Open ground is anything that isn't wall or the nothing outside a
// room; a doorway, a door and stairs count, so the wall runs along their sides too.
//
// A length of wall lies over the edge of its square, so a wall's drawing is on a square
// WALL_WIDE times its own, its own square in the middle (edition.css draws it over the squares
// beside). With the walls there, the outer half of a room's outside squares is empty, and the
// screen shows the room from the middle of them (edition.css: "then expand the grid").
export const WALL_WIDE = 2;
const SQUARE = 32; // a square as it is shown
const OVER = (SQUARE * (WALL_WIDE - 1)) / 2; // a wall's drawing goes this far over each edge
const FACE_N = 1, FACE_E = 2, FACE_S = 4, FACE_W = 8;
const SIDES = [[FACE_N, 0, -1], [FACE_E, 1, 0], [FACE_S, 0, 1], [FACE_W, -1, 0]];
const kindAt = (cells, size, x, y) => (x < 0 || y < 0 || x >= size || y >= size ? null : cells?.[y * size + x]?.t ?? null);
const isOpen = (t) => !!t && t !== 'wall' && t !== 'void';
// Which sides of the wall at (x, y) face open ground: N 1, E 2, S 4, W 8.
export function wallFaces(x, y, cells, size) {
  let faces = 0;
  for (const [side, dx, dy] of SIDES) if (isOpen(kindAt(cells, size, x + dx, y + dy))) faces |= side;
  return faces;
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
// Kept on a square of 96 of his pixels, the scale of his drawing of the first room (as the bed
// and chest in symbols.js). Everything here is one bit ("keep it 1 bit") and his pixels exactly
// ("use my art exactly ... flip lines around, invert, put in order"), but never inverted:
// "the inverted walls and inversion in general should not be used" (November 29). It is put
// together from his pixels as before, and then shown three of them to one (coarse.js), a
// square 32 across as the caves' are: "make things more low res in the chamber matching the
// style better", "just change the resolution and such", "make the liner thicker".
//
// The walls: "the walls which are different than the lower level", the long double line
// under the chest in his first drawing (from-roy/2026-11-28-bed.png), two strokes of 119 and
// 120 pixels with a gap of 18 between, 18 across. They are put in order along every wall:
// the strip runs on from square to square, the gap after the second stroke as long as the
// one between them, so a wall is his two strokes again and again, unbroken by the squares.
// Across the room it lies on its side (turned, the strip's rows becoming columns). A corner
// is the half of each that meets it.
const DRAWN = 96;
const SHOWN = DRAWN / COARSE; // a square as it is shown: 32 across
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
// only a length of one, at least 40 of its pixels, cut from it, never stretched; flipped along
// its length or not; flipped across or not; moved a pixel to one side, the other, or not at
// all. Never inverted ("the inverted walls and inversion in general should not be used"). The
// gaps between run from 12 to 24 of his pixels (his was 18), and the first begins somewhere
// near the corner, so walls side by side never start together. His strokes are the strip's
// runs of rows with ink: the first 119 rows, then after his gap the next 120. Every pixel of a
// wall is a pixel of his strip, one for one, before it is shown three to one (shownWall).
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
const WALL_PIECE = 6; // tuning, provisional, as are the three below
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
    });
    next(12); // once whether it was inverted: passed over, so every stroke stays where it was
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
  return WALL_STRIP[r][st.across ? WALL_ACROSS - 1 - col : col] === '#';
}

// The floor's square, "this room is tiled (the squares)": his square, his pixels exactly,
// one bit, cut from his sheet of drawings (from-roy/2026-11-29-icons.png), 51 by 54
// from (1255, 338). The sheet is at the scale of his first drawing, so the square is on its
// square of 96: one to each square of the floor, in its middle and smaller than it ("tiles
// should be smaller"), each lying its own way, as below.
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

const shownSquare = (path) => inkMask(SHOWN, path);

// Every tile is a "plain" tile (November 29: "make the tiles smaller and more uniform", "make
// them noted as "plain" tiles"; then "the inverted walls and inversion in general should not
// be used", so the solid and half solid ones are gone): his square whole, in the middle of its
// square, a quarter its size, lying as drawn or one of the seven other ways a square can lie
// (turned on its side, flipped). The choices are made as they were, so each square lies as it
// did; those that once chose halves, inversion or a nudge are passed over.
export function tileWay(x, y, roomKey) {
  const next = chooser(stirred(x, y, roomKey | 0));
  const turned = next(2) === 1;
  next(3); // once whether it was in halves
  const a = next(4);
  return { turned, a };
}
// A one-bit grid of a square as it is shown, SHOWN across, into a mask.
function gridMask(grid) {
  return shownSquare(stamp(0, 0, rowsOf(grid)));
}
const flipGrid = (g, f) => {
  let out = g;
  if (f & 1) out = out.map((row) => [...row].reverse());
  if (f & 2) out = [...out].reverse();
  return out;
};
// A square lying the way `way` says: turned on its side or not, then flipped.
function lying(base, way) {
  if (way.turned) base = base[0].map((_, x) => base.map((row) => row[x]));
  return flipGrid(base, way.a);
}
// His square, his pixels, lying its way.
export function tileGrid(way) {
  return lying(TILE.map((row) => Array.from({ length: TILE_WIDE }, (_, x) => row[x] === '#')), way);
}
// The tile smaller than its square ("make tiles much smaller / should be 1/3 size", "no not 3x3
// just one smaller square in the middle", "make the tiles smaller"): one to a square, in the
// middle, lying its own way, a quarter the size (tuning, provisional). So twelve of his pixels
// go to one of the room's, a quarter of three to one, and his square of 51 by 54 comes to 5 by
// 5: it is made coarse once, as he drew it, the 5 by 5 centred on it, and that is what is
// turned and flipped, so every tile is the same square lying a different way. Its sides are
// where his are, and so are the breaks in them.
export const TILE_SCALE = 4;
const TILE_K = COARSE * TILE_SCALE;
const COARSE_TILE = (() => {
  const across = Math.ceil(TILE_WIDE / TILE_K);
  const down = Math.ceil(TILE.length / TILE_K);
  const tile = tileGrid({ turned: false, a: 0 });
  return coarsen(tile, TILE_K, Math.floor((across * TILE_K - TILE_WIDE) / 2), Math.floor((down * TILE_K - TILE.length) / 2));
})();
// The tile as it is shown, lying its way: 5 by 5.
export function shownTile(way) {
  return lying(COARSE_TILE, way);
}
const floorTiles = new Map();
function floorTile(x, y, roomKey) {
  const way = tileWay(x, y, roomKey);
  const key = JSON.stringify(way);
  if (!floorTiles.has(key)) {
    const tile = shownTile(way);
    const left = Math.floor((SHOWN - tile[0].length) / 2);
    const top = Math.floor((SHOWN - tile.length) / 2);
    floorTiles.set(key, shownSquare(stamp(left, top, rowsOf(tile))));
  }
  return floorTiles.get(key);
}

// A wall square at (x, y) with walls on the sides in `edges`: the strip running down a
// column for north and south, across a row for east and west, each from the middle out. A
// corner ("I like the corners but for corners make sure that when you use half you're not
// stretching but just taking a portion of the image I gave you") is the half of each line that
// falls in its square: the same pixels a whole length of wall would have there, cut off at the
// middle, never squeezed. As rows of booleans, DRAWN square.
export function wallGrid(x, y, edges) {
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
  return grid;
}
// The wall square as it is shown: put together from his pixels, then three of them to one.
// The coarse pixels' edges are the squares' edges too, so a wall still runs on from square to
// square unbroken.
export function shownWall(x, y, edges) {
  return coarsen(wallGrid(x, y, edges));
}

// The top room's wall as it is drawn now (December 3, "the walls might be pushed in even
// further, maybe close to where the @ symbol is", "where the border of the @ symbol is at
// least"): his long double line along each side of the wall's square that faces open ground,
// just inside the open square, WALL_IN of his pixels from its edge, so its far side is where
// the ring of your sign comes to when you stand there. The same strokes, in order along the
// line they lie on, as ever. Where two lines turn a corner each is cut where they meet (or
// runs on to meet the other, round a corner that sticks out), never stretched. As rows of
// booleans, his pixels, on a square WALL_WIDE times the wall's, the wall's in its middle.
// gap: rows (or columns) of the wall's square left empty along an upright line, [from, to),
// where a lantern is set in it.
export const WALL_IN = 3;
const WALL_MEET = WALL_IN + WALL_ACROSS / 2; // from the squares' corner to where two lines meet
export function facedWallGrid(x, y, cells, size, gap = null) {
  const faces = wallFaces(x, y, cells, size);
  if (!faces) return null;
  const wide = DRAWN * WALL_WIDE;
  const origin = (wide - DRAWN) / 2;
  const grid = Array.from({ length: wide }, () => Array(wide).fill(false));
  const put = (r, c) => {
    if (r >= -origin && c >= -origin && r < DRAWN + origin && c < DRAWN + origin) grid[origin + r][origin + c] = true;
  };
  for (const [side, dx, dy] of SIDES) {
    if (!(faces & side)) continue;
    const upright = dx !== 0;
    // how each end is cut short (a corner turning in) or runs on (a corner sticking out)
    const end = (step) => {
      const [ax, ay] = upright ? [0, step] : [step, 0];
      const ground = kindAt(cells, size, x + dx + ax, y + dy + ay); // beside the open square, along the wall
      if (ground === 'wall') return WALL_MEET;
      return isOpen(ground) && isOpen(kindAt(cells, size, x + ax, y + ay)) ? -WALL_MEET : 0;
    };
    const [from, to] = [end(-1), DRAWN - end(1)];
    // the near side of the line, across: in the open square, WALL_IN from its edge
    const near = dx > 0 || dy > 0 ? DRAWN + WALL_IN : -WALL_IN - WALL_ACROSS;
    const line = upright ? x + (dx > 0 ? 1 : 0) : y + (dy > 0 ? 1 : 0); // the edge it lies along
    for (let k = from; k < to; k++) {
      if (upright && gap && k >= gap[0] && k < gap[1]) continue;
      for (let c = -WALL_SHIFT; c < WALL_ACROSS + WALL_SHIFT; c++) {
        if (!wallInk(line, (upright ? y : x) * DRAWN + k, c, upright)) continue;
        if (upright) put(k, near + c);
        else put(near + c, k);
      }
    }
  }
  return grid;
}
const builtWalls = new Map();
function builtWall(x, y, cells, size, gap) {
  const faces = wallFaces(x, y, cells, size);
  if (!faces) return null;
  // what shapes it: its faces, and what is beside each end of each
  const round = [-1, 0, 1].flatMap((dy) => [-1, 0, 1].map((dx) => {
    const t = kindAt(cells, size, x + dx, y + dy);
    return t === 'wall' ? 'w' : isOpen(t) ? 'o' : '-';
  })).join('');
  const key = `${x},${y},${round},${gap ?? ''}`;
  if (!builtWalls.has(key)) {
    const shown = coarsen(facedWallGrid(x, y, cells, size, gap));
    builtWalls.set(key, inkMask(SQUARE * WALL_WIDE, stamp(0, 0, rowsOf(shown))));
  }
  return builtWalls.get(key);
}
// Where a lantern is set in an upright wall of the top room: the rows of the wall's square it
// takes, in his pixels, the line left empty there (symbols.js puts the lantern in them).
export const LANTERN_SET = { top: 9, high: 13 }; // in pixels of the square as shown
const LANTERN_GAP = [LANTERN_SET.top * COARSE, (LANTERN_SET.top + LANTERN_SET.high) * COARSE];

// A wall is shaped by the walls really beside it, seen or not, so what you see of it
// never changes as more of the room comes into view (decision 282): a length of wall
// running out of sight is never drawn as a pillar first.
// style: 'tiled' for the top floor's room (its tiles and its walls), else the caves below.
// hung: a lantern hangs on this wall (December 2). A wall along the top is then always a swell,
// never a hollow, so the lantern has room under it to touch it ("touching the walls").
// A wall's mask is on a square WALL_WIDE times its own (December 3, above); null for a wall
// with no open ground beside it, which has nothing to draw.
export function terrainMask(tile, x, y, cells, size, roomKey, style = null, hung = false) {
  if (style === 'tiled') {
    if (tile === 'floor') return floorTile(x, y, roomKey);
    if (tile !== 'wall') return null;
    return builtWall(x, y, cells, size, hung ? LANTERN_GAP : null);
  }
  const seed = Math.imul(x + 1, 179) ^ Math.imul(y + 1, 541) ^ (roomKey | 0);
  const variation = (seed ^ (seed >>> 3) ^ (seed >>> 7)) & 3;
  if (tile === 'floor') return floorMasks[variation];
  if (tile !== 'wall') return null;
  return caveWall(x, y, cells, size, roomKey, hung);
}
// The caves' wall at (x, y): one of his waves, whole, to each side that faces open ground, its
// middle on the edge of the square (December 3, above). The waves are the lengths of wall of
// his drawn room, as they were before November 28; its bends, ends and forks are not used now,
// two lengths meeting at the squares' corner instead.
const TURNS = [0, 1, 2, 3].map((orientation) => `${orientation >= 2 ? rotate(90) : ''} ${orientation % 2 ? 'translate(0 32) scale(1 -1)' : ''}`);
const caveWalls = new Map();
function caveWall(x, y, cells, size, roomKey, hung) {
  const faces = wallFaces(x, y, cells, size);
  if (!faces) return null;
  const lengths = [];
  for (const [side, dx, dy] of SIDES) {
    if (!(faces & side)) continue;
    const upright = side === FACE_E || side === FACE_W;
    const other = side === FACE_N || side === FACE_W ? 7 : 0; // a wall's two faces keep their own time
    const seed = Math.imul(x + 1, 179) ^ Math.imul(y + 1, 541) ^ (roomKey | 0) ^ Math.imul(other, 0x2545f491);
    let variation = (seed ^ (seed >>> 3) ^ (seed >>> 7)) & 3;
    let beat;
    if (upright) beat = rhythm[(y + 3 * x + (roomKey >>> 6) + other) & 15];
    else {
      // under a lantern always a swell, away from the ground, so it has room to hang
      beat = hung && side === FACE_S ? 0 : rhythm[(x + 3 * y + (roomKey >>> 2) + other) & 15];
      // Match the height of one crest beside the central passage on each rim.
      const rim = (y === 0 && side === FACE_S) || (y === size - 1 && side === FACE_N);
      if (rim && x === Math.floor(size / 2) - 1) [beat, variation] = [y === 0 ? 0 : 1, 1];
    }
    lengths.push([side, (upright ? 2 : 0) + beat, variation, OVER + dx * (SQUARE / 2), OVER + dy * (SQUARE / 2)]);
  }
  const key = lengths.map((l) => l.slice(0, 3).join('.')).join('|');
  if (!caveWalls.has(key)) {
    caveWalls.set(key, inkMaskOf(SQUARE * WALL_WIDE, lengths.map(([, orientation, variation, left, top]) => (
      { path: swells[variation], transform: `translate(${left} ${top}) ${TURNS[orientation]}` }))));
  }
  return caveWalls.get(key);
}
