// The day of an animal (part 05 rules 6 to 10), from its kind's `day` row (KINDS.creatures): the
// toad's built day (December 2: "program in the ability for entities like the toad to wander
// between rooms. though the toad should have a home area. the purplish grass. it eats worms there.
// if that ground is affected it will change, grow weaken etc."), and any kind's that fills the row.
// An animal with a day of its own wakes when it is hungry, goes home and eats its foods, roams (into
// the rooms beside its own too, within its range), then goes home to sleep. Awake by itself it is
// calm: it goes about this and leaves you alone, until you strike it. What it found to eat changes
// it: too little and it weakens a step, a gorge and it grows one. Its own chances ('life'), so they
// change none of yours. The rules are Claude's, provisional.

import { terrainGrid } from '../../grid.js';
import { chebyshev, stepsFrom } from '../../path.js';
import { chance, int, pick } from '../../rng.js';
import { rngOf } from '../../core/state.js';
import { DIRS, setTerrain, standable, terrainMasks } from '../../core/world.js';
import { looseIn } from '../items/api.js';
import { on } from '../../core/hooks.js';
import { goTo, stepToward, roomsNear, blockedSquares, maxHpOf, rowOf, roomFor } from '../animals/api.js';
import { CONFIG } from '../../config.js';
import { KINDS } from '../../core/hooks.js';
import { stockAt, takeHelping, stocksUnder, livesAt } from './stocks.js';

const lifeRng = (g) => rngOf(g, 'life');
const dayOf = (a) => rowOf(a).day;
const homeOf = (g, a) => (a.home?.room != null ? g.level.places[a.home.room] : null);

// Has this animal a day of its own? One of a kind with a day, whose home room is on the level you
// are on and keeps the stock its kind lives on (the toad: worms under its grass). One without never
// wakes by itself or leaves its room.
export function lives(g, a) {
  const D = dayOf(a);
  const home = homeOf(g, a);
  if (!D || !home || a.depth !== g.depth) return false;
  return !D.homeStock || !!stockAt(home, D.homeStock);
}

// ---- foods (part 05 rule 9) ----------------------------------------------------------------------
// What an animal eats, by key, in the order its kind lists them, first, second, last. Each:
//   limit: 'fill' or 'gorge': it eats this food up to that many helpings a meal
//   here(g, home, a): can it eat a helping of it where it stands
//   at(g, home, a, spots): the squares of its home where it could, of those it can get to
//   take(g, home, a): it eats a helping where it stands
export const FOODS = {};
export function defineFood(key, spec) {
  if (FOODS[key]) throw new Error(`food "${key}" is defined twice`);
  FOODS[key] = spec;
}

const squareOf = (room, a) => terrainGrid(room.t).idx(a.x, a.y);
const onGrass = (room, a) => room.t[squareOf(room, a)] === 'grass';
const grassSpots = (room, spots) => spots.filter(([x, y]) => room.t[terrainGrid(room.t).idx(x, y)] === 'grass');
const wormLying = (room, x, y) => looseIn(room).find((it) => it.key === 'worms' && it.x === x && it.y === y);

// Starved (its lowest vigour): it takes the last of anything. Otherwise it leaves seed (part 05 rule
// 19): the last helping of a stock, and the last squares of a patch of grass.
const starved = (a) => (a.vigour ?? 0) <= -(dayOf(a).steps ?? 2);
const spare = (a, s) => (starved(a) ? 0 : 1) < (s?.now ?? 0);
const grassLeft = (room) => room.t.filter((t) => t === 'grass').length;

// What it eats carries what its food carried (part 05 rule 15): a stock's taint, stronger than its
// own colour, rides in its one slot for two days after its last such meal (a newer or stronger takes
// the place of the old). Its meat carries it (corpses.js).
export function taintAnimal(g, a, taint) {
  if (!taint?.color) return;
  const L = (a.sys.life ??= {});
  const now = L.taint;
  const w = CONFIG.body.sizes.weight;
  const strength = (t) => (typeof t?.weight === 'number' ? t.weight : w[t?.weight] ?? 0);
  if (now && g.turn < now.until && strength(now) > strength(taint)) return;
  L.taint = { color: taint.color, weight: taint.weight, until: g.turn + 2 * CONFIG.life.day };
}
// The taint an animal carries now: its slot while it lasts, else its own colour, slight.
export function taintOf(g, a) {
  const t = a?.sys?.life?.taint;
  if (t && g.turn < t.until) return { color: t.color, weight: t.weight };
  return { color: rowOf(a)?.color ?? null, weight: 'slight' };
}

