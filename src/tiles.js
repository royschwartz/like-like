// The top room's tiles: which way each lies, and which kind it is (November 29: "make the tiles
// smaller and more uniform not the solid or half solid one, make them noted as "plain" tiles",
// and, holding on one, "just plain tile, 1 tile"). The kind is the game's to know, for what
// holding on a square says; how each lies is the drawing's (esoteric/terrain.js), but both come
// from one run of choices, so they are made here together. No screen code.

// A number from three, mixed well: the seed of a square's choices.
export function stirred(a, b, c) {
  let h = Math.imul(a + 1, 0x9e3779b1) ^ Math.imul(b + 7, 0x85ebca6b) ^ Math.imul(c + 3, 0xc2b2ae35);
  h ^= h >>> 16;
  h = Math.imul(h, 0x7feb352d);
  h ^= h >>> 15;
  h = Math.imul(h, 0x846ca68b);
  h ^= h >>> 16;
  return h >>> 0;
}
// A run of choices from one seed: each call, a whole number from 0 to n - 1.
export function chooser(seed) {
  let s = seed >>> 0;
  return (n) => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) % n;
  };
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

// The kind of tile at (x, y) in the room with key roomKey: 'plain', 'solid' or 'half solid'.
export const tileKind = (x, y, roomKey) => tileWay(x, y, roomKey).kind;
