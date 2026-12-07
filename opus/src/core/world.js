// The world's squares (ARCHITECTURE.md 2.9): the terrain kinds and their flags, every terrain
// write, what blocks what (masks), the squares of a room, who stands where, and noise.

import { terrainGrid } from '../grid.js';
import { NEIGHBOURS, stepsFrom } from '../path.js';
import { TEXT } from '../text.js';
import { KINDS, OCCUPANTS, defineTerrain, emit, ask } from './hooks.js';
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
// ground word's key. fixture: it has a record in room.fx, by its square (3.3); `fx` is the record a
// level is made with, copied (the loader adds kind, x, y and the ground under it).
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
// the golden door once its key has opened it: a gap like any other, walked through (F2: the golden
// door stands in the passage between the tower and the worm ground, drawn in both rooms)
defineTerrain('opendoor', { ...OPEN, solid: true, lie: false, fly: false, creature: false, passage: true, enter: true });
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
defineTerrain('bed', { ...THING, readout: named('bed'), fx: {} });
defineTerrain('chest', { ...THING, readout: named('chest'), fx: { items: [], back: 'n' } });
// tall: it blocks sight and light (December 3: "a chest would be deemed below lantern level but
// a closet not")
defineTerrain('closet', { ...THING, sight: false, readout: named('closet'), fx: { items: [], open: false, back: 'n' } });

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

// Which side of the ring (x, y) is on, or null inside or at a corner.
export function ringSide(x, y, size = 7) {
  const edge = size - 1;
  if ((x === 0 || x === edge) && (y === 0 || y === edge)) return null;
  if (y === 0) return 'n';
  if (y === edge) return 's';
  if (x === 0) return 'w';
  if (x === edge) return 'e';
  return null;
}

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

// The room you are in: the room at your place (0 to 8) of the level you are on.
export const currentRoom = (g) => g.level.places[g.room];

// The room at place p of a level, or null where there is rock.
export const roomAt = (level, p) => level?.places?.[p] ?? null;

// The kind of grass on square i: 'glowing', 'purple', or null for plain grass. Each square may
// have its own (the level pictures' g, p and "); a room made otherwise has its room's.
export const grassOf = (room, i) => (room.grassAt && i in room.grassAt ? room.grassAt[i] : room.grass ?? null);

// ---- fixtures by square (3.3) ------------------------------------------------------------------
// A fixture (a bed, a chest, a closet, a machine) has its record in room.fx under its square:
// { kind, x, y, under, ...its state }. `under` is the ground it stands on.

export const fxAt = (room, x, y) => {
  const { size } = terrainGrid(room.t);
  return room.fx?.[y * size + x] ?? null;
};
// The fixtures of a kind in a room, and the first of them.
export const fxIn = (room, kind) => Object.values(room.fx ?? {}).filter((f) => f.kind === kind);
export const fxOf = (room, kind) => fxIn(room, kind)[0] ?? null;

// A fixture moved to (x, y) (pushed or pulled): the ground it stood on is back, its record goes
// with it, and it stands on what was there.
export function moveFx(room, fx, x, y) {
  const { size } = terrainGrid(room.t);
  const from = fx.y * size + fx.x;
  const to = y * size + x;
  setTerrain(room, from, fx.under ?? 'floor');
  delete room.fx[from];
  fx.under = room.t[to];
  setTerrain(room, to, fx.kind);
  Object.assign(fx, { x, y });
  room.fx[to] = fx;
}

// The side of a chest or a closet that is against a wall: "closets face opposite of the wall,
// you can switch chest orientation around too" (December 3). Its back ('n', 'e', 's', 'w') to
// a wall straight beside it, the one it had if that is still there, else the first of top, left,
// right and bottom; with no wall beside it, it stays as it was turned (as drawn: 'n').
const BACKS = [['n', 0, -1], ['w', -1, 0], ['e', 1, 0], ['s', 0, 1]];
export function backTo(room, thing) {
  const { idx, size } = terrainGrid(room.t);
  const walls = BACKS.filter(([, dx, dy]) => {
    const [x, y] = [thing.x + dx, thing.y + dy];
    return x >= 0 && y >= 0 && x < size && y < size && room.t[idx(x, y)] === 'wall';
  }).map(([side]) => side);
  thing.back = walls.includes(thing.back) ? thing.back : walls[0] ?? thing.back ?? 'n';
}