// Worms lying on its grass (dug up and left, or put down): a feast, each where it lies, up to a gorge.
defineFood('wormsLying', {
  limit: 'gorge',
  here: (g, home, a) => onGrass(home, a) && !!wormLying(home, a.x, a.y),
  at: (g, home, a, spots) => grassSpots(home, spots).filter(([x, y]) => wormLying(home, x, y)),
  take: (g, home, a) => {
    const loose = looseIn(home);
    const it = wormLying(home, a.x, a.y);
    loose.splice(loose.indexOf(it), 1);
    taintAnimal(g, a, it.taint);
  },
});
// Worms from the ground under its grass, while there are any: up to its fill, and not the last one
// unless it is starved.
defineFood('worms', {
  limit: 'fill',
  here: (g, home, a) => onGrass(home, a) && spare(a, stockAt(home, 'worms')),
  at: (g, home, a, spots) => (spare(a, stockAt(home, 'worms')) ? grassSpots(home, spots) : []),
  take: (g, home, a) => {
    taintAnimal(g, a, stockAt(home, 'worms')?.taint);
    takeHelping(g, home, 'worms');
  },
});
// Its grass, short of worms, a square a helping (December 3: "so toad may eat grass"), which is
// finite: the square is dirt, kept as eaten for when it comes back. It leaves the last squares of
// its patch unless it is starved (rule 19).
const grassSpare = (home, a) => starved(a) || grassLeft(home) > CONFIG.life.grass.lastSquares;
defineFood('grass', {
  limit: 'fill',
  here: (g, home, a) => onGrass(home, a) && grassSpare(home, a),
  at: (g, home, a, spots) => (grassSpare(home, a) ? grassSpots(home, spots) : []),
  take: (g, home, a) => {
    const i = squareOf(home, a);
    setTerrain(home, i, 'floor');
    (home.eaten ??= []).push(i);
  },
});

// Any small thing kept as a stock in its home, for a kind that lists it among its foods by the
// stock's kind (wave B creatures: a forager's 'nakedSnails', a bird's 'leafWorms'): eaten where it
// lives, up to its fill, leaving the last helping unless it is starved. Defined the first time a
// kind's day asks for it (foodFor).
function stockFood(kind) {
  const spots = (home, list) => list.filter(([x, y]) => livesAt(home, stockAt(home, kind), terrainGrid(home.t).idx(x, y)));
  return {
    limit: 'fill',
    here: (g, home, a) => spare(a, stockAt(home, kind)) && stocksUnder(home, squareOf(home, a)).some((s) => s.kind === kind),
    at: (g, home, a, list) => (spare(a, stockAt(home, kind)) ? spots(home, list) : []),
    take: (g, home, a) => {
      taintAnimal(g, a, stockAt(home, kind)?.taint);
      takeHelping(g, home, kind);
    },
  };
}
// Meat lying in its home, a helping a turn (a scavenger's first food, a hunter's second: part 05
// table 3.2): fresh, stale or rotten alike (part 08 D7). Four helpings to a meal.
const carcassAt = (home, x, y) => (home.corpses ?? []).find((c) => c.x === x && c.y === y && !c.bones && c.meat > 0) ?? null;
defineFood('carcass', {
  limit: 'gorge',
  here: (g, home, a) => !!carcassAt(home, a.x, a.y),
  at: (g, home, a, list) => list.filter(([x, y]) => carcassAt(home, x, y)),
  take: (g, home, a) => {
    const c = carcassAt(home, a.x, a.y);
    c.meat = Math.max(0, c.meat - 0.25);
    c.cut = true; // eaten from: nothing arises from it whole (table 3.5)
    if (c.taint) taintAnimal(g, a, c.taint);
  },
});

// The food of a key: a defined food, or a stock's kind made into one.
export function foodFor(key) {
  if (!FOODS[key] && (KINDS.items[key] || CONFIG.life.stocks[key])) FOODS[key] = stockFood(key);
  return FOODS[key] ?? null;
}

// ---- the day ------------------------------------------------------------------------------------

// Hungry: does it wake for its meal this turn? Its own turns are those you have spent on its level.
// Called by its brain at the start of its turn.
export function stirs(g, a) {
  const D = dayOf(a);
  a.eating = false;
  a.age ??= 0;
  a.hungryAt ??= a.age + int(lifeRng(g), ...D.firstHunger);
  a.age++;
  // hungry: it wakes by itself, calm, and goes to eat; hostile, it waits until that is over
  if (a.age >= a.hungryAt && a.doing !== 'feeding' && (a.asleep || a.calm)) {
    a.asleep = false;
    a.calm = true;
    a.stirred = false;
    a.doing = 'feeding';
    a.goal = null;
  }
}

// Its anger over: it goes to eat if it is hungry, and otherwise home to sleep.
export function calmDown(a) {
  a.calm = true;
  a.doing = a.age >= a.hungryAt ? 'feeding' : 'homing';
  a.goal = null;
  a.homingSince = a.age;
}

