import { stamp, inkMask } from './ink.js';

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
// art exactly ... flip lines around, invert, put in order"), but the floor's square.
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
const stripRow = (k) => WALL_STRIP[((k % WALL_PERIOD) + WALL_PERIOD) % WALL_PERIOD] ?? '';

// The floor's square, "this room is tiled (the squares)": Claude's stand-in until his
// drawing of it comes as a file (it came only as a picture), 24 across as his was, small
// ("tiles should be smaller"), its strokes two pixels as his were.
const TILE = 24;
const tileGrid = Array.from({ length: TILE }, (_, y) => Array.from({ length: TILE }, (_, x) =>
  (y < 2 || y >= TILE - 2 || x < 2 || x >= TILE - 2) && !(y < 2 && x >= 3 && x < 5)));

const drawnSquare = (path) => inkMask(DRAWN, path);
// A one-bit grid of DRAWN squares, as rows of # and ., into a mask.
function gridMask(grid) {
  return drawnSquare(stamp(0, 0, grid.map((row) => row.map((on) => (on ? '#' : '.')).join('')).join('\n')));
}
const tileMask = (() => {
  const grid = Array.from({ length: DRAWN }, () => Array(DRAWN).fill(false));
  const at = Math.floor((DRAWN - TILE) / 2);
  tileGrid.forEach((row, y) => row.forEach((on, x) => { if (on) grid[at + y][at + x] = true; }));
  return gridMask(grid);
})();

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
      const row = stripRow(y * DRAWN + r);
      for (let c = 0; c < row.length; c++) if (row[c] === '#') grid[r][WALL_LEFT + c] = true;
    }
  };
  const across = (from, to) => {
    for (let c = from; c < to; c++) {
      const row = stripRow(x * DRAWN + c);
      for (let k = 0; k < row.length; k++) if (row[k] === '#') grid[WALL_LEFT + k][c] = true;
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
  const seed = Math.imul(x + 1, 179) ^ Math.imul(y + 1, 541) ^ (roomKey | 0);
  const variation = (seed ^ (seed >>> 3) ^ (seed >>> 7)) & 3;
  if (style === 'tiled') {
    if (tile === 'floor') return tileMask;
    if (tile !== 'wall') return null;
    return builtWall(x, y, wallEdges(x, y, cells, size));
  }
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
