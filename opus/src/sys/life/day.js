// The life of animals (December 2): "program in the ability for entities like the toad to wander
// between rooms. though the toad should have a home area. the purplish grass. it eats worms
// there. if that ground is affected it will change, grow weaken etc." The rules are Claude's,
// provisional; the numbers are CONFIG.life. A toad with a life of its own wakes when it is hungry,
// goes to its grass and eats, roams (into the rooms beside its own too), then goes home to sleep.
// Awake by itself it is calm: it goes about this and leaves you alone, until you strike it. What it
// found to eat changes it: too little and it weakens a step, a feast and it grows one. Its own
// chances ('life'), so they change none of yours.

import { CONFIG } from '../../config.js';
import { terrainGrid } from '../../grid.js';
import { NEIGHBOURS, chebyshev, stepsFrom } from '../../path.js';
import { chance, int, pick } from '../../rng.js';
import { on } from '../../core/hooks.js';
import { rngOf } from '../../core/state.js';
import { DIRS, setTerrain, standable, terrainMasks } from '../../core/world.js';
import { looseIn } from '../items/api.js';
import { goTo, stepToward, roomsNear, blockedSquares, maxHpOf, animalsIn } from '../animals/api.js';

const L = () => CONFIG.life.day;
const lifeRng = (g) => rngOf(g, 'life');

// Has this toad a life of its own? One whose home room has worms under its grass. A toad without
// one never wakes by itself or leaves its room.
export const lives = (g, toad) => toad.homeRoom != null && !!g.level.rooms[toad.homeRoom]?.worms;