// ---- passages (2.9) ----------------------------------------------------------------------------

// A passage's kind row: its own once environment defines it, else the open passage's (a kind not
// built yet lets everything through, as the built gap did).
export const passageRow = (pass) => KINDS.passages[pass?.kind] ?? KINDS.passages.open ?? { lets: { body: 'large' } };

// Can a body go through the gap on side `dir` of a room now? A room there, the gap square open (a
// locked golden door is not), and the passage letting a body through: its row's `lets.body` is
// false (nothing), or the largest size that goes through (2.9). `size`: the body's ('tiny',
// 'small', 'medium', 'large'); none given, any body the passage lets through at all.
export const SIZES = ['tiny', 'small', 'medium', 'large'];
export function canPass(room, dir, size = null) {
  if (room.nb[dir] === null || room.nb[dir] === undefined) return false;
  const { idx, doors } = terrainGrid(room.t);
  if (!kindOf(room.t[idx(...doors[dir])]).passage) return false;
  const body = passageRow(room.pass?.[dir]).lets?.body;
  if (body === false) return false;
  return !size || typeof body !== 'string' || !SIZES.includes(body) || SIZES.indexOf(size) <= SIZES.indexOf(body);
}

// The record of an occupant that stands in the way on (x, y), and its layer: { occ, rec } or null.
export function blockerAt(g, room, x, y) {
  for (const occ of OCCUPANTS) {
    if (!occ.blocks) continue;
    const rec = occ.at(g, room, x, y);
    if (rec) return { occ, rec };
  }
  return null;
}

// Is something in the way of `who` (g, or an animal; null for any animal) stepping onto (x, y),
// by the `blocks` hooks (ARCHITECTURE.md 2.2): what is not an occupant nor the ground's kind, such
// as a fire an animal will not walk into. Occupants that stand in the way are blockerAt's.
export const blockedAt = (g, room, x, y, who = null) => ask('blocks', g, room, x, y, who).some(Boolean);

// Could an animal (`self`, or any) stand on (x, y)? Not on what it may never stand on, not just
// inside a gap, not on you, not on another that stands in the way, nor where a `blocks` hook says.
export function mayStand(g, room, x, y, self = null) {
  const { size, idx } = terrainGrid(room.t);
  if (x < 0 || y < 0 || x >= size || y >= size) return false;
  const k = kindOf(room.t[idx(x, y)]);
  if (!(k.creature ?? k.walk)) return false;
  if (arrivalCells(room).some(([ax, ay]) => ax === x && ay === y)) return false;
  if (room === currentRoom(g) && x === g.x && y === g.y) return false;
  const other = blockerAt(g, room, x, y);
  if (other && other.rec !== self) return false;
  return !blockedAt(g, room, x, y, self);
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

// The squares of a room an animal could be put on or walk to: open ground it may stand on. Ground
// is the core's floor and grass, and any terrain a system defines as a ground or a water (the
// environment's mud, sand, reeds, pools: its rows' `ground` and `env.water`; the wave B creatures
// merge), never a way (a rope's foot, a ladder) or a fixture.
const isGround = (c) => c === 'floor' || c === 'grass' || !!KINDS.terrain[c]?.ground || !!KINDS.terrain[c]?.env?.water;
export function standable(g, room, self) {
  const { size } = terrainGrid(room.t);
  const out = [];
  room.t.forEach((c, i) => {
    const [x, y] = [i % size, Math.floor(i / size)];
    if (isGround(c) && mayStand(g, room, x, y, self)) out.push([x, y]);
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
