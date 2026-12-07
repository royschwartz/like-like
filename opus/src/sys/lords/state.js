// The game's lords as records (ARCHITECTURE.md 3.7), where they stand, and where they may appear.
//
// g.lords: the game's three, in their slots on the great door (the plan's LORDS, spec/opus-levels.md
// 1.1), each a record the lords system owns:
//   { id, kind, slot, lord: true, depth, room, x, y (its anchor: the top-left of its squares, the
//     crown's row), home { depth, room, x, y }, hp, top (its hp as made), force, asleep, roused,
//     dead, regard, raisedAt, coming { depth, room, x, y, at } (its dim sign stands there until `at`),
//     fading { to } (it goes at the end of the next turn), hungryAt, fed, deepUntil, halfUntil,
//     staysUntil, took (love taken from you this game), met, known (its proper name), seenThrough
//     (its feint), asked {}, gaveAt, faceUntil, tookAt, helpless { doused, eating, bane, bound },
//     goods (the Guide's), restUntil, noTrade, body {}, energy, sys {} }
// g.crowns: [false, false, false], a crown in its slot once its lord is dead.
//
// A level file places a lord's home with `{ lord: 'awareLantern', at: [3, 2] }` (its anchor) and the
// spots it may appear at with `{ 'lords.place': 'awareLantern', at: [x, y] }`; with none placed, the
// plan's room and part 06's square stand (HOMES below).

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { terrainGrid } from '../../grid.js';
import { chebyshev } from '../../path.js';
import { KINDS, definePlacer, on } from '../../core/hooks.js';
import { terrainKind, arrivalCells, blockerAt, blockedAt, currentRoom, DIRS } from '../../core/world.js';
import { LORDS } from '../../levels/plan.js';
import { PLACES } from '../../levels/load.js';

const C = () => CONFIG.lords;
export const row = (L) => KINDS.lords[L?.kind] ?? null;
export const roomOf = (g, L) => g.levels?.[L.depth]?.places?.[L.room] ?? null;
export const inDomain = (depth) => C().domain.includes(depth);
export const living = (g) => (g.lords ?? []).filter((L) => !L.dead);
export const isLord = (g, rec) => !!rec?.lord && (g.lords ?? []).includes(rec);
export const lordById = (g, id) => (g.lords ?? []).find((L) => L.id === id) ?? null;
export const atHome = (L) => L.depth === L.home.depth && L.room === L.home.room;
export const here = (g, L) => L.depth === g.depth;
export const inYourRoom = (g, L) => here(g, L) && L.room === g.room && !L.coming;

// Its home by default (part 06's records and spec/opus-levels.md section 3): the Shell's crown at
// (3, 1), lying before the great door. The Lantern and the Guide stand off the square level 10's
// holes land on ((3, 3) of each temple: a body falling there comes down where the plan says), so
// the Lantern against the south wall of the room of light, its crown at (3, 4), the landing square
// just before it; the Guide at (2, 2) of the crossing, beside the landing.
const HOMES = { awareLantern: [3, 4], namelessShell: [3, 1], impersonalGuide: [2, 2] };

// ---- the squares a lord fills ------------------------------------------------------------------

// Its squares, alive: its sign's [across, down] from its anchor. Dead: the lower row only, where
// the lower half of its sign lies (rule 3).
export function squaresOf(L, at = L) {
  const [w, h] = row(L).squares;
  const out = [];
  const top = L.dead ? h - 1 : 0;
  for (let dy = top; dy < h; dy++) for (let dx = 0; dx < w; dx++) out.push([at.x + dx, at.y + dy]);
  return out;
}
export const fills = (L, x, y, at = L) => squaresOf(L, at).some(([sx, sy]) => sx === x && sy === y);
// The nearest of its squares to a square, in steps any way (Chebyshev).
export const distTo = (L, x, y, at = L) => Math.min(...squaresOf(L, at).map(([sx, sy]) => chebyshev(sx, sy, x, y)));

// The lord that stands (or lies dead) on (x, y) of a room, or null; one only about to come is not
// there yet.
export function lordAt(g, room, x, y) {
  if (!room) return null;
  return (g.lords ?? []).find((L) => !L.coming && L.depth === room.depth && L.room === room.id && fills(L, x, y)) ?? null;
}
// One whose sign stands dim on (x, y): about to appear there (rule 35).
export function comingAt(g, room, x, y) {
  if (!room) return null;
  return (g.lords ?? []).find((L) => L.coming && L.coming.depth === room.depth && L.coming.room === room.id && fills(L, x, y, L.coming)) ?? null;
}

// ---- its names (rules 17, 55) -------------------------------------------------------------------