// The worms under the grass come back, one helping at a time, up to what the ground holds as a
// rule; and grass that was eaten comes back, very slowly, a square at a time and only beside grass
// that is left ("grass which doesn't grow back, or grows back very slowly", December 3): eaten to
// its last square, it is gone. (Before the animals act, as built.)
function growWorms(level) {
  const W = CONFIG.life.worms;
  const back = CONFIG.life.grass.back;
  for (const room of level.rooms) {
    const w = room.worms;
    if (w) {
      if (w.now >= W.usual) w.since = 0;
      else if (++w.since >= W.regrow) {
        w.now++;
        w.since = 0;
      }
    }
    if (!room.eaten?.length || !(back > 0)) continue;
    room.grassSince = (room.grassSince ?? 0) + 1;
    if (room.grassSince < back) continue;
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
}
on('turn.animals', (g) => growWorms(g.level), { order: -10 });

// Hungry: does a toad with a life of its own wake for its meal this turn? Its own turns are those
// you have spent on its floor. Called by the animals system at the start of its turn.
export function stirs(g, toad) {
  toad.eating = false;
  toad.age ??= 0;
  toad.hungryAt ??= toad.age + int(lifeRng(g), ...L().firstHunger);
  toad.age++;
  // hungry: it wakes by itself, calm, and goes to eat; hostile, it waits until that is over
  if (toad.age >= toad.hungryAt && toad.doing !== 'feeding' && (toad.asleep || toad.calm)) {
    toad.asleep = false;
    toad.calm = true;
    toad.stirred = false;
    toad.doing = 'feeding';
    toad.goal = null;
  }
}

// Its anger over: it goes to eat if it is hungry, and otherwise home to sleep.
export function calmDown(toad) {
  toad.calm = true;
  toad.doing = toad.age >= toad.hungryAt ? 'feeding' : 'homing';
  toad.goal = null;
  toad.homingSince = toad.age;
}

// A calm toad's turn: what it is about.
export function liveOn(g, room, toad) {
  if (toad.doing === 'feeding') return feed(g, room, toad);
  if (toad.doing === 'roaming' && toad.age < toad.roamUntil) return roam(g, room, toad);
  if (toad.doing !== 'homing') {
    toad.doing = 'homing';
    toad.goal = null;
    toad.homingSince = toad.age;
  }
  goHome(g, room, toad);
}

// Hungry: home to its grass. Worms lying on the grass first, each where it lies, up to a gorge;
// then from the ground, on the nearest grass, up to its fill; and short of worms, the grass
// itself, a square a helping, up to its fill. A helping a turn. With no grass to reach, or
// nothing more to eat, the meal is over; and kept from its food (you in the only way there, say)
// for `lost` turns, it gives up, with what it has eaten.
function feed(g, room, toad) {
  const D = L();
  const home = g.level.rooms[toad.homeRoom];
  toad.ate ??= 0;
  const went = (moved) => {
    toad.kept = moved ? 0 : (toad.kept ?? 0) + 1;
    if (toad.kept >= D.lost) endMeal(g, toad);
  };
  if (room !== home) return went(goTo(g, room, toad, home.id) === 'moved');
  const { idx } = terrainGrid(home.t);
  const loose = looseIn(home);
  const lying = (x, y) => loose.find((it) => it.key === 'worms' && it.x === x && it.y === y);
  const onGrass = home.t[idx(toad.x, toad.y)] === 'grass';
  const here = onGrass && lying(toad.x, toad.y);
  if (here && toad.ate < D.gorge) {
    loose.splice(loose.indexOf(here), 1);
    return eats(toad);
  }
  // the nearest grass it can get to, of those squares: [x, y], or null
  const blocked = blockedSquares(home);
  const dist = stepsFrom(terrainMasks(home.t).corner, [idx(toad.x, toad.y)], (i) => !blocked[i]);
  const grass = standable(g, home, toad).filter(([x, y]) => home.t[idx(x, y)] === 'grass' && dist[idx(x, y)] >= 0);
  const nearest = (spots) => spots.reduce((best, s) => (!best || dist[idx(...s)] < dist[idx(...best)] ? s : best), null);
  const feast = toad.ate < D.gorge ? nearest(grass.filter(([x, y]) => lying(x, y))) : null;
  if (feast) return went(stepToward(g, home, toad, ...feast));
  if (!onGrass) {
    const spot = nearest(grass);
    if (spot) return went(stepToward(g, home, toad, ...spot));
  } else if (toad.ate < D.fill && home.worms.now > 0) {
    home.worms.now--;
    return eats(toad);
  } else if (toad.ate < D.fill && D.grazes) {
    // no worms under it: the grass itself, which is finite (December 3). The square is dirt now,
    // kept as eaten for when it comes back, and its next helping is the next square.
    setTerrain(home, idx(toad.x, toad.y), 'floor');
    (home.eaten ??= []).push(idx(toad.x, toad.y));
    return eats(toad);
  }
  endMeal(g, toad);
}

function eats(toad) {
  toad.ate++;
  toad.eating = true;
  toad.kept = 0;
}

// The meal over: what it found makes it what it is. Less than its fill, a step weaker; a gorge, a
// step larger; its fill, as it is, or a step back toward what it was if it had weakened. Then it
// roams.
function endMeal(g, toad) {
  const D = L();
  const ate = toad.ate ?? 0;
  const was = toad.vigour ?? 0;
  let now = was;
  if (ate >= D.gorge) now = Math.min(D.steps, was + 1);
  else if (ate < D.fill) now = Math.max(-D.steps, was - 1);
  else if (was < 0) now = was + 1;
  toad.vigour = now;
  toad.hp = Math.max(1, Math.min(maxHpOf(toad), toad.hp + (now - was) * D.hp));
  toad.ate = 0;
  toad.kept = 0;
  toad.hungryAt = toad.age + int(lifeRng(g), ...D.hungryEvery);
  toad.doing = 'roaming';
  toad.roamUntil = toad.age + int(lifeRng(g), ...D.roam);
  toad.goal = null;
}

// Roaming: a walk to somewhere in the room it is in, or in a room next door that is near enough
// to home, a step at a time and not every turn; then another.
function roam(g, room, toad) {
  if (!chance(lifeRng(g), L().stroll)) return;
  toad.goal ??= walkGoal(g, room, toad);
  if (!toad.goal) return;
  if (goTo(g, room, toad, toad.goal.room, toad.goal.x, toad.goal.y) !== 'moved') toad.goal = null;
}

function walkGoal(g, room, toad) {
  const D = L();
  const rng = lifeRng(g);
  const near = roomsNear(g.level, toad.homeRoom, D.range);
  const beside = DIRS.map((d) => room.nb[d]).filter((n) => n !== null && n !== undefined && near.has(n) && !animalsIn(g.level.rooms[n]).length);
  const to = beside.length && chance(rng, D.away) ? g.level.rooms[pick(rng, beside)] : room;
  const { idx } = terrainGrid(to.t);
  let spots = standable(g, to, toad);
  // at home, as often as not, to its grass
  const grass = to.id === toad.homeRoom ? spots.filter(([x, y]) => to.t[idx(x, y)] === 'grass') : [];
  if (grass.length && chance(rng, D.grass)) spots = grass;
  if (!spots.length) return null;
  const [x, y] = pick(rng, spots);
  return { room: to.id, x, y };
}

// Home to where it sleeps, and asleep there; beside it if something is on it; and where it is, if
// it cannot get home.
function goHome(g, room, toad) {
  const { x, y } = toad.home;
  const r = goTo(g, room, toad, toad.homeRoom, x, y);
  const beside = room.id === toad.homeRoom && chebyshev(toad.x, toad.y, x, y) <= 1;
  if (r === 'there' || (r === 'stuck' && beside) || toad.age - toad.homingSince >= L().lost) {
    toad.asleep = true;
    toad.calm = false;
    toad.doing = null;
    toad.goal = null;
  }
}
