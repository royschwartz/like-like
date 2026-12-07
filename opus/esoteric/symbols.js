import { stamp, inkMask } from './ink.js';
import { COARSE, inkRows, rowsOf, coarseDrawing } from './coarse.js';
import { inkGrid } from './pixels.js';
import { WALL_IN, LANTERN_SET, WALL_WIDE } from './terrain.js';

// Object stamps on a 36-pixel square. Dots leave the ground showing through.
// The player is his spiral; the portrait and the cut stair treads follow marks in his room drawing.
const stamps = {
  // His spiral, drawn by hand (decision 301), traced as it is on the grid, wobbles and
  // the small marks inside it kept. White on the dark, his black on white inverted.
  player: `
..........##..............
........#########.........
......#############.......
.....################.#...
....#####.......######....
...####...........#####...
..####..............###...
..###....#######.....###..
.###.....##########..###..
.###....##......####..##..
###....##........###..###.
###...###........###..###.
###...###..#.....###..####
###...###..#.##..###..####
###...###..#.#...###..####
.##....###.......##...###.
.###....##......###...###.
..##.....##########...###.
..###.....######.##.####..
..####...........######...
...####........#######....
....####...........##.....
.....####.................
......###########.........
.........########.........
...........#####..........`,

  statue: `
....###########......
.####.........##..#..
##.............#..##.
#..............#..##.
#......##...#..#..##.
#..#...###.....#..##.
#..##...##.....#..##.
#..##..........#..##.
...##......##..#.###.
...###.....##..#.###.
#..###....###..#####.
#..###.........#####.
#..####........#####.
#..####........#####.
#..##################
##.............######
.##...........#######
..####.......######..
.....###########.....`,

  stairs: `
...#####..##..####...
...#####.####.####...
...####...###.####...
...####...###..###...
...####...####.###...
...####....###.###...
.....................
.....................
.....................
..#####..######.###..
..#####..####..####..
..####..####..#####..
..###..####..######..
..###.####..#######..
..#######...#######..
.....................
.....................
.....................
#####..##############
######....###.#######
#######...###..######
#######....###.######
##.####....###.######
###.####...###..#####
########....##..#####`,

  // The entrance has one worn sill and a rope hanging through an open ring.
  entrance: `
........#######......
.....####....###.....
...###.........##....
..##......##....##...
.##......###.....###.
.##.....###.....###..
..###...##....###....
....#####..####......
.......##............
......###............
......##.............
.......##............
........##...........
........##...........
...##..###......##...
.#######.....#####...
###........#####.....
..############.......`,

  // The locked gate hangs in the opening. A single cut catches one facet.
  golddoor: `
.......#.......
......###......
.....#####.....
....#####.#....
...#####..##...
..#####..####..
.#####..######.
#####..########
.####..#######.
..###.#######..
...#########...
....#######....
.....#####.....
......###......
.......#.......`,

  // The mother (November 20): "use Orda art for this - combine with letter m". The Crooked
  // Hand m, a bar with three stems hanging from it, under the Orda mother's small head; the
  // outer stems are her long strands, sweeping out. The draft he chose ("I think this is good
  // for the mother"), as it was drawn.
  mother: `
...........####...........
..........######..........
.....################.....
....##################....
...###..###.######..###...
...##.......##.#.....##...
...##.......##.......##...
...##.......##.......##...
...##.......##.......##...
..##........##.......###..
..##........##.......###..
..##........##........#...
..##........##........##..
..##........##........##..
..##........##........##..
.###........##........###.
.##.........##........###.
.##.........##.........##.
###.........##.........###
##..........##..........##
##......................##`,

  // A collapsed pair of ribs on a snapped spine.
  corpse: `
.......##...........##.
....######.........###.
...##...###......####..
..##.....##....###.....
.###....##...###.......
..###..###..##..####...
....####...##.###..###.
.........###.##.....##.
.......###...###...###.
....####.....########..
..###.........###.##...
.##...........##....##.
##.....................`,
};

