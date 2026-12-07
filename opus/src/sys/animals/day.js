// The day of every kind but the golden toad (part 05 rules 6 to 10; part 03 rule 10): asleep at its
// den; hungry, it wakes by itself and goes to its foods, a helping a turn up to its fill (a gorge
// for what it gorges on); it roams its range, which is when it keeps company; it goes home and
// sleeps. What it found to eat changes it, as the toad's does: short, a step weaker (never dead of
// it: part 03 rule 10), a gorge, a step larger. Two meals running with nothing at all, and its home
// is spoiled: it moves its den to the nearest room of its level where one of its foods is (part 05
// rule 23, kept to its own level: no animal changes level with you, and a level you are not on is
// frozen).
//
// The golden toad keeps life's day (sys/life/day.js) and life's three foods, as built. The other
// kinds eat from this table, the animals system's own, so life's food table stays the toad's; a
// kind may still name one of life's foods ('worms', 'grass'), which is read from life's table.
// Hunger's clock is life's (`stirs`). Its chances are its own stream ('animals.day'), so nothing
// here changes the toad's luck or yours.

import { terrainGrid } from '../../grid.js';
import { chebyshev, stepsFrom, NEIGHBOURS } from '../../path.js';
import { chance, int, pick } from '../../rng.js';
import { rngOf } from '../../core/state.js';
import { DIRS, standable } from '../../core/world.js';
import { CONFIG } from '../../config.js';
import { FOODS, stockAt, takeHelping, corpseAt } from '../life/api.js';
import { st, terrainOf } from './state.js';
import { rowOf, roomFor, maxHpOf, isWater } from './animal.js';
import { goTo, stepToward, roomsNear, blockedSquares } from './move.js';

const rng = (g) => rngOf(g, 'animals.day');
const dayOf = (a) => rowOf(a).day;
const homeOf = (g, a) => (a.home?.room != null ? g.level.places[a.home.room] : null);

// ---- the animals' foods ----------------------------------------------------------------------------
// By key, as life's are (its defineFood): limit 'fill' or 'gorge'; here(g, room, a): can it eat a
// helping where it stands; at(g, room, a, spots): the squares of the room where it could, of those
// it can get to; take(g, room, a): it eats a helping where it stands.
export const ANIMAL_FOODS = {};
export function defineAnimalFood(key, spec) {
  if (ANIMAL_FOODS[key]) throw new Error(`animal food "${key}" is defined twice`);
  ANIMAL_FOODS[key] = spec;
}
export const foodOf = (key) => ANIMAL_FOODS[key] ?? FOODS[key] ?? null;

const isGrass = (room, x, y) => room.t[terrainGrid(room.t).idx(x, y)] === 'grass';
// A stock of that kind in the room, and empty, is food gone; none at all, the ground gives it
// (provisional, until life keeps a stock of it in every room that has it).
const left = (room, kind) => {
  const s = stockAt(room, kind);
  return !s || s.now > 0;
};
const take = (g, room, kind) => {
  if (stockAt(room, kind)) takeHelping(g, room, kind);
};

