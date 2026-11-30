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

// `grid` with `k` of its pixels to one, each way. The coarse pixels' edges fall `dx` across and
// `dy` down from the drawing's corner, inside the first coarse pixel (0 to k - 1).
export function coarsen(grid, k = COARSE, dx = 0, dy = 0) {
  const need = least(k);
  const down = Math.ceil((grid.length + dy) / k);
  const across = Math.ceil((grid[0].length + dx) / k);
  return Array.from({ length: down }, (_, y) => Array.from({ length: across }, (_, x) => {
    let ink = 0;
    for (let r = y * k - dy; r < (y + 1) * k - dy; r++) {
      for (let c = x * k - dx; c < (x + 1) * k - dx; c++) if (grid[r]?.[c]) ink++;
    }
    return ink >= need;
  }));
}

// How far a coarse drawing is from his: of his pixels, how many are not as he drew them once it
// is shown, his ink gone or ink where he had none.
export function changed(grid, coarse, k = COARSE, dx = 0, dy = 0) {
  let n = 0;
  coarse.forEach((row, y) => row.forEach((on, x) => {
    for (let r = y * k - dy; r < (y + 1) * k - dy; r++) {
      for (let c = x * k - dx; c < (x + 1) * k - dx; c++) if (!!grid[r]?.[c] !== on) n++;
    }
  }));
  return n;
}

// A drawing that stands by itself (the bed, the chest, the hole, a thing on the floor), coarse.
// The coarse pixels can fall on it k times k ways, and where their edges cut his lines matters:
// a line of his two pixels wide is one coarse pixel if it lies inside one, two if it lies
// across an edge. So they are laid the way that changes his drawing least (the first such, from
// the corner). The empty edges are cut away, for the drawing to be set in the middle of its
// square.
export function coarseDrawing(grid, k = COARSE) {
  let best = null;
  for (let dy = 0; dy < k; dy++) {
    for (let dx = 0; dx < k; dx++) {
      const coarse = coarsen(grid, k, dx, dy);
      const off = changed(grid, coarse, k, dx, dy);
      if (!best || off < best.off) best = { coarse, off, dx, dy };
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
