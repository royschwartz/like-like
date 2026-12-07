// The top room at the caves' resolution (November 29: "the graphics in the chamber room seem
// much more hi def then what comes lower", "reformat things to make things more low res in the
// chamber matching the style better", "don't redo my art to any substantive degree, but just
// change the resolution and such", "make the liner thicker etc", "we have to keep the images 1
// bit or close to that, no blurring").
//
// His drawings stay in the files as he drew them, about 96 of his pixels to a square; nothing
// is redrawn and nothing is traced. Each is shown with COARSE of his pixels to one, each way:
// a square is 32 across, as the caves' walls are, so a pixel up here is the size of a pixel
// down there and his lines come out three times as thick. It is one bit all the way through: a
// coarse pixel is ink or it is not, by counting his ink under it, never by averaging his pixels
// into grey.

// How many of his pixels to one of the room's, each way: 96 to a square becomes 32 (tuning,
// provisional).
export const COARSE = 3;

// A coarse pixel is ink where his ink under it would make a line of his, one pixel wide, at
// least this much of the coarse pixel's length: two of the nine at 3 to 1. So a line of his a
// pixel wide is kept, and a pixel by itself is not (tuning, provisional).
export const LEAST = 2 / 3;
const least = (k) => Math.max(1, Math.ceil(k * LEAST - 1e-9));

// A drawing as rows of # and . into rows of true and false, all as long as the longest.
export function inkRows(drawing) {
  const rows = drawing.split('\n');
  const wide = Math.max(...rows.map((row) => row.length));
  return rows.map((row) => Array.from({ length: wide }, (_, x) => row[x] === '#'));
}

// And back, for ink.js's stamp.
export function rowsOf(grid) {
  return grid.map((row) => row.map((on) => (on ? '#' : '.')).join('')).join('\n');
}

// How much of his pixel `c` (one wide) lies between a and b.
const overlap = (a, b, c) => Math.max(0, Math.min(b, c + 1) - Math.max(a, c));

// The coarse pixel at (x, y), with `k` of his pixels to one each way and its edges `dx` across
// and `dy` down from the drawing's corner: each of his pixels under it, with how much of it lies
// under it (all of it, when k is whole; part, at its edges, when k is not), and how much of the
// coarse pixel is his ink.
function under(grid, k, dx, dy, x, y) {
  const [x0, y0] = [x * k - dx, y * k - dy];
  const cells = [];
  let ink = 0;
  for (let r = Math.floor(y0); r < Math.ceil(y0 + k - 1e-9); r++) {
    for (let c = Math.floor(x0); c < Math.ceil(x0 + k - 1e-9); c++) {
      const part = overlap(x0, x0 + k, c) * overlap(y0, y0 + k, r);
      if (part <= 1e-9) continue;
      const on = !!grid[r]?.[c];
      cells.push([on, part]);
      if (on) ink += part;
    }
  }
  return { cells, ink };
}

// `grid` with `k` of its pixels to one, each way. The coarse pixels' edges fall `dx` across and
// `dy` down from the drawing's corner, inside the first coarse pixel (0 up to k). k need not be
// whole (the bed, December 3): then a coarse pixel takes in parts of his pixels at its edges,
// and is ink by the same rule, his ink under it at least a line of his a pixel wide across
// LEAST of it.
export function coarsen(grid, k = COARSE, dx = 0, dy = 0) {
  const need = Number.isInteger(k) ? least(k) : k * LEAST - 1e-9;
  const down = Math.ceil((grid.length + dy) / k - 1e-9);
  const across = Math.ceil((grid[0].length + dx) / k - 1e-9);
  return Array.from({ length: down }, (_, y) => Array.from({ length: across }, (_, x) =>
    under(grid, k, dx, dy, x, y).ink >= need));
}

// How far a coarse drawing is from his: of his pixels, how many are not as he drew them once it
// is shown, his ink gone or ink where he had none.
export function changed(grid, coarse, k = COARSE, dx = 0, dy = 0) {
  let n = 0;
  coarse.forEach((row, y) => row.forEach((on, x) => {
    for (const [his, part] of under(grid, k, dx, dy, x, y).cells) if (his !== on) n += part;
  }));
  return n;
}

// A drawing that stands by itself (the bed, the chest, the hole, a thing on the floor), coarse.
// The coarse pixels can fall on it k times k ways, and where their edges cut his lines matters:
// a line of his two pixels wide is one coarse pixel if it lies inside one, two if it lies
// across an edge. So they are laid the way that changes his drawing least (the first such, from
// the corner). The empty edges are cut away, for the drawing to be set in the middle of its
// square.
export function coarseDrawing(grid, k = COARSE, tries = null) {
  // where they can fall: each of his pixels, when k is whole; twelfths of a coarse pixel when not
  // (or `tries` ways each way, for a large drawing shown once: a lord's sign, December 7)
  const steps = tries ?? (Number.isInteger(k) ? k : 12);
  let best = null;
  for (let j = 0; j < steps; j++) {
    for (let i = 0; i < steps; i++) {
      const [dx, dy] = [(k * i) / steps, (k * j) / steps];
      const coarse = coarsen(grid, k, dx, dy);
      const off = changed(grid, coarse, k, dx, dy);
      if (!best || off < best.off - 1e-9) best = { coarse, off, dx, dy };
    }
  }
  return trimmed(best.coarse);
}

function trimmed(grid) {
  const rows = grid.map((row) => row.some(Boolean));
  const cols = grid[0].map((_, x) => grid.some((row) => row[x]));
  const [top, bottom] = [rows.indexOf(true), rows.lastIndexOf(true)];
  const [left, right] = [cols.indexOf(true), cols.lastIndexOf(true)];
  if (top < 0) return grid;
  return grid.slice(top, bottom + 1).map((row) => row.slice(left, right + 1));
}