// grass, on a grass square: grazing does not strip the ground (the toad's own 'grass' does: his)
defineAnimalFood('graze', {
  limit: 'fill',
  here: (g, room, a) => isGrass(room, a.x, a.y) && left(room, 'grass'),
  at: (g, room, a, spots) => (left(room, 'grass') ? spots.filter(([x, y]) => isGrass(room, x, y)) : []),
  take: (g, room) => take(g, room, 'grass'),
});
// what its ground gives: seeds, roots, insects, fruit, bark (a 'forage' stock where there is one)
defineAnimalFood('forage', {
  limit: 'fill',
  here: (g, room) => left(room, 'forage'),
  at: (g, room, a, spots) => (left(room, 'forage') ? spots : []),
  take: (g, room) => take(g, room, 'forage'),
});
// a carcass, a quarter of a meal a helping, up to a gorge
const carcass = (room, x, y) => {
  const c = corpseAt(room, x, y);
  return c && c.meat > 0 ? c : null;
};
const carcassBeside = (room, a) => (room.corpses ?? []).find((c) => c.meat > 0 && chebyshev(c.x, c.y, a.x, a.y) <= 1) ?? null;
defineAnimalFood('carrion', {
  limit: 'gorge',
  here: (g, room, a) => !!carcassBeside(room, a),
  at: (g, room, a, spots) => spots.filter(([x, y]) => carcass(room, x, y) || (room.corpses ?? []).some((c) => c.meat > 0 && chebyshev(c.x, c.y, x, y) <= 1)),
  take: (g, room, a) => {
    const c = carcassBeside(room, a);
    if (c) c.meat = Math.max(0, c.meat - CONFIG.animals.helping);
  },
});
// the worms of its room's stock (the blind animal, the pig): the toad's worms, taken from it
defineAnimalFood('worms', {
  limit: 'fill',
  here: (g, room) => (stockAt(room, 'worms')?.now ?? 0) > 0,
  at: (g, room, a, spots) => ((stockAt(room, 'worms')?.now ?? 0) > 0 ? spots : []),
  take: (g, room) => takeHelping(g, room, 'worms'),
});
// fish, on or beside water (a 'fish' stock where there is one)
const byWater = (room, x, y) => {
  const { idx, size } = terrainGrid(room.t);
  return [[0, 0], ...NEIGHBOURS].some(([dx, dy]) => {
    const [nx, ny] = [x + dx, y + dy];
    return nx >= 0 && ny >= 0 && nx < size && ny < size && isWater(room, idx(nx, ny));
  });
};
defineAnimalFood('fish', {
  limit: 'fill',
  here: (g, room, a) => byWater(room, a.x, a.y) && left(room, 'fish'),
  at: (g, room, a, spots) => (left(room, 'fish') ? spots.filter(([x, y]) => byWater(room, x, y)) : []),
  take: (g, room) => take(g, room, 'fish'),
});

// ---- the day ----------------------------------------------------------------------------------------

// A calm animal's turn about its day: feeding, roaming, or going home to sleep.
export function liveDay(g, room, a) {
  if (a.doing === 'feeding') return feed(g, room, a);
  if (a.doing === 'roaming' && a.age < a.roamUntil) return roam(g, room, a);
  if (a.doing !== 'homing') {
    a.doing = 'homing';
    a.goal = null;
    a.homingSince = a.age;
  }
  goHome(g, room, a);
}

// The squares of a room it can get to from where it stands, nearest first, and how far each is.
function reachable(g, room, a) {
  const { idx } = terrainGrid(room.t);
  const blocked = blockedSquares(room);
  const from = room.id === a.room ? [idx(a.x, a.y)] : [];
  const dist = from.length ? stepsFrom(terrainOf(room).corner, from, (i) => !blocked[i]) : null;
  const spots = standable(g, room, a).filter(([x, y]) => !dist || dist[idx(x, y)] >= 0);
  return { spots, dist, idx };
}

// Hungry: its foods in its kind's order, at home or in the room it is in. The first it has not had
// its limit of that it can eat where it stands, it eats; else it goes to the nearest square of the
// first it could have; with none, home; at home with none, the meal is over. Kept from its food for
// `lost` turns, it gives up with what it has.
function feed(g, room, a) {
  const D = dayOf(a);
  const home = homeOf(g, a) ?? room;
  a.ate ??= 0;
  const went = (moved) => {
    a.kept = moved ? 0 : (a.kept ?? 0) + 1;
    if (a.kept >= D.lost) endMeal(g, a);
  };
  for (const r of room === home ? [room] : [room, home]) {
    if (r !== room) return went(goTo(g, room, a, home.id) === 'moved');
    const { spots, dist, idx } = reachable(g, r, a);
    const nearest = (list) => list.reduce((best, s) => (!best || dist[idx(...s)] < dist[idx(...best)] ? s : best), null);
    for (const key of D.foods ?? []) {
      const F = foodOf(key);
      if (!F || a.ate >= D[F.limit]) continue;
      if (F.here(g, r, a)) {
        F.take(g, r, a);
        a.ate++;
        a.eating = true;
        a.kept = 0;
        return;
      }
      const spot = nearest(F.at(g, r, a, spots));
      if (spot) return went(stepToward(g, r, a, ...spot));
    }
  }
  endMeal(g, a);
}