// The name it goes by for you: its proper name once known, else what it is seen as.
export const nameOf = (L) => (L.known ? TEXT.lords.name[L.kind] : TEXT.lords.seen[L.kind]);
// The name in a plain log line ("the lantern"; a proper name keeps its own "THE").
export const callOf = (L) => (L.known ? TEXT.lords.name[L.kind].replace(/^THE /, '') : TEXT.lords.seen[L.kind]);

// ---- where a lord may stand and appear (rules 4, 34, 60) ---------------------------------------

// Could a lord's squares be open ground with its anchor at (x, y) of a room: inside the ring, ground
// it may stand on (water for one that swims), never a gap's arrival, a way, a fixture, you, or
// anything that stands in the way; never the throne room or the square before the great door.
export function openFor(g, L, room, x, y) {
  if (!room || room.kind === 'throneRoom') return false;
  const { size, idx } = terrainGrid(room.t);
  const arrivals = arrivalCells(room);
  const before = room.sys?.lords?.beforeDoor;
  const you = room === currentRoom(g);
  // the square a hole above comes down on is kept clear (what falls lands where the plan says)
  const above = g.levels?.[room.depth - 1]?.places?.[room.id]?.hole ?? null;
  for (const [sx, sy] of squaresOf({ ...L, dead: false }, { x, y })) {
    if (sx < 1 || sy < 1 || sx > size - 2 || sy > size - 2) return false;
    const t = room.t[idx(sx, sy)];
    const k = terrainKind(t);
    const water = !!k.env?.water;
    if (!k.walk && !(water && row(L).moves === 'swims')) return false;
    if (k.bump || k.passage || k.fixture || t === 'rope' || t === 'hole') return false;
    if (arrivals.some(([ax, ay]) => ax === sx && ay === sy)) return false;
    if (before && before.x === sx && before.y === sy) return false;
    if (above && above.x === sx && above.y === sy) return false;
    if (you && sx === g.x && sy === g.y) return false;
    const other = lordAt(g, room, sx, sy) ?? comingAt(g, room, sx, sy);
    if (other && other !== L) return false;
    const b = blockerAt(g, room, sx, sy);
    if (b && b.rec !== L) return false;
  }
  return true;
}

// Is a room dark: no light of its own (a lit lantern, fire, the computer)? (The Lantern's places.)
export function isDark(room) {
  if ((room.lanterns ?? []).some((l) => l.lit !== false)) return false;
  if (Object.keys(room.fire ?? {}).length) return false;
  if (Object.values(room.fx ?? {}).some((f) => f.kind === 'computer')) return false;
  return true;
}

// Anchors along the walls, north first (the middle outward), then east, west, south: where a thing
// that might hang on a wall stands.
function wallAnchors(L, room) {
  const { size } = terrainGrid(room.t);
  const [w, h] = row(L).squares;
  const xs = [3, 2, 4, 1, 5];
  const ys = [2, 3, 1, 4, 5];
  const out = [];
  for (const x of xs) out.push([x, 1]);
  for (const y of ys) out.push([size - 1 - w, y]);
  for (const y of ys) out.push([1, y]);
  for (const x of xs) out.push([x, size - 1 - h]);
  return out;
}
// Squares beside a way between levels: the edge of a hole, beside the foot of stairs or of a rope;
// never the way's own square, nor where you come out of it.
function crossingSquares(room) {
  const { size } = terrainGrid(room.t);
  const out = [];
  const keep = [];
  // east and west first: a sign that rises over the square behind it (the Guide's) does not stand
  // over the way itself
  const beside = (x, y) => [[x + 1, y], [x - 1, y], [x, y - 1], [x, y + 1]];
  if (room.hole) {
    out.push(...beside(room.hole.x, room.hole.y));
    if (room.hole.out) keep.push([room.hole.out.x, room.hole.out.y]);
  }
  room.t.forEach((t, i) => {
    const [x, y] = [i % size, Math.floor(i / size)];
    if (t === 'stairs' || t === 'upstairs') {
      const [dx, dy] = x === 0 ? [1, 0] : x === size - 1 ? [-1, 0] : y === 0 ? [0, 1] : [0, -1];
      keep.push([x + dx, y + dy]);
      out.push(...beside(x + dx, y + dy));
    }
    if (t === 'rope' || t === 'ladder') {
      keep.push([x, y]);
      out.push(...beside(x, y));
    }
  });
  return out.filter(([x, y]) => x > 0 && y > 0 && x < size - 1 && y < size - 1 && !keep.some(([kx, ky]) => kx === x && ky === y));
}
// The squares a lord of its kind may appear at in a room (rule 60), in the order it prefers them:
// the spots a level file placed for it, else what its kind's places are.
export function placesIn(g, L, room) {
  if (!room || room.kind === 'throneRoom') return [];
  const placed = (room.sys?.lords?.places ?? []).filter((p) => p.kind === L.kind).map((p) => [p.x, p.y]);
  if (placed.length) return placed;
  const { size } = terrainGrid(room.t);
  const all = [];
  for (let y = 1; y < size - 1; y++) for (let x = 1; x < size - 1; x++) all.push([x, y]);
  switch (row(L).places) {
    case 'dark':
      return isDark(room) ? wallAnchors(L, room) : [];
    case 'dead': {
      const dead = (room.corpses ?? []).filter((c) => !c.eatenBy);
      return all.filter(([x, y]) => dead.some((c) => distTo(L, c.x, c.y, { x, y }) === 1));
    }
    case 'crossing':
      return crossingSquares(room);
    case 'water':
    case 'stillWater':
      return all.filter(([x, y]) => !!terrainKind(room.t[y * size + x]).env?.water);
    default:
      return all;
  }
}