// Items lying on the floor, thrown there (decision 307): small, rough, each its own. Claude's,
// until he draws them; his dagger, spear, sword and torch are below (drawnItems).
const items = {
  key: `
..####...
.##..##..
.#....#..
.##..##..
..####...
...##....
...##....
...####..
...##....
...###...
...##....`,

  // The rope, on the floor: the old hole's rope, without its ring (Claude's, until he draws one).
  rope: `
.##.....
.##.....
..##....
..##....
...##...
....##..
....##..
..####..
.##..##.
###...#.`,

  worms: `
.##.....##.....
#..#...#..#...#
....###....###.
...............
..##.....##....
.#..#...#..#..#
#....###....##.`,
};

// His drawings for the top room (November 28), his pixels exactly, one bit ("keep it 1 bit",
// "use my art exactly"), on a square of 96 of his pixels: the scale of his drawing of the
// first room, where a square is about 96 pixels across, so each sits in its square as his
// statue and stairs do in theirs. The bed and the chest were the other way round until
// November 29: "the bed and chest are swapped", "I mean they're just swapped actually".
// They are kept here as he drew them and shown three of his pixels to one (coarse.js), on a
// square 32 across as the caves' walls are: "make things more low res in the chamber matching
// the style better", "don't redo my art to any substantive degree, but just change the
// resolution and such", "make the liner thicker" (November 29).
const DRAWN = 96;
const SHOWN = DRAWN / COARSE;
// A drawing of the top room as it is shown: rows of true and false, three of its pixels to one.
export function shownDrawing(rows) {
  return coarseDrawing(inkRows(rows.trim()));
}
// And as a mask, in the middle of its square, turned by `transform` if given.
function shownPath(rows) {
  const grid = shownDrawing(rows);
  const left = Math.floor((SHOWN - grid[0].length) / 2);
  const top = Math.floor((SHOWN - grid.length) / 2);
  return stamp(left, top, rowsOf(grid));
}
function shownMask(rows, transform = '') {
  return inkMask(SHOWN, shownPath(rows), transform);
}