// The meal over: less than its fill, a step weaker (its hp never below 1); a gorge, a step larger;
// its fill, as it is, or a step back toward what it was. Two meals running with nothing, and its
// home is spoiled: it moves (part 05 rule 23). Then it roams.
function endMeal(g, a) {
  const D = dayOf(a);
  const s = st(a);
  const ate = a.ate ?? 0;
  const was = a.vigour ?? 0;
  let now = was;
  if (ate >= D.gorge) now = Math.min(D.steps, was + 1);
  else if (ate < D.fill) now = Math.max(-D.steps, was - 1);
  else if (was < 0) now = was + 1;
  a.vigour = now;
  a.hp = Math.max(1, Math.min(maxHpOf(a), a.hp + (now - was) * D.hp));
  s.emptyMeals = ate === 0 ? (s.emptyMeals ?? 0) + 1 : 0;
  if (s.emptyMeals >= CONFIG.animals.spoiledAfter) spoiled(g, a);
  a.ate = 0;
  a.kept = 0;
  a.hungryAt = a.age + int(rng(g), ...D.hungryEvery);
  a.doing = 'roaming';
  a.roamUntil = a.age + int(rng(g), ...D.roam);
  a.goal = null;
}

// Its home spoiled: the nearest room of its level, within a room more than its range, with space
// for it, where one of its foods is to be had; its den the first square there it may stand on. With
// none, it is a stray (part 05: push 2) and stays where it is.
function spoiled(g, a) {
  const s = st(a);
  s.emptyMeals = 0;
  const D = dayOf(a);
  const from = a.home?.room ?? a.room;
  const near = [...roomsNear(g.level, from, (D.range ?? 1) + 1, rowOf(a).size)].filter((p) => p !== from);
  for (const p of near) {
    const r = g.level.places[p];
    if (!r || !roomFor(r, a)) continue;
    const spots = standable(g, r, a);
    const has = (D.foods ?? []).some((key) => {
      const F = foodOf(key);
      return F && F !== ANIMAL_FOODS.forage && F.at(g, r, a, spots).length > 0;
    });
    if (!has || !spots.length) continue;
    const [x, y] = spots[0];
    a.home = { room: p, x, y };
    s.moved = g.turn;
    s.stray = false;
    return;
  }
  s.stray = true;
}

// Roaming: a walk to somewhere in the room it is in, or a room next door within its range with
// space for it, a step at a time and not every turn; then another.
function roam(g, room, a) {
  if (!chance(rng(g), dayOf(a).stroll)) return;
  a.goal ??= walkGoal(g, room, a);
  if (!a.goal) return;
  if (goTo(g, room, a, a.goal.room, a.goal.x, a.goal.y) !== 'moved') a.goal = null;
}
// A shy animal that has noticed you, or one cowed, keeps its roaming out of the room you are in.
const shunsYou = (g, a) => a.depth === g.depth && st(a).noticed != null && (rowOf(a).temper === 'shy' || st(a).cowed > g.turn);
function walkGoal(g, room, a) {
  const D = dayOf(a);
  const r = rng(g);
  const near = roomsNear(g.level, a.home.room, D.range ?? 1, rowOf(a).size);
  const shuns = shunsYou(g, a);
  const beside = DIRS.map((d) => room.nb[d]).filter((n) => n != null && near.has(n) && roomFor(g.level.places[n], a) && !(shuns && n === g.room));
  const to = beside.length && chance(r, D.away) ? g.level.places[pick(r, beside)] : room;
  let spots = standable(g, to, a);
  const grass = to.id === a.home.room ? spots.filter(([x, y]) => isGrass(to, x, y)) : [];
  if (grass.length && chance(r, D.toGrass)) spots = grass;
  if (!spots.length) return null;
  const [x, y] = pick(r, spots);
  return { room: to.id, x, y };
}

// Home to its den, and asleep there; beside it if something is on it; where it is, if it cannot get
// home for `lost` turns.
function goHome(g, room, a) {
  const { x, y } = a.home;
  const r = goTo(g, room, a, a.home.room, x, y);
  const beside = room.id === a.home.room && chebyshev(a.x, a.y, x, y) <= 1;
  if (r === 'there' || (r === 'stuck' && beside) || a.age - a.homingSince >= dayOf(a).lost) {
    a.asleep = true;
    a.calm = false;
    a.doing = null;
    a.goal = null;
    st(a).sleptDay = Math.floor(g.turn / CONFIG.animals.day);
  }
}