// A calm animal's turn: what it is about.
export function liveOn(g, room, a) {
  if (a.doing === 'feeding') return feed(g, room, a);
  if (a.doing === 'roaming' && a.age < a.roamUntil) return roam(g, room, a);
  if (a.doing !== 'homing') {
    a.doing = 'homing';
    a.goal = null;
    a.homingSince = a.age;
  }
  goHome(g, room, a);
}

// Hungry: home, and its foods in its kind's order: the first it has not had its limit of that it can
// eat where it stands, it eats (a helping a turn); else it goes toward the nearest square of the
// first it could have; with none of them, the meal is over. Kept from its food (you in the only way
// there, say) for `lost` turns, it gives up, with what it has eaten.
function feed(g, room, a) {
  const D = dayOf(a);
  const home = homeOf(g, a);
  a.ate ??= 0;
  const went = (moved) => {
    a.kept = moved ? 0 : (a.kept ?? 0) + 1;
    if (a.kept >= D.lost) endMeal(g, a);
  };
  if (room !== home) return went(goTo(g, room, a, home.id) === 'moved');
  const { idx } = terrainGrid(home.t);
  // the squares of its home it can get to now, nearest first
  const blocked = blockedSquares(home, a, g);
  const dist = stepsFrom(terrainMasks(home.t).corner, [idx(a.x, a.y)], (i) => !blocked[i]);
  const spots = standable(g, home, a).filter(([x, y]) => dist[idx(x, y)] >= 0);
  const nearest = (list) => list.reduce((best, s) => (!best || dist[idx(...s)] < dist[idx(...best)] ? s : best), null);
  for (const key of D.foods) {
    const F = foodFor(key);
    if (!F || a.ate >= D[F.limit]) continue;
    if (F.here(g, home, a)) {
      F.take(g, home, a);
      return eats(a);
    }
    const spot = nearest(F.at(g, home, a, spots));
    if (spot) return went(stepToward(g, home, a, ...spot));
  }
  endMeal(g, a);
}

function eats(a) {
  a.ate++;
  a.eating = true;
  a.kept = 0;
}

// The meal over: what it found makes it what it is. Less than its fill, a step weaker; a gorge, a
// step larger; its fill, as it is, or a step back toward what it was if it had weakened. Then it
// roams.
function endMeal(g, a) {
  const D = dayOf(a);
  const ate = a.ate ?? 0;
  const was = a.vigour ?? 0;
  let now = was;
  if (ate >= D.gorge) now = Math.min(D.steps, was + 1);
  else if (ate < D.fill) now = Math.max(-D.steps, was - 1);
  else if (was < 0) now = was + 1;
  a.vigour = now;
  a.hp = Math.max(1, Math.min(maxHpOf(a), a.hp + (now - was) * D.hp));
  a.ate = 0;
  a.kept = 0;
  a.hungryAt = a.age + int(lifeRng(g), ...D.hungryEvery);
  a.doing = 'roaming';
  a.roamUntil = a.age + int(lifeRng(g), ...D.roam);
  a.goal = null;
}

// Roaming: a walk to somewhere in the room it is in, or in a room next door that is near enough to
// home and has space for it, a step at a time and not every turn; then another.
function roam(g, room, a) {
  if (!chance(lifeRng(g), dayOf(a).stroll)) return;
  a.goal ??= walkGoal(g, room, a);
  if (!a.goal) return;
  if (goTo(g, room, a, a.goal.room, a.goal.x, a.goal.y) !== 'moved') a.goal = null;
}

function walkGoal(g, room, a) {
  const D = dayOf(a);
  const rng = lifeRng(g);
  const near = roomsNear(g.level, a.home.room, D.range, rowOf(a).size);
  const beside = DIRS.map((d) => room.nb[d]).filter((n) => n !== null && n !== undefined && near.has(n) && roomFor(g.level.places[n], a));
  const to = beside.length && chance(rng, D.away) ? g.level.places[pick(rng, beside)] : room;
  let spots = standable(g, to, a);
  // at home, as often as not, to its grass
  const grass = to.id === a.home.room ? grassSpots(to, spots) : [];
  if (grass.length && chance(rng, D.toGrass)) spots = grass;
  if (!spots.length) return null;
  const [x, y] = pick(rng, spots);
  return { room: to.id, x, y };
}

// Home to where it sleeps, and asleep there; beside it if something is on it; and where it is, if
// it cannot get home.
function goHome(g, room, a) {
  const { x, y } = a.home;
  const r = goTo(g, room, a, a.home.room, x, y);
  const beside = room.id === a.home.room && chebyshev(a.x, a.y, x, y) <= 1;
  if (r === 'there' || (r === 'stuck' && beside) || a.age - a.homingSince >= dayOf(a).lost) {
    a.asleep = true;
    a.calm = false;
    a.doing = null;
    a.goal = null;
  }
}