// The nearest place a lord may appear to you: in your room if there is one, else in a room joined
// to yours (rule 60); at least `apart` squares from you. `any`: a walker roused needs no place of
// its kind. Returns { room, x, y } or null.
export function placeNearYou(g, L, { any = false } = {}) {
  const you = currentRoom(g);
  const rooms = [you, ...DIRS.map((d) => you.nb[d]).filter((n) => n != null).map((n) => g.level.places[n])];
  for (const room of rooms) {
    const spots = any && row(L).moves !== 'never' ? [...placesIn(g, L, room), ...allSquares(room)] : placesIn(g, L, room);
    for (const [x, y] of spots) {
      if (!openFor(g, L, room, x, y)) continue;
      if (room === you && distTo(L, g.x, g.y, { x, y }) < C().apart) continue;
      return { depth: g.depth, room: room.id, x, y };
    }
  }
  return null;
}
function allSquares(room) {
  const { size } = terrainGrid(room.t);
  const out = [];
  for (let y = 1; y < size - 1; y++) for (let x = 1; x < size - 1; x++) out.push([x, y]);
  return out;
}

// ---- placements (for the level agents) ---------------------------------------------------------

// { lord: 'awareLantern', at: [3, 2] }: that lord's home, its anchor (its crown's square), in this
// room; `awake: true` if it begins awake. Kept in the room until the game makes its lords.
definePlacer('lord', (level, room, put) => {
  if (!KINDS.lords[put.lord]) throw new Error(`level ${level.depth} ${PLACES[room.id]}: no lord ${put.lord}`);
  const [x, y] = put.at ?? HOMES[put.lord] ?? [3, 3];
  (room.sys.lords ??= {}).home = { kind: put.lord, x, y, awake: !!put.awake };
});
// { 'lords.place': 'awareLantern', at: [x, y] }: a spot where that lord may appear in this room
// (its anchor), in place of what its kind finds there by itself (rule 60). As many as you like.
definePlacer('lords.place', (level, room, put) => {
  if (!KINDS.lords[put['lords.place']]) throw new Error(`level ${level.depth} ${PLACES[room.id]}: no lord ${put['lords.place']}`);
  ((room.sys.lords ??= {}).places ??= []).push({ kind: put['lords.place'], x: put.at[0], y: put.at[1] });
});

// ---- the game's lords --------------------------------------------------------------------------

function homeOf(g, key, plan) {
  for (const level of g.levels) {
    for (const room of level.rooms) {
      const h = room.sys?.lords?.home;
      if (h?.kind === key) return { depth: level.depth, room: room.id, x: h.x, y: h.y, awake: h.awake };
    }
  }
  const [x, y] = HOMES[key] ?? [3, 3];
  return { depth: plan.sleeps.depth, room: PLACES.indexOf(plan.sleeps.place), x, y, awake: false };
}

export function makeLords(g) {
  g.lords = LORDS.map((plan, slot) => {
    const R = KINDS.lords[plan.lord];
    const home = homeOf(g, plan.lord, plan);
    return {
      id: `lord${slot + 1}`,
      kind: plan.lord,
      slot,
      lord: true,
      depth: home.depth,
      room: home.room,
      x: home.x,
      y: home.y,
      home: { depth: home.depth, room: home.room, x: home.x, y: home.y },
      hp: R.hp,
      top: R.hp,
      force: R.force,
      forceAt: 0,
      asleep: R.depth != null && !home.awake,
      roused: false,
      dead: false,
      regard: 0,
      raisedAt: 0,
      coming: null,
      fading: null,
      hungryAt: C().firstHunger[slot] ?? C().hungerEvery,
      fed: 0,
      took: 0,
      met: false,
      known: false,
      seenThrough: false,
      asked: {},
      helpless: {},
      body: {},
      energy: 8,
      sys: {},
    };
  });
  g.crowns = g.lords.map(() => false);
}
on('newGame', (g) => makeLords(g), { order: 50 });
