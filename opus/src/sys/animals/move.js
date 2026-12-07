// How an animal moves: a step toward a square, through a gap into the next room, the way through
// the rooms, and making way when you are put on its square.

import { terrainGrid } from '../../grid.js';
import { NEIGHBOURS, isStep, stepsFrom } from '../../path.js';
import { on } from '../../core/hooks.js';
import { DIRS, STEP, OPP, currentRoom, terrainMasks, arrivalCells, mayStand, nearestFree, canPass } from '../../core/world.js';
import { animalAt, roomFor, moveAnimal, rowOf, movesOf, barredGround, fliesNow, goesInThorns } from './animal.js';
import { terrainOf } from './state.js';

// Squares an animal may never stand on: what its kind of ground forbids (walls, gaps, the golden
// door, stairs in the wall, furniture, the hole), and just inside a gap; and, for `who`, the ground
// its kind of body never goes into (deep water for a walker, thorns for what is not small, dry land
// for a fish: animal.js's barredGround), kept by the kind of mover it is.
const blockedCache = new WeakMap();
const moverKey = (g, who) => {
  if (!who?.kind) return '';
  const K = rowOf(who);
  const moves = movesOf(who);
  return `${K.waterOnly ? 1 : 0}${moves.includes('swims') ? 1 : 0}${(g ? fliesNow(g, who) : moves.includes('flies')) ? 1 : 0}${goesInThorns(K) ? 1 : 0}`;
};
export function blockedSquares(room, who = null, g = null) {
  const m = terrainOf(room);
  const key = moverKey(g, who);
  let c = blockedCache.get(room);
  if (c?.m !== m) blockedCache.set(room, (c = { m, by: {} }));
  if (c.by[key]) return c.by[key];
  const { idx } = terrainGrid(room.t);
  const b = m.creature.map((ok) => !ok);
  for (const [x, y] of arrivalCells(room)) b[idx(x, y)] = true;
  if (key) for (let i = 0; i < b.length; i++) if (!b[i] && barredGround(g, room, i, who)) b[i] = true;
  c.by[key] = b;
  return b;
}

// One step along the shortest path to (tx, ty), eight ways. Returns whether it moved.
export function stepToward(g, room, animal, tx, ty) {
  const { idx } = terrainGrid(room.t);
  const blocked = blockedSquares(room, animal, g);
  const { corner } = terrainOf(room);
  const dist = stepsFrom(corner, [idx(tx, ty)], (i) => !blocked[i]);
  let best = null;
  let bestD = dist[idx(animal.x, animal.y)];
  if (bestD < 0) bestD = Infinity;
  for (const [dx, dy] of NEIGHBOURS) {
    const x = animal.x + dx;
    const y = animal.y + dy;
    if (!isStep(corner, animal.x, animal.y, x, y) || !mayStand(g, room, x, y, animal)) continue;
    const dd = dist[idx(x, y)];
    if (dd >= 0 && dd < bestD) {
      best = [x, y];
      bestD = dd;
    }
  }
  if (!best) return false;
  [animal.x, animal.y] = best;
  return true;
}

// The place beyond side d of room `id`, if a body of `size` can go through the passage there now;
// else null.
const through = (level, id, d, size) => {
  const room = level.places[id];
  return room && canPass(room, d, size) ? room.nb[d] : null;
};

// The side of room `from` to leave by on the shortest way through the rooms to room `to` (places),
// through passages a body of `size` can go through now; null if there is none.
export function wayTo(level, from, to, size = null) {
  const seen = new Set([to]);
  let edge = [to];
  while (edge.length) {
    const next = [];
    for (const id of edge) {
      for (const d of DIRS) {
        const n = through(level, id, d, size);
        if (n === null || n === undefined || seen.has(n)) continue;
        if (n === from && through(level, n, OPP[d], size) === id) return OPP[d];
        seen.add(n);
        next.push(n);
      }
    }
    edge = next;
  }
  return null;
}

// The rooms within n rooms of room `from`, itself included, by passages a body of `size` can go
// through: a Set of places.
export function roomsNear(level, from, n, size = null) {
  const near = new Set([from]);
  let edge = [from];
  for (let k = 0; k < n; k++) {
    const next = [];
    for (const id of edge) {
      for (const d of DIRS) {
        const m = through(level, id, d, size);
        if (m === null || m === undefined || near.has(m)) continue;
        near.add(m);
        next.push(m);
      }
    }
    edge = next;
  }
  return near;
}

// Toward and through the gap on side `dir`, into the next room. A gap is one square wide, and an
// animal never stands in it or on the square just inside it, so it goes through in one move: from
// a square beside the one just inside, to one beside the one just inside the next room, straight
// on if it can. You, standing just inside either end, are in its way. Returns whether it moved.
function throughGap(g, room, animal, dir) {
  const next = canPass(room, dir, rowOf(animal).size) ? g.level.places[room.nb[dir]] : null;
  if (!next) return false;
  const [ax, ay] = terrainGrid(room.t).arrivals[dir];
  if (!isStep(terrainOf(room).corner, animal.x, animal.y, ax, ay)) return stepToward(g, room, animal, ax, ay);
  if (!roomFor(next, animal)) return false; // a room holds animals up to its points
  const [bx, by] = terrainGrid(next.t).arrivals[OPP[dir]];
  const you = currentRoom(g);
  if ((you === room && g.x === ax && g.y === ay) || (you === next && g.x === bx && g.y === by)) return false;
  const [dx, dy] = STEP[dir];
  const nextCorner = terrainOf(next).corner;
  const spot = [[dx, dy], ...NEIGHBOURS]
    .map(([nx, ny]) => [bx + nx, by + ny])
    .find(([x, y]) => isStep(nextCorner, bx, by, x, y) && mayStand(g, next, x, y, animal));
  if (!spot) return false;
  moveAnimal(animal, room, next);
  [animal.x, animal.y] = spot;
  animal.lastSeen = null;
  return true;
}

// A step toward (x, y) in room `to` (its place), through the gaps on the way: 'there', 'moved', or
// 'stuck'.
export function goTo(g, room, animal, to, x, y) {
  if (room.id !== to) {
    const dir = wayTo(g.level, room.id, to, rowOf(animal).size);
    return dir && throughGap(g, room, animal, dir) ? 'moved' : 'stuck';
  }
  if (animal.x === x && animal.y === y) return 'there';
  return stepToward(g, room, animal, x, y) ? 'moved' : 'stuck';
}

// Put on a square an animal is on (down a hole, by stairs, waking, or through a gap into the next
// room: the merge of the levels, December 7): it moves to the nearest free.
function makeWay(g) {
  const room = currentRoom(g);
  const animal = animalAt(room, g.x, g.y);
  const spot = animal && nearestFree(g, room, g.x, g.y, animal);
  if (spot) [animal.x, animal.y] = spot;
}
on('placed', makeWay);
on('enterRoom', makeWay, { order: -10 });
