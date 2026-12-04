// The square that means "more" (decisions 314, 316): a small hollow square, black inside,
// drawn by hand in several versions. Each new one on the screen takes a different version
// from the one before ("different sprites for the square that differ every time new ones
// are generated"). Seven pixels a side on a nine-pixel field, so a flaw can stand out.

import { stamp, inkMask } from './ink.js';

const SPRITES = [
  // the plain ring
  `
.........
.#######.
.#.....#.
.#.....#.
.#.....#.
.#.....#.
.#.....#.
.#######.
.........`,
  // the top left corner left off
  `
.........
..######.
.#.....#.
.#.....#.
.#.....#.
.#.....#.
.#.....#.
.#######.
.........`,
  // a bump on the top
  `
....#....
.#######.
.#.....#.
.#.....#.
.#.....#.
.#.....#.
.#.....#.
.#######.
.........`,
  // the right side steps out halfway down
  `
.........
.#######.
.#.....#.
.#.....#.
.#.....##
.#......#
.#......#
.########
.........`,
  // the bottom heavier on the left
  `
.........
.#######.
.#.....#.
.#.....#.
.#.....#.
.#.....#.
.###...#.
.#######.
.........`,
  // the top runs past the right corner
  `
.........
.########
.#.....#.
.#.....#.
.#.....#.
.#.....#.
.#.....#.
.#######.
.........`,
  // the bottom right corner left off, a nub on the left
  `
.........
.#######.
.#.....#.
##.....#.
.#.....#.
.#.....#.
.#.....#.
.######..
.........`,
  // the top dips in one pixel
  `
.........
.###.###.
.#..#..#.
.#.....#.
.#.....#.
.#.....#.
.#.....#.
.#######.
.........`,
];

const MASKS = SPRITES.map((rows) => inkMask(9, stamp(0, 0, rows.trim())));

let last = -1;

// A version of the square, as a CSS mask image: never the one given just before.
export function moreMark() {
  const n = MASKS.length;
  let k = Math.floor(Math.random() * (last < 0 ? n : n - 1));
  if (last >= 0 && k >= last) k++;
  last = k;
  return MASKS[k];
}

// The options' mark, at the bottom right of the map's rows (December 4): "the bottom right will
// have a square button", then "the square should be a very simple outline of a rectangle, no
// irregularities, we want to keep things very clean and simple", then "should be much wider
// rectangle, a bit taller too". A plain outline, 21 pixels by 9, its line one pixel, in the
// middle of a field 23 across (a field is square; the screen shows only the rows it is in).
export const OPTIONS_MARK = { field: 23, wide: 21, tall: 9 };
const BOX = ['#'.repeat(21), ...Array(7).fill(`#${'.'.repeat(19)}#`), '#'.repeat(21)].join('\n');
const OPTIONS = inkMask(23, stamp(1, 7, BOX));
export const plainSquare = () => OPTIONS;

// The three dots over it, which open the list of abilities ("replace the star with . . .",
// then "the dots should be bigger, raised and more narrow more like * * *", "dots closer
// together"): drawn, not set in type. Each is two pixels square and they are two apart, in the
// middle of a field ten across, in the rectangle's own pixels, so the two marks are of one
// weight.
export const DOTS_FIELD = 10;
const DOTS = inkMask(10, stamp(0, 4, '##..##..##\n##..##..##'));
export const threeDots = () => DOTS;
