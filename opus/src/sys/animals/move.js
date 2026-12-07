// How an animal moves: a step toward a square, through a gap into the next room, the way through
// the rooms, and making way when you are put on its square.

import { terrainGrid } from '../../grid.js';
import { NEIGHBOURS, isStep, stepsFrom } from '../../path.js';
import { on } from '../../core/hooks.js';
import { DIRS, STEP, OPP, currentRoom, terrainMasks, arrivalCells, mayStand, nearestFree } from '../../core/world.js';
import { animalsIn, animalAt } from './toad.js';

// Squares an animal may never stand on: what its kind of ground forbids (walls, gaps, the golden
// door, stairs in the wall, furniture, the hole), and just inside a gap.
export function blockedSquares(room) {
  const { idx } = terrainGrid(room.t);
  const m = terrainMasks(room.t);
  const b = m.creature.map((ok) => !ok);
  for (const [x, y] of arrivalCells(room)) b[idx(x, y)] = true;
  return b;
}

// One step along the shortest path to (tx, ty), eight ways. Returns whether it moved.
export function stepToward(g, room, animal, tx, ty) {
  const { idx } = terrainGrid(room.t);
  const blocked = blockedSquares(room);
  const { corner } = terrainMasks(room.t);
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

// The side of room `from` to leave by on the shortest way through the rooms to room `to`; null if
// there is none.
export function wayTo(level, from, to) {
  const seen = new Set([to]);
  let edge = [to];
  while (edge.length) {
    const next = [];
    for (const id of edge) {
      for (const d of DIRS) {
        const n = level.rooms[id].nb[d];
        if (n === null || n === undefined || seen.has(n)) continue;
        if (n === from) return OPP[d];
        seen.add(n);
        next.push(n);
      }
    }
    edge = next;
  }
  return null;
}

// The rooms within n rooms of room `from`, itself included: a Set of ids.
export function roomsNear(level, from, n) {
  const near = new Set([from]);
  let edge = [from];
  for (let k = 0; k < n; k++) {
    const next = [];
    for (const id of edge) {
      for (const d of DIRS) {
        const m = level.rooms[id].nb[d];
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
  const next = g.level.rooms[room.nb[dir]];
  if (!next) return false;
  const [ax, ay] = terrainGrid(room.t).arrivals[dir];
  if (!isStep(terrainMasks(room.t).corner, animal.x, animal.y, ax, ay)) return stepToward(g, room, animal, ax, ay);
  if (animalsIn(next).length) return false; // a room holds one animal, for now
  const [bx, by] = terrainGrid(next.t).arrivals[OPP[dir]];
  const you = currentRoom(g);
  if ((you === room && g.x === ax && g.y === ay) || (you === next && g.x === bx && g.y === by)) return false;
  const [dx, dy] = STEP[dir];
  const nextCorner = terrainMasks(next.t).corner;
  const spot = [[dx, dy], ...NEIGHBOURS]
    .map(([nx, ny]) => [bx + nx, by + ny])
    .find(([x, y]) => isStep(nextCorner, bx, by, x, y) && mayStand(g, next, x, y, animal));
  if (!spot) return false;
  room.toad = null;
  next.toad = animal;
  [animal.x, animal.y] = spot;
  animal.lastSeen = null;
  return true;
}

// A step toward (x, y) in room `to` (its id), through the gaps on the way: 'there', 'moved', or
// 'stuck'.
export function goTo(g, room, animal, to, x, y) {
  if (room.id !== to) {
    const dir = wayTo(g.level, room.id, to);
    return dir && throughGap(g, room, animal, dir) ? 'moved' : 'stuck';
  }
  if (animal.x === x && animal.y === y) return 'there';
  return stepToward(g, room, animal, x, y) ? 'moved' : 'stuck';
}

// Put on a square an animal is on (down a hole, by stairs, waking): it moves to the nearest free.
on('placed', (g) => {
  const room = currentRoom(g);
  const animal = animalAt(room, g.x, g.y);
  const spot = animal && nearestFree(g, room, g.x, g.y, animal);
  if (spot) [animal.x, animal.y] = spot;
});
