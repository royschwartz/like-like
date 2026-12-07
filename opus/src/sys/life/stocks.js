// Stocks (part 05 rule 1; ARCHITECTURE.md 3.3): small things and growth kept as counts that belong
// to a room's ground, the way the built worms were a number under the purplish grass. A stock is
// { kind, on, now, holds, every, since }: how many helpings there are now, how many its ground
// holds as a rule, and how many turns one takes to come back. Small things are hidden: a stock is
// never drawn (part 05 rule 85).
//
// The built worms are the first: 4 helpings under the toad's grass, one back in 60 turns. Coming
// back runs before the animals act, as built (F1 kept it there so a seed plays as it did).

import { CONFIG } from '../../config.js';
import { terrainGrid } from '../../grid.js';
import { NEIGHBOURS } from '../../path.js';
import { definePlacer, on } from '../../core/hooks.js';
import { setTerrain } from '../../core/world.js';

// The stock of a kind in a room, or null.
export const stockAt = (room, kind) => room?.stocks?.find((s) => s.kind === kind) ?? null;

// One helping taken from the room's stock of `kind`: true if there was one.
export function takeHelping(g, room, kind) {
  const s = stockAt(room, kind);
  if (!s || s.now <= 0) return false;
  s.now--;
  return true;
}

// A stock comes back one helping at a time, up to what its ground holds; full, its count waits.
function regrow(s) {
  if (s.now >= s.holds) s.since = 0;
  else if (++s.since >= s.every) {
    s.now++;
    s.since = 0;
  }
}

// Grass that was eaten comes back, very slowly, a square at a time and only beside grass that is
// left ("grass which doesn't grow back, or grows back very slowly", December 3): eaten to its last
// square, it is gone.
function regrass(room) {
  const back = CONFIG.life.grass.back;
  if (!room.eaten?.length || !(back > 0)) return;
  room.grassSince = (room.grassSince ?? 0) + 1;
  if (room.grassSince < back) return;
  room.grassSince = 0;
  const { size } = terrainGrid(room.t);
  const besideGrass = (i) =>
    NEIGHBOURS.some(([dx, dy]) => {
      const [x, y] = [(i % size) + dx, Math.floor(i / size) + dy];
      return x >= 0 && y >= 0 && x < size && y < size && room.t[y * size + x] === 'grass';
    });
  const k = room.eaten.findIndex((i) => room.t[i] === 'floor' && besideGrass(i));
  if (k >= 0) setTerrain(room, room.eaten.splice(k, 1)[0], 'grass');
}

// Each turn on the level you are on: every stock and the eaten grass (before the animals act, as
// built).
on('turn.animals', (g) => {
  for (const room of g.level.rooms) {
    for (const s of room.stocks ?? []) regrow(s);
    regrass(room);
  }
}, { order: -10 });

// { stock: 'worms', on: 'grass', now, holds, every }: a stock under the room's ground of that kind.
// What it leaves out is its kind's as a rule (CONFIG.life.stocks).
definePlacer('stock', (level, room, put) => {
  const rule = CONFIG.life.stocks[put.stock] ?? {};
  const holds = put.holds ?? rule.holds ?? 1;
  room.stocks.push({
    kind: put.stock,
    on: put.on ?? rule.on ?? null,
    now: put.now ?? holds,
    holds,
    every: put.every ?? rule.every ?? 60,
    since: 0,
  });
});
