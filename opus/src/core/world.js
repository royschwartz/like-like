// The world's squares (ARCHITECTURE.md 2.9): the terrain kinds and their flags, every terrain
// write, what blocks what (masks), the squares of a room, who stands where, and noise.

import { terrainGrid } from '../grid.js';
import { NEIGHBOURS, stepsFrom } from '../path.js';
import { TEXT } from '../text.js';
import { KINDS, OCCUPANTS, defineTerrain, emit } from './hooks.js';
import { readout, one } from './observe.js';

export const DIRS = ['n', 'e', 's', 'w'];
export const STEP = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] };
export const OPP = { n: 's', e: 'w', s: 'n', w: 'e' };

// ---- the built terrain kinds -----------------------------------------------------------------
// walk: you may stand on it (gen.js's walkable: the golden door counts, walked through once open).
// sight: sight and light pass. corner: a diagonal step may not cut past it. solid: drawn with the
// walls (frame). lie: a thing may lie on it. fly: a thrown thing flies over it. bump: walking
// into it calls BUMPS[key]. creature: an animal may stand on it. passage: a gap in the ring.
// enter: walked into as a way: a travel may end on it, never pass it. meet: walking into it opens
// what it is (a page, sleep), so a travel takes its last step into it. ground: the readout's
// ground word's key. fixture: it has a record (room.chest, room.closet, room.bed until F2's
// room.fx).
// What holding on it says, for a kind with a plain name: "golden door", "bed", "chest", "closet";
// the hole says its rope while the rope is in it ("hole, rope").
const named = (key) => () => one(key, readout(`readout.${key}`, [TEXT.readout.who[key]]));
const OPEN = { walk: true, sight: true, corner: false, solid: false, lie: true, fly: true, bump: false, creature: true };
const SHUT = { walk: false, sight: false, corner: true, solid: true, lie: false, fly: false, bump: false, creature: false };
const THING = { walk: false, sight: true, corner: true, solid: false, lie: false, fly: false, bump: true, creature: false, meet: true, fixture: true };

defineTerrain('floor', { ...OPEN, ground: 'floor' });
defineTerrain('grass', { ...OPEN, ground: 'grass' });
defineTerrain('entrance', { ...OPEN });
defineTerrain('rope', { ...OPEN, readout: named('rope') });
defineTerrain('opendoor', { ...OPEN, creature: false });
defineTerrain('wall', { ...SHUT });
defineTerrain('void', { ...SHUT, solid: false });
defineTerrain('door', { ...OPEN, solid: true, lie: false, fly: false, creature: false, passage: true, enter: true });
defineTerrain('golddoor', { ...SHUT, walk: true, bump: true, readout: named('golddoor') });
defineTerrain('stairs', { ...OPEN, lie: false, fly: false, creature: false, bump: true, enter: true });
defineTerrain('upstairs', { ...SHUT, sight: true, bump: true, enter: true });
defineTerrain('hole', {
  ...OPEN, walk: false, lie: false, creature: false, bump: true, meet: true,
  readout: (g, room) => one('hole', readout('readout.hole', room.hole?.rope ? [TEXT.readout.who.hole, TEXT.readout.who.rope] : [TEXT.readout.who.hole])),
});
defineTerrain('bed', { ...THING, readout: named('bed') });
defineTerrain('chest', { ...THING, readout: named('chest') });
// tall: it blocks sight and light (December 3: "a chest would be deemed below lantern level but
// a closet not")
defineTerrain('closet', { ...THING, sight: false, readout: named('closet') });

const kindOf = (key) => KINDS.terrain[key] ?? KINDS.terrain.wall;
export const terrainKind = kindOf;
export const walkable = (key) => !!kindOf(key).walk;

// What blocks what in a terrain array, one boolean a square: opaque (sight and light), corner,
// solid (drawn with the walls), walk, creature. Worked out from the kinds' flags alone.
export function terrainMasks(t) {
  const n = t.length;
  const m = { opaque: new Array(n), corner: new Array(n), solid: new Array(n), walk: new Array(n), creature: new Array(n) };
  for (let i = 0; i < n; i++) {
    const k = kindOf(t[i]);
    m.opaque[i] = !k.sight;
    m.corner[i] = !!k.corner;
    m.solid[i] = !!k.solid;
    m.walk[i] = !!k.walk;
    m.creature[i] = k.creature ?? !!k.walk;
  }
  return m;
}