// A thing turned so its back is against the wall on that side (December 3: "closets face
// opposite of the wall, you can switch chest orientation around too"). As he drew them, the
// back is at the top: the closet's doors open downward, into a room whose wall is above it.
// Turned a quarter or a half about the middle of its square, his pixels kept, none redrawn.
const BACK_TURNS = {
  n: '',
  e: `rotate(90 ${SHOWN / 2} ${SHOWN / 2})`,
  s: `rotate(180 ${SHOWN / 2} ${SHOWN / 2})`,
  w: `rotate(-90 ${SHOWN / 2} ${SHOWN / 2})`,
};
export const drawn = {
  // His chest: the box at the top of his first drawing (from-roy/2026-11-28-bed.png), 59 by 49,
  // cut out as it is; the same on his sheet of drawings. (Until November 29, the bed.)
  chest: `
..####.............................############....####....
.#####...###########.....######################....#####...
.####.....#####################################.....####...
.####.....#####################################.....####...
..####....######################################....####...
..####....######################################....####...
..####.....#####################################....####...
..####.....########################...##########....####...
....##.....................########.................###....
...........................................................
...........................................................
...........................................................
.#.........................................................
.######.........########............................####...
.######........##########............######.........####...
.######.......####..................##..######......####...
.######.............................#....######.....####...
.######......................................##.....####...
.######..............................#........#.....####...
.######.............................##..............####...
.######.......####......#...........###.............####...
.######.......####.....##..........#####......#.....####...
.######............................############.....####...
.######......................................#......#####..
.######.............................................#####..
.######.............................................#####..
#######............................................######..
#######............................................######..
#######.............#####...........##......##......#####..
#######........###########.........####...#####.....#####..
#######........####....###.................####.....#####..
#######.....................................###.....#####..
#######......................................#......#####..
#######.............................................#####..
#######............................##...............#####..
.######..................#..........#.....##........#####..
................#########................##................
...........................................................
...........................................................
...........................................................
..###....................................................##
...####.............................................##.####
....###....##################################....##########
....###....#################################.....##########
..#####....############################..........##########
.######....#########################............###########
.######....#######.....................................###.
..#####....................................................
......#....................................................`,

  // His bed: the small box with panels on his sheet of drawings (from-roy/2026-11-29-icons.png),
  // 75 by 37 from (355, 439), cut out as it is. The sheet is at the scale of his first drawing
  // (its chest is the same 59 by 49). (From November 29, after “Yes, it's the chest”, until
  // “they're just swapped”, the chest.)
  bed: `
.#####..........................................................##
.######.........................................................##..##
.######...........###################.............################..##
.....#...############################.....#####...###...........##...##
.........##############################.....####................##....#
............................................####.................##......##
.......#.....................................###.........###............#
#......#.......................######........##............#........##
.####..#.........................####........##.....................##
...##..#.......##............................##.........#...........###
...##..#.......##...............####.........##........#########....###
.......##......#................####.........##........##########...###
.......##...................................####.......##########...###
...######..........#.......................#####.......##########...###
...######..........#..............###.......####.......##########...###
...######......#............................####.......#.########...###
....#####......#............................##.#.......#.########...###
....#####........................#..........##.#.......#.########...###
....#####...................................####.......#.########...###
...######...................................####.......#.########...###
...######...................................###........##########...###
...######...................................###.......###########....##
...######..........######...................###..#....###########....##
...######..........##.......................###.......############...###
...#####...........##.......................###..........#########...###
...#########.......##........................##..........#########...#
...#####...........#########.................##..#.........######
...#####..................................#####..#...........##
...#####............##########..........#######.......................##
....####.................................######
....####.................................######......#...............#
....####.........................................##.................#
....#####......................................###.......#########
....#########.....##....................######################
....##################################################
...................................#######
.......#####`,
  // His closets (December 1: "these are closets", "open closet and closed closet", "these will
  // contain clothes"), from his picture (from-roy/2026-12-01-closets.png), which is his pixels
  // at four times: each cut out as it is, one of his pixels to one. The closed one, 36 by 16,
  // is the upper ("the doors meeting is closed"); the open one, 42 by 22, the lower, its doors
  // swung wide. In the top room since December 1 (closetMask, below).
  closetClosed: `
####################################
####################################
####################################
####################################
.##################################
.##################################
.##############..##################
.##################################
.##################################
.##################################
...######..................######
.....####..................####
........####............####
..........####........####
.............###.....##
...............###`,
  closetOpen: `
...####################################
...####################################
...####################################
...####################################
....##################################
....##################################
....##############..##################
....##################################
....##################################
....#######..################..#######
...##..###....##############....###..##
...######........................######
...#####..........................#####
...####............................####
..####..............................####
..####..............................####
..###................................###
.###..................................###
.##....................................##
.##....................................##
##.....................................###
##......................................##`,
  // His lantern (December 2: "there are also lanterns that are attached to walls (see this
  // attachment)"), from his picture (from-roy/2026-12-02-lantern.png), which is his pixels at
  // one time: 25 by 16, cut out as it is. Shown at half that, "much smaller 50% at least"
  // (lanternMask, below).
  lantern: `
...........##
..........####
.........######
........########
#........########
###......##.#####.....###
.##########..#####..####
..########...#########
...#######...########
....#####.....#####
.....####......###
......####.....###
........###.####
..........#####
...........##
............#`,
};
// The hole in the floor (November 29: "the hole should be demarcated if possible", "just use a
// hole similar to the one you drew in brown, a little more high def but still 1 bit"). Claude's,
// not his: the ring of the old hole from above (the entrance below), its line followed round and
// smoothed, drawn on a square of 96 pixels rather than 36, so finer; the far side of the rim
// heavier, where you see down into it. No rope ("no rope only holes in ceilings with ropes get
// marked with rope"). 58 by 28, in the middle of its square. Shown three pixels to one with the
// rest of the room, so about as coarse as the old hole again.
export const HOLE = `
.........................########.........................
.....................#################....................
..................#######################.................
................###########################...............
..............##############################..............
............#################################.............
..........####################################............
........#################........##############...........
.......##############................###########..........
......#############.....................#########.........
....############.........................#########........
...###########.............................########.......
...#########................................########.####.
..########...................................#############
.#######......................................############
.######........................................###########
######.........................................##########.
#####.........................................#########...
.####........................................########.....
.#####.....................................########.......
.######..................................#########........
..#######...............................########..........
...########..........................##########...........
....##########....................###########.............
......#####################################...............
........################################..................
............#########################.....................
.................###########..............................`;
const holeDrawn = shownMask(HOLE);
// A hole in the floor, seen from above.
export function holeMask() {
  return holeDrawn;
}
// A hole in the ceiling, seen from below: the ring filled in, solid ("we should still see them
// if they have no rope they should be solid shaped hole", December 3), with a rope down it or
// without ("make the change where the hole looks solid if it is above you", "this should apply
// for both holes with ropes and regular holes. no black inside the hole, can be one solid
// color, even with the rope", December 3). What the ring closes round is ink: every pixel no
// way out to the edge of the drawing reaches.
const solidHoleRows = (() => {
  const grid = inkRows(HOLE.trim());
  const h = grid.length;
  const w = grid[0].length;
  const out = grid.map((row) => row.map(() => false));
  const todo = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if ((!y || !x || y === h - 1 || x === w - 1) && !grid[y][x]) todo.push([x, y]);
  while (todo.length) {
    const [x, y] = todo.pop();
    if (x < 0 || y < 0 || x >= w || y >= h || out[y][x] || grid[y][x]) continue;
    out[y][x] = true;
    todo.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
  return rowsOf(grid.map((row, y) => row.map((on, x) => on || !out[y][x])));
})();
const solidHoleDrawn = shownMask(solidHoleRows);
export function solidHoleMask() {
  return solidHoleDrawn;
}
// With a rope down it: the same solid hole, where it is without one, and under it the rope as
// it hangs below the ring of the old hole from above (the entrance's rows under its ring, the
// rope and its coil on the floor), one pixel of the square each, its top under the hole's foot.
const ROPE_BELOW = stamps.entrance.trim().split('\n').slice(8).join('\n');
const ropeHoleDrawn = (() => {
  const grid = shownDrawing(solidHoleRows);
  const left = Math.floor((SHOWN - grid[0].length) / 2);
  const top = Math.floor((SHOWN - grid.length) / 2);
  return inkMask(SHOWN, stamp(left, top, rowsOf(grid)) + stamp(left - 1, top + grid.length, ROPE_BELOW));
})();
export function ropeHoleMask() {
  return ropeHoleDrawn;
}

// The closets are kept apart: they are drawn at the caves' own resolution, not at 96 to a square.
const drawnMasks = Object.fromEntries(Object.entries(drawn).filter(([kind]) => !kind.startsWith('closet') && kind !== 'lantern').map(([kind, rows]) => [kind, shownMask(rows)]));

// The bed as large as its square (December 3: "bed shood be bigger. max size of the frame",
// "redo the whole image with the original sized image"): cut again from his drawing, 75 across,
// with as many of his pixels to one as fill the square's 32 (75/32, about 2.3, not 3), by
// coarse.js's rule, one bit, never grey. 32 by 16, from 25 by 13.
// Flipped left to right since December 4, every pixel kept: "the head of the bed should be near
// the wall, so flip the image". He drew its head at the right; it stands by the left wall.
export const bedGrid = coarseDrawing(inkRows(drawn.bed.trim()), inkRows(drawn.bed.trim())[0].length / SHOWN).map((row) => [...row].reverse());
drawnMasks.bed = inkMask(SHOWN, stamp(Math.floor((SHOWN - bedGrid[0].length) / 2), Math.floor((SHOWN - bedGrid.length) / 2), rowsOf(bedGrid)));

// The closet (December 1: "add a closet to the chamber"). He drew it at the caves' size, 36
// across, a little wider than a square (32), and open 42: until "closet should be smaller" (the
// same day) it was drawn one of his pixels to one, over the edges of the squares beside it. Now
// two of his pixels to one each way, by coarse.js's rule (a pixel ink where his ink would make
// a line of his across it; one bit, never grey), so it stands inside its square: 19 by 8
// closed, 21 by 11 open. Closed, it is in the middle of its square; open, its body stays where
// it was and its doors swing out round it.
const CLOSET_HALVED = 2;
const closetDrawn = (rows) => coarseDrawing(inkRows(rows.trim()), CLOSET_HALVED);
const closedGrid = closetDrawn(drawn.closetClosed);
const openGrid = closetDrawn(drawn.closetOpen);
const CLOSET_LEFT = Math.floor((SHOWN - closedGrid[0].length) / 2);
const CLOSET_TOP = Math.floor((SHOWN - closedGrid.length) / 2);
// the open one's body begins a pixel in from its left edge, by as much as its doors stand out
const OPEN_LEFT = CLOSET_LEFT - (openGrid[0].length - closedGrid[0].length) / 2;
const closetPaths = {
  closed: stamp(CLOSET_LEFT, CLOSET_TOP, rowsOf(closedGrid)),
  open: stamp(OPEN_LEFT, CLOSET_TOP, rowsOf(openGrid)),
};
const closetMasks = {};
// The closet, open or closed, on its square, its back to the wall on side `back` (BACK_TURNS).
export function closetMask(open, back = 'n') {
  const key = `${open ? 'open' : 'closed'}.${BACK_TURNS[back] == null ? 'n' : back}`;
  return (closetMasks[key] ??= inkMask(SHOWN, closetPaths[open ? 'open' : 'closed'], BACK_TURNS[back] ?? ''));
}
// The chest, its back to the wall on side `back`.
const chestMasks = {};
export function chestMask(back = 'n') {
  const side = BACK_TURNS[back] == null ? 'n' : back;
  return (chestMasks[side] ??= shownMask(drawn.chest, BACK_TURNS[side]));
}

// The lantern on a wall (December 2), upright as he drew it, under the wall's line, facing into
// the room. "lanters should be much smaller 50% at least and touching the walls": two of his
// pixels to one each way, by coarse.js's rule (one bit, never grey), 13 by 8, as the closet was
// made smaller; in the middle across, and as high as it goes without crossing the wall's ink,
// so it touches the wall drawn in its square, whichever piece of wall that is.
export const LANTERN_HALVED = 2;
export const lanternGrid = coarseDrawing(inkRows(drawn.lantern.trim()), LANTERN_HALVED);
// How far down the lantern's top is, under a wall whose ink is `wall` (rows of true and false:
// the wall's square, or since December 3 a square some times as big with the wall's in its
// middle, the wall lying along the edge of its own): the lowest place, from the foot up, where
// a pixel of it is just under a pixel of the wall; at the foot of the wall's own square if none
// is. In the pixels of `wall`.
export function lanternTop(wall) {
  const high = lanternGrid.length;
  const left = Math.floor((wall.length - lanternGrid[0].length) / 2);
  const below = (top) => lanternGrid.some((row, r) => row.some((on, c) => on && wall[top + r - 1]?.[left + c]));
  const crosses = (top) => lanternGrid.some((row, r) => row.some((on, c) => on && wall[top + r]?.[left + c]));
  for (let top = wall.length - high; top >= 1; top--) {
    if (crosses(top)) break;
    if (below(top)) return top;
  }
  return (wall.length + SHOWN) / 2 - high;
}
// On a wall at its left or right (`side` 'w' or 'e', where the wall is; December 3: "for the
// starting chamber one torch on either side of the chamber"): turned a quarter, so the side
// that touches a top wall faces its own wall ("the lanterns are facing the wrong way, you should
// rotate them and make sure they're touching the walls and pressed against them kind of"), his
// pixels turned, none redrawn; in the middle down the square.
//
// Later that day the walls came in to the edge of the open ground and past it ("the walls
// might be pushed in even further", terrain.js), and "push the lanterns in a little bit more
// too": the lantern is set in the wall's line, which is left empty where it sits (terrain.js,
// LANTERN_SET), its face level with the room's side of the line.
const turnLeft = (grid) => grid[0].map((_, c) => grid.map((row) => row[grid[0].length - 1 - c]));
const turnRight = (grid) => grid[0].map((_, c) => grid.map((row) => row[c]).reverse());
export const lanternSides = { w: turnLeft(lanternGrid), e: turnRight(lanternGrid) };
// Where its left side is, across the wall's own square: the line is 6 across and it is 8, its
// face level with the room's side of the line, wherever the line is (WALL_IN, terrain.js).
export function lanternLeft(side) {
  const wide = lanternSides[side][0].length;
  const face = WALL_IN / COARSE + WALL_LINE; // the room's side of the line, from the square's edge
  return side === 'w' ? SHOWN + face - wide : -face;
}
const WALL_LINE = 6;
const lanternsAt = new Map(); // where the lantern is, and which way -> its mask
// The lantern, hung on the wall drawn as `wallMask`: under it, or (side 'w' or 'e') set in it.
// Its mask is a square the size of the wall's, the wall's own square in its middle.
//
// The levels below hang lanterns on every side of a room (December 7, the opus fork), and in
// the caves and on the floor side of a built wall they stood out of the wall ("the lanterns are
// sticking out of the walls"): the setting in the line is the top room's (WALL_IN), and a
// lantern under a wall's line is right only for a wall along the top. So, but for the top
// room's upright walls (set in the line, as above) and any wall along the top (under it, as
// before), a lantern is turned so its top faces its own wall, his pixels turned, none redrawn,
// and comes up to the wall from the room's side until it touches its ink, as one under a wall
// along the top does (lanternTop): the wall turned to the top, the lantern put under it, and
// the two turned back. A cave's wall is on its own square, and its line can lie near the room's
// side of it (along the floor, always): the lantern is then on a square WALL_WIDE times its
// own, the wall's in its middle, and stands over the edge into the room, as the top room's do
// (lanternWide, for edition.js).
export const lanternWide = (wallMask, side) => (!!wallMask && side !== 'n' && inkGrid(wallMask).length === SHOWN ? WALL_WIDE : 0);
const turnHalf = (grid) => grid.slice().reverse().map((row) => row.slice().reverse());
const toTop = { w: (g) => turnRight(g), e: (g) => turnLeft(g), s: turnHalf };
const fromTop = { w: (g) => turnLeft(g), e: (g) => turnRight(g), s: turnHalf };
export function lanternMask(wallMask, side = 'n') {
  const grid = wallMask ? inkGrid(wallMask) : null;
  const size = grid ? grid.length : SHOWN;
  const over = (size - SHOWN) / 2;
  const setIn = (side === 'w' || side === 'e') && grid && size > SHOWN; // the top room's built wall
  if (grid && !setIn && toTop[side]) {
    const key = `${side},${wallMask}`;
    if (!lanternsAt.has(key)) {
      // the wall's square in the middle of one WALL_WIDE times as big, for a cave's
      const wide = lanternWide(wallMask, side) || 1;
      const big = size * wide;
      const pad = (big - size) / 2;
      const room = Array.from({ length: big }, (_, r) => Array.from({ length: big }, (_, c) => !!grid[r - pad]?.[c - pad]));
      const turned = toTop[side](room);
      const top = lanternTop(turned);
      const left = Math.floor((big - lanternGrid[0].length) / 2);
      const placed = Array.from({ length: big }, () => new Array(big).fill(false));
      lanternGrid.forEach((row, r) => row.forEach((on, c) => {
        if (on && placed[top + r]) placed[top + r][left + c] = true;
      }));
      lanternsAt.set(key, inkMask(big, stamp(0, 0, rowsOf(fromTop[side](placed)))));
    }
    return lanternsAt.get(key);
  }
  const lamp = setIn ? lanternSides[side] : lanternGrid;
  const [left, top] = setIn
    ? [over + lanternLeft(side), over + LANTERN_SET.top]
    : [Math.floor((size - lamp[0].length) / 2), grid ? lanternTop(grid) : SHOWN - lamp.length];
  const key = `${setIn ? side : 'n'},${size},${left},${top}`;
  if (!lanternsAt.has(key)) lanternsAt.set(key, inkMask(size, stamp(left, top, rowsOf(lamp))));
  return lanternsAt.get(key);
}

// The spiral is drawn at two thirds of the size it was traced at (decision 310): about 17
// of the square's 36 pixels across instead of 26, every pixel of the tracing kept, each
// two thirds as large.
const SCALES = { player: 2 / 3 };

// A stamp centred in a square of `square` pixels, its pixels `k` of the square's each.
function stampUrl(rows, k = 1, square = 36) {
  const lines = rows.trim().split('\n');
  const width = Math.max(...lines.map((line) => line.length));
  const left = k === 1 ? Math.floor((square - width) / 2) : square / 2 - width * k / 2;
  const top = k === 1 ? Math.floor((square - lines.length) / 2) : square / 2 - lines.length * k / 2;
  const path = stamp(left, top, rows.trim(), k);
  return inkMask(square, path);
}

const masks = Object.fromEntries(Object.entries(stamps).map(([kind, rows]) => [kind, stampUrl(rows, SCALES[kind])]));

// His dagger, spear, sword and torch (November 29), his pixels exactly, one bit, cut from
// his sheet of drawings (from-roy/2026-11-29-icons.png): the chest's three and the sword.
// The sheet is drawn at the scale of his first drawing (the chest on it is the same 59 by 49),
// so they are on the chest's square of 96, upright as he drew them, each centred, and shown
// three of his pixels to one as the chest is.
export const drawnItems = {
  // 14 by 63, from (1381, 717) of the sheet.
  dagger: `
......#
......##
......##
......##
......##
......##
......##
......##
......##
......##
.....###
.....####
.....####
.....####
.....####
.....####
.....####
.....####
.....####
.....####
.....####
....#####
....######
....######
.....#####
.....####
.....####
.....####
.....####
.....####
....#####
....######
....######
....######
....######
....######
....######
....######
....######
...#######
..#.#######
##########.#
##############
.#############
###.#########
##########.###
##############
.#############
...##########
...########
....#######
....######
....######
....#..###
....#....#
....##...#
....##..##
....##..##
....###.##
.....#####
......###
.....###
.......##`,

  // 8 by 79, from (1445, 703) of the sheet.
  spear: `
....#
....#
....#
..###
..###
..###
..###
..####
.#####
.##..##
##.##.#
#####.#
...##.##
.......#
####..##
#..#.###
#..#





..#
....#
....#
....##
....##
....##
....#
...##
....#
....#
....#
....#
....#
....#
....#
....#
....#
....#
....#
....#
....#
....#



...#
...#
...#
...#
...#
...#
...#
...#
...#

...#
...#
...#
...#
...#
...#
...#
...#
...#
...#
...#
...#
...#
...#
...#
...##
...##
...##
...##
...##
...##
...##`,

  // 25 by 81, from (1472, 706) of the sheet.
  sword: `
............#
............#
..........#####
..........#####
..........##.##
..........#####
.........#######
.........#######
.........#######
.........#######
.........#######
.........#######
.........#######
.........#######
.........#######
.........#######
.........#######
.........#######
.........#######
.........#######
.........#######
.........#######
.........#######
.........#######
.........#######
.........#######
.........#######
.........#######
.........#######
.........#######
.........#######
.........#######
.........#######
.........#######
.........#######
.........#######
.........#######
.........#######
.........#######
.........#######
.........#######
.........#######
.........#######
.........#######
.........#######
.........#######
.........#######
.........#######
.........#######
.........#######
.........#######
.........#######
.........#######
.........#######
.........#######
.........#######
.........#######
.........#######
.........#######
#........#######........#
###.....#########.....###
.#######################
.#######################
.################..#####
.########...#####...####
.######......####...####
.#####.......####...####
.#####.##....####...####
.##....##....####.....##
........#....####
........#....###
........#....###
........#....###
.............###
.............###
............####
............####
............####
...........#####
...........####
..........####`,

  // 18 by 76, from (1465, 891) of the sheet.
  torch: `
....###
....#####

.##
.########
.###############
.########

............####
##...##########
#####......#..#
.######.###...#
.##.....#######..#
.#######.....##..#


..#############


...############.##
...####.....###.##
..........########
...######
.....#####..######

.....##..#..#..##
.....##..#..#..##
.....##..#..#..##
.....##..#..#..#
....###..#..#..#
....###..#..#..#
....###..#..#
....###.....#
....###.....#
....###.....#
....###.....#
.....##.....##
.....##.....##
.....###....##
.....###....##
.....##.....##
.....##.....##
.....##....###
.....##....###
......#....###
......#.....#
......#.....#
......##...##
......##...##
......##...##
......##...#
......##...#
......##...#
......##...#
......##...#
......##...#
.....###...#
......##...#...#
......##...#...#
......##...#...#
......##...##..#
......##...##..#
......##...##..#
......###.###..#
......###.###..#
......###.###..#
......#.#####..#
..#...#######..#
.....#######...#
.....#####
.....#####
.....#####..#
.....#####
.....#####
......####
.......##`,
};
const drawnItemMasks = Object.fromEntries(Object.entries(drawnItems).map(([key, rows]) => [key, shownMask(rows)]));
const itemMasks = Object.fromEntries(Object.entries(items).map(([key, rows]) => [key, stampUrl(rows)]));

// An item on the floor, by its key.
export function itemMask(key) {
  return drawnItemMasks[key] ?? itemMasks[key] ?? drawnItemMasks.sword;
}

// Stairs in the wall (decision 251): treads that get smaller toward the edge go down;
// bigger toward the edge go up (253). The drawn stair narrows toward its top, so it is
// turned to narrow toward the side of the room it is in.
const STAIR_TURNS = {
  n: '',
  s: 'matrix(1 0 0 -1 0 36)',
  e: 'rotate(90 18 18)',
  w: 'rotate(-90 18 18)',
};
// Each of the three treads, from the top of the drawing, is drawn smaller than the
// drawing has it, across and down: gently (decision 281), the bottom one as much as the
// middle one (285), and shorter as well as narrower (288). Across, a tread is squeezed
// about the stair's middle; the gaps between treads shrink with them; and the whole stair
// is centred in its square (290).
const TREAD_SCALES = [0.8, 0.9, 0.9];
const stairsPath = (() => {
  const lines = stamps.stairs.trim().split('\n');
  const width = Math.max(...lines.map((line) => line.length));
  const middle = 18;
  const treads = [];
  let gap = 0;
  lines.forEach((row) => {
    if (!row.includes('#')) { gap++; return; }
    if (!treads.length || gap) treads.push({ gapBefore: gap, rows: [] });
    gap = 0;
    treads.at(-1).rows.push([...row.matchAll(/#+/g)].map((run) => [run.index - width / 2, run[0].length]));
  });
  treads.forEach((tread, i) => { tread.k = TREAD_SCALES[Math.min(i, TREAD_SCALES.length - 1)]; });
  const gapAbove = (tread, i) => (i ? tread.gapBefore * (tread.k + treads[i - 1].k) / 2 : 0);
  const height = treads.reduce((sum, tread, i) => sum + gapAbove(tread, i) + tread.rows.length * tread.k, 0);
  let y = (36 - height) / 2;
  let path = '';
  treads.forEach((tread, i) => {
    y += gapAbove(tread, i);
    const h = tread.k.toFixed(3);
    for (const runs of tread.rows) {
      for (const [x, length] of runs) {
        const w = (length * tread.k).toFixed(3);
        path += `M${(middle + x * tread.k).toFixed(3)} ${y.toFixed(3)}h${w}v${h}h-${w}z`;
      }
      y += tread.k;
    }
  });
  return path;
})();
const downMasks = Object.fromEntries(Object.entries(STAIR_TURNS).map(([side, turn]) => [side, inkMask(36, stairsPath, turn)]));

// The stairs down in the wall on side 'n', 'e', 's' or 'w'.
export function stairsDownMask(side) {
  return downMasks[side];
}

// The stairs up: the same treads widening toward the edge, as the stairs down on the
// opposite side are drawn.
const OPPOSITE = { n: 's', s: 'n', e: 'w', w: 'e' };
export function stairsUpMask(side) {
  return downMasks[OPPOSITE[side]];
}

// Open doors have no ink. An actor or corpse on the same cell supplies its own stamp.
export function symbolMask(kind) {
  return drawnMasks[kind] ?? masks[kind];
}