// The masks of a room now: its terrain's, and squares the `opaque` hooks mark (a large animal).
export function masks(g, room) {
  const m = terrainMasks(room.t);
  emit('opaque', g, room, m.opaque);
  return m;
}

// Every terrain write goes through here: it bumps the room's rev (ARCHITECTURE.md 2.9).
export function setTerrain(room, i, key) {
  room.t[i] = key;
  room.rev = (room.rev ?? 0) + 1;
}

// ---- the squares of a room ---------------------------------------------------------------------

export const inGrid = (room, x, y) => {
  const { size } = terrainGrid(room.t);
  return x >= 0 && y >= 0 && x < size && y < size;
};

// The squares just inside the gaps this room actually has: [[x, y]].
export function arrivalCells(room) {
  const { arrivals } = terrainGrid(room.t);
  return DIRS.filter((d) => room.nb[d] !== null && room.nb[d] !== undefined).map((d) => arrivals[d]);
}

// The squares round (x, y) of a room, each way, with what's on them.
export function around(room, x, y) {
  const { idx, size } = terrainGrid(room.t);
  const out = [];
  for (const [dx, dy] of NEIGHBOURS) {
    const [nx, ny] = [x + dx, y + dy];
    if (nx < 0 || ny < 0 || nx >= size || ny >= size) continue;
    out.push({ x: nx, y: ny, dx, dy, t: room.t[idx(nx, ny)], straight: !dx || !dy });
  }
  return out;
}

// ---- who stands where --------------------------------------------------------------------------

export const currentRoom = (g) => g.level.rooms[g.room];

// The record of an occupant that stands in the way on (x, y), and its layer: { occ, rec } or null.
export function blockerAt(g, room, x, y) {
  for (const occ of OCCUPANTS) {
    if (!occ.blocks) continue;
    const rec = occ.at(g, room, x, y);
    if (rec) return { occ, rec };
  }
  return null;
}

// Could an animal (`self`, or any) stand on (x, y)? Not on what it may never stand on, not just
// inside a gap, not on you, not on another that stands in the way.
export function mayStand(g, room, x, y, self = null) {
  const { size, idx } = terrainGrid(room.t);
  if (x < 0 || y < 0 || x >= size || y >= size) return false;
  const k = kindOf(room.t[idx(x, y)]);
  if (!(k.creature ?? k.walk)) return false;
  if (arrivalCells(room).some(([ax, ay]) => ax === x && ay === y)) return false;
  if (room === currentRoom(g) && x === g.x && y === g.y) return false;
  const other = blockerAt(g, room, x, y);
  return !other || other.rec === self;
}

// The free square nearest (x, y) by walking, for `self` to be put on; null if none.
export function nearestFree(g, room, x, y, self) {
  const { size, idx } = terrainGrid(room.t);
  const m = terrainMasks(room.t);
  const dist = stepsFrom(m.corner, [idx(x, y)], (i) => m.walk[i]);
  let best = null;
  for (let i = 0; i < room.t.length; i++) {
    if (dist[i] < 0 || !mayStand(g, room, i % size, Math.floor(i / size), self)) continue;
    if (!best || dist[i] < dist[idx(best[0], best[1])]) best = [i % size, Math.floor(i / size)];
  }
  return best;
}

// The squares of a room an animal could be put on or walk to: open ground it may stand on.
export function standable(g, room, self) {
  const { size } = terrainGrid(room.t);
  const out = [];
  room.t.forEach((c, i) => {
    const [x, y] = [i % size, Math.floor(i / size)];
    if ((c === 'floor' || c === 'grass') && mayStand(g, room, x, y, self)) out.push([x, y]);
  });
  return out;
}

// ---- noise (2.13) ------------------------------------------------------------------------------

// A noise on the level you are on: { room, x, y, loud } (loud 1 to 3). Who hears it is the
// `heard` hooks' business (animals wake).
export function noise(g, { room, x, y, loud = 1 }, ev) {
  emit('heard', g, { depth: g.depth, room, x, y, loud }, ev);
  ev.push({ type: 'noise' });
}
