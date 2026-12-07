// The 'beast' brain: what every kind but the golden toad does on its turn (part 03 rules 10 to 21,
// 32, 51, 59 to 62; part 05's day through life's api). Each turn it wants four things and takes
// them in this order: to be safe, to eat, to sleep, to be with its own. It notices you by its
// senses; its fear against its nerve and its push give its stance toward you (mind.js), and it
// does the next step of whichever want is uppermost: flee, keep off, watch, come, follow, play,
// stand, drive you from its room, hunt you a room or two or the whole level, or go on with its
// day: eat (through life's day, or a kill of its own), roam, keep company, go home and sleep.
// Its nature (natures.js) comes in where its kind does what no other does.
//
// Its steps go by its speed (rule 5): slow a step every other turn, quick three in two, fast two a
// turn; spent, two turns to a step. Its chances are its own ('animals'), so they change none of
// yours. Nothing follows you off a level: a level you are not on does not run.

import { CONFIG } from '../../config.js';
import { terrainGrid } from '../../grid.js';
import { NEIGHBOURS, isStep, chebyshev } from '../../path.js';
import { chance, int, pick } from '../../rng.js';
import { rngOf } from '../../core/state.js';
import { KINDS } from '../../core/hooks.js';
import { currentRoom, mayStand, DIRS, canPass } from '../../core/world.js';
import { lives, stirs } from '../life/api.js';
import { liveDay } from './day.js';
import { looseIn, kindOf as itemKind, isHeld } from '../items/api.js';
import { lags } from '../body/api.js';
import { isBurning, gasesFoulFor, touches } from '../environment/api.js';
import { st, gs, seeing, NATURES } from './state.js';
import { row, perceives, seesAnimal, seesSquare, fright, settle, stanceOf, HOSTILE, isFriend, hungerOf, nerveOf, sizeRank, trustMore, isAfraid, isEnraged, nearestFoe } from './mind.js';
import { strikeYou, strikeAnimal, makeNoise } from './blows.js';
import { defineBrain, animalsIn, roomFor, isHostile } from './animal.js';
import { stepToward, goTo, roomsNear } from './move.js';

const C = () => CONFIG.animals;
export const rng = (g) => rngOf(g, 'animals');
const dayNow = (g) => Math.floor(g.turn / C().day);

// ---- small moves ------------------------------------------------------------------------------------

// Its squares one step off: [x, y] it may step to now.
export function stepsOpen(g, room, a) {
  const { m } = seeing(g, room);
  return NEIGHBOURS.map(([dx, dy]) => [a.x + dx, a.y + dy]).filter(([x, y]) => isStep(m.corner, a.x, a.y, x, y) && mayStand(g, room, x, y, a));
}

// Is it beside (x, y), a step away?
export const beside = (g, room, a, x, y) => isStep(seeing(g, room).m.corner, a.x, a.y, x, y);

// Spend a step of its speed, if it has one this turn.
const hasStep = (s) => s.steps >= 1;
function useStep(s) {
  s.steps -= 1;
}

// A step toward (x, y), within its room. Rooted kinds never move.
export function toward(g, room, a, x, y) {
  if (row(a).rooted) return false;
  return stepToward(g, room, a, x, y);
}

// Away from (x, y): the open step that leaves it farthest, if farther than now.
function awayFrom(g, room, a, x, y) {
  if (row(a).rooted) return false;
  const d0 = chebyshev(a.x, a.y, x, y);
  let best = null;
  let bd = d0;
  for (const [nx, ny] of stepsOpen(g, room, a)) {
    const d = chebyshev(nx, ny, x, y);
    if (d > bd) {
      best = [nx, ny];
      bd = d;
    }
  }
  if (!best) return false;
  [a.x, a.y] = best;
  return true;
}

// The way out of a room, away from (x, y): the side whose gap is farther from the threat than from
// it, that its size goes through and whose room has space; null if none.
function wayOut(g, room, a, x, y) {
  const { arrivals } = terrainGrid(room.t);
  let best = null;
  let score = 0;
  for (const d of DIRS) {
    if (room.nb[d] == null || !canPass(room, d, row(a).size)) continue;
    const next = g.level.places[room.nb[d]];
    if (!next || !roomFor(next, a)) continue;
    const [ax, ay] = arrivals[d];
    const sc = chebyshev(x, y, ax, ay) - chebyshev(a.x, a.y, ax, ay);
    if (sc > score) {
      score = sc;
      best = d;
    }
  }
  return best;
}

// ---- you ----------------------------------------------------------------------------------------------

// It has noticed you: its nature may answer; the first time, if you see it turn to you, a fright
// for you is the mood's (it reads hostile).
function notice(g, room, a, ev) {
  const s = st(a);
  const first = s.noticed == null;
  s.noticed ??= g.turn;
  s.seenAt = g.turn;
  a.lastSeen = { x: g.x, y: g.y };
  if (first) NATURES[row(a).nature]?.noticed?.(g, room, a, ev);
}

// You know its name once you have been within 2 squares of it in the light (rule 25).
function learnName(g, room, a) {
  const { vis, lit, idx } = seeing(g, room);
  if (!vis?.[idx(a.x, a.y)]) return;
  if (chebyshev(a.x, a.y, g.x, g.y) <= 2 && lit[idx(a.x, a.y)]) gs(g).known[a.kind] = true;
}

// What you have seen a kind do, for its page (rule 57): its nature, what it eats, what it fears,
// whom it keeps with, what it goes to when hurt, what it gives.
export function seenDoing(g, room, a, what) {
  if (room !== currentRoom(g)) return;
  const { vis, idx } = seeing(g, room);
  if (!vis?.[idx(a.x, a.y)]) return;
  const seen = (gs(g).seen[a.kind] ??= {});
  seen[what] = true;
}

// ---- what frightens it besides you ----------------------------------------------------------------------
// A kind it fears in sight (part 03 3.11), whatever is hunting it, fire beside it (most kinds), bad
// air in its room (an alarm, part 05): it is afraid, at the least.
function dangers(g, room, a) {
  const R = row(a);
  const s = st(a);
  if (R.neverFlees) return;
  const afraidAtLeast = (from) => {
    const n = nerveOf(g, room, a) + 1;
    if ((s.fear ?? 0) < n) {
      s.fear = n;
      s.fearAt = g.turn;
    }
    s.frightFrom = from ? { x: from.x, y: from.y } : s.frightFrom;
    s.threat = from?.id ?? null;
  };
  for (const b of animalsIn(room)) {
    if (b === a || b.asleep || b.sys?.animals?.below) continue;
    const feared = (R.fears ?? []).includes(b.kind) || (R.fears ?? []).includes('serpent') && KINDS.creatures[b.kind]?.moves?.includes('crawls');
    const hunting = b.sys?.animals?.target === a.id;
    if ((feared || hunting) && chebyshev(a.x, a.y, b.x, b.y) <= 3 && seesAnimal(g, room, a, b)) {
      afraidAtLeast(b);
      seenDoing(g, room, a, 'fears');
      return;
    }
  }
  if (R.fire !== false && room.fire) {
    const { idx } = terrainGrid(room.t);
    for (const [dx, dy] of [[0, 0], ...NEIGHBOURS]) {
      const i = idx(a.x + dx, a.y + dy);
      if (isBurning(room, i)) {
        fright(g, a, C().fear.fright, { x: a.x + dx, y: a.y + dy });
        return;
      }
    }
  }
  // bad air: a gas not the room's own, thick or harmful, on its square, and not one it lives in. It
  // is afraid, with nothing to flee but the air: no point to run from (a stale one kept it cornered
  // for good), so it goes on with its day, and its habitat (life's) takes it out of a spoiled room
  // (review fixes: any wisp kept it afraid)
  if (!R.gasProof && room.gas) {
    const i = terrainGrid(room.t).idx(a.x, a.y);
    if (gasesFoulFor(room).some((gas) => !(R.home ?? []).includes(gas) && touches(room, gas, i))) {
      afraidAtLeast(null);
      s.frightFrom = null;
    }
  }
}

// ---- hunting you, and fleeing --------------------------------------------------------------------------

// How many rooms from its home it will come after you, by its stance.
const REACH = { drive: 0, fight: 0, hunt1: 1, hunt2: 2, huntLevel: 9 };

// Can it strike you from where it is: beside you, and the dark dog only along a row or a column.
const canBite = (g, room, a) => beside(g, room, a, g.x, g.y) && (!row(a).straightBite || a.x === g.x || a.y === g.y);

// It comes for you: in your room, a step toward you or a blow; out of it, after you through the
// rooms it will hunt you in, from where it last noticed you.
function hunt(g, room, a, ev, stance) {
  const s = st(a);
  const R = row(a);
  const here = room === currentRoom(g);
  s.target = null;
  if (here) {
    while (hasStep(s) && !s.struck) {
      useStep(s);
      if (canBite(g, room, a)) {
        s.struck = strikeYou(g, room, a, ev);
        if (R.twoBites && canBite(g, room, a)) strikeYou(g, room, a, ev);
        return;
      }
      if (!toward(g, room, a, g.x, g.y)) return;
    }
    return;
  }
  const reach = REACH[stance] ?? 0;
  const near = roomsNear(g.level, a.home.room, reach, R.size);
  if (!reach || !near.has(g.room) || s.noticed == null || g.depth !== a.depth) return goOn(g, room, a, ev);
  if (hasStep(s)) {
    useStep(s);
    goTo(g, room, a, g.room, g.x, g.y);
  }
}

// What it flees: you, if you are in its room and it has noticed you; else the last fright; else
// the thing it fears.
function threatOf(g, room, a) {
  const s = st(a);
  const threat = s.threat != null ? animalsIn(room).find((b) => b.id === s.threat) : null;
  if (threat) return threat;
  if (room === currentRoom(g) && s.noticed != null) return { x: g.x, y: g.y, you: true };
  return s.frightFrom ?? null;
}

// It flees, to its refuge (part 05 rule 46): away from the threat, out of the room by the far way
// when that is better; panicked, straight away, heedless of the hazards it knows. Cornered, with
// nowhere to go and the threat beside it, it strikes (a shy one once).
function flee(g, room, a, ev, panicked) {
  const s = st(a);
  const from = threatOf(g, room, a);
  s.panicked = panicked;
  if (!from) return goOn(g, room, a, ev);
  if (row(a).rooted) return cornered(g, room, a, ev, from);
  while (hasStep(s)) {
    useStep(s);
    const out = wayOut(g, room, a, from.x, from.y);
    const d0 = chebyshev(a.x, a.y, from.x, from.y);
    if (out && (d0 <= 2 || !awayFrom(g, room, a, from.x, from.y))) {
      if (goTo(g, room, a, room.nb[out]) === 'moved') {
        if (a.room !== room.id) {
          s.fled = (s.fled ?? 0) + (room.id === a.home?.room ? 1 : 0);
          return;
        }
        continue;
      }
    }
    if (!awayFrom(g, room, a, from.x, from.y)) return cornered(g, room, a, ev, from);
  }
}

function cornered(g, room, a, ev, from) {
  const s = st(a);
  const R = row(a);
  if (!from.you || !(R.blow?.much > 0) || !canBite(g, room, a)) return;
  if (R.temper === 'shy' && s.corneredAt != null && g.turn - s.corneredAt < 10) return;
  s.corneredAt = g.turn;
  s.struck = strikeYou(g, room, a, ev);
}

// It keeps a distance from you.
function keepOff(g, room, a, ev) {
  const s = st(a);
  if (room === currentRoom(g) && chebyshev(a.x, a.y, g.x, g.y) < C().keepOff) {
    if (hasStep(s)) {
      useStep(s);
      awayFrom(g, room, a, g.x, g.y);
    }
    return;
  }
  goOn(g, room, a, ev);
}

// It comes to within `near` of you, in your room; with `rooms`, from the rooms within that many of
// its home (a follower), anywhere on the level for one that goes everywhere.
function approach(g, room, a, ev, near, rooms = 0) {
  const s = st(a);
  const R = row(a);
  if (room !== currentRoom(g)) {
    const range = R.everywhere ? 9 : rooms;
    if (!range || g.depth !== a.depth || !roomsNear(g.level, a.home.room, range, R.size).has(g.room)) return goOn(g, room, a, ev);
    if (hasStep(s)) {
      useStep(s);
      goTo(g, room, a, g.room, g.x, g.y);
    }
    return;
  }
  s.near = chebyshev(a.x, a.y, g.x, g.y) <= near;
  while (hasStep(s) && chebyshev(a.x, a.y, g.x, g.y) > near) {
    useStep(s);
    if (!toward(g, room, a, g.x, g.y)) break;
  }
}

// It stands its ground: beside you, a warning, and then a blow.
function stand(g, room, a, ev) {
  const s = st(a);
  if (room === currentRoom(g) && canBite(g, room, a) && row(a).blow?.much > 0) {
    if (s.warned === g.turn - 1 || s.warned === g.turn) s.struck = strikeYou(g, room, a, ev);
    else s.warned = g.turn;
    return;
  }
  s.warned = null;
  if (room === currentRoom(g)) return;
  goOn(g, room, a, ev);
}

// Food lying in its room, which it goes to and eats: yours, if you left it there (rule 27), and a
// meal of it taken in your sight while it is hungry counts toward trust (rule 37).
function food(room) {
  return looseIn(room).find((it) => itemKind(it.key) === 'food') ?? null;
}
function forFood(g, room, a, ev) {
  const s = st(a);
  const it = food(room);
  if (!it) {
    // given nothing, it begs a while, then goes on with its day a while (its meal goes on, and
    // may end empty), then begs again: never for good beside you (review fixes: a starving fox
    // sat by an idle player for thousands of turns, its hunger frozen)
    s.begged = (s.begged ?? 0) + 1;
    if (s.begged > 2 * C().begs) s.begged = 0;
    if (s.begged > C().begs) return goOn(g, room, a, ev);
    return approach(g, room, a, ev, 2);
  }
  s.begged = 0;
  if (chebyshev(a.x, a.y, it.x, it.y) <= 1 || (a.x === it.x && a.y === it.y)) {
    looseIn(room).splice(looseIn(room).indexOf(it), 1);
    a.ate = (a.ate ?? 0) + 1;
    a.eating = true;
    s.ateDay = dayNow(g);
    if (room === currentRoom(g) && seeing(g, room).vis?.[terrainGrid(room.t).idx(a.x, a.y)] && hungerOf(a) >= 1) {
      trustMore(g, a, row(a).favourite === it.key ? 2 : 1);
      s.fedAt = g.turn;
      if (s.wronged != null) s.wronged = null;
    }
    seenDoing(g, room, a, 'eats');
    return;
  }
  if (hasStep(s)) {
    useStep(s);
    toward(g, room, a, it.x, it.y);
  }
}

// ---- a friend (rules 36, 60) -----------------------------------------------------------------------------

// A friend's push toward you is 0: it goes on with its day; a helper keeps within 2 of you in its
// rooms and fights beside you what strikes you; the blue animal keeps near you anywhere on its level.
const FIGHTERS = new Set(['horse', 'blueDog', 'fleshDog', 'ermine', 'blueAnimal']);
function friend(g, room, a, ev) {
  const R = row(a);
  const s = st(a);
  const helper = R.friend === 'help' || R.friend === 'always';
  if (!helper) return goOn(g, room, a, ev);
  // hungry, it eats first, where it is, and comes back to you after
  if (a.doing === 'feeding' && hungerOf(a) >= 1 && !animalsIn(room).some((b) => b !== a && isHostile(b))) return goOn(g, room, a, ev);
  // something that came for you, beside it: it fights it
  if (FIGHTERS.has(a.kind) && room === currentRoom(g)) {
    const foe = animalsIn(room).find((b) => b !== a && isHostile(b) && chebyshev(b.x, b.y, g.x, g.y) <= 2);
    if (foe) {
      s.act = R.act ?? s.act;
      s.actUntil = g.turn;
      if (beside(g, room, a, foe.x, foe.y)) strikeAnimal(g, room, a, foe, ev);
      else if (hasStep(s)) {
        useStep(s);
        toward(g, room, a, foe.x, foe.y);
      }
      return;
    }
  }
  approach(g, room, a, ev, C().keepNear, R.day?.range ?? 1);
}

// ---- its own day ----------------------------------------------------------------------------------------

// Hungry: a hunter goes after its prey, in its room or the next, and eats what it kills (rule 10,
// part 05's food web); a scavenger or an omnivore eats any carcass in its room. Returns whether it
// took its turn.
const isPrey = (a, b) => {
  const P = row(a).prey ?? [];
  if (b === a || b.kind === a.kind || b.sys?.animals?.below || (b.sys?.animals?.hidden && !P.includes(b.kind))) return false;
  if (b.sys?.animals?.group && b.sys.animals.group === a.sys?.animals?.group) return false;
  if (P.includes(b.kind)) return true;
  const size = sizeRank(row(b).size);
  return (P.includes('small') && size <= sizeRank('small')) || (P.includes('medium') && size <= sizeRank('medium') && size < sizeRank(row(a).size) + 1);
};
function carcassIn(room, a) {
  let best = null;
  for (const c of room.corpses ?? []) {
    if (!(c.meat > 0)) continue;
    if (!best || chebyshev(a.x, a.y, c.x, c.y) < chebyshev(a.x, a.y, best.x, best.y)) best = c;
  }
  return best;
}
function hunger(g, room, a, ev) {
  const R = row(a);
  const s = st(a);
  if (hungerOf(a) < 1 || a.ate >= (R.day?.fill ?? 1)) {
    s.target = null;
    return false;
  }
  const eatsDead = ['hunter', 'scavenger', 'omnivore'].includes(R.niche);
  const c = eatsDead ? carcassIn(room, a) : null;
  if (c) {
    if (chebyshev(a.x, a.y, c.x, c.y) <= 1) {
      c.meat = Math.max(0, c.meat - C().helping);
      a.ate = (a.ate ?? 0) + 1;
      a.eating = true;
      s.ateDay = dayNow(g);
      seenDoing(g, room, a, 'eats');
      if (a.ate >= (R.day?.fill ?? 1)) a.doing = 'feeding';
      return true;
    }
    if (hasStep(s)) {
      useStep(s);
      toward(g, room, a, c.x, c.y);
    }
    return true;
  }
  if (!(R.prey ?? []).length) return false;
  const prey = animalsIn(room).filter((b) => isPrey(a, b) && seesAnimal(g, room, a, b));
  if (!prey.length) {
    // the next room, now and then: it goes looking
    if (R.niche === 'hunter' && chance(rng(g), 0.1)) {
      for (const d of DIRS) {
        const n = room.nb[d];
        const next = n != null ? g.level.places[n] : null;
        if (next && animalsIn(next).some((b) => isPrey(a, b)) && canPass(room, d, R.size)) {
          if (hasStep(s)) {
            useStep(s);
            goTo(g, room, a, n);
          }
          return true;
        }
      }
    }
    return false;
  }
  const t = prey.reduce((best, b) => (!best || chebyshev(a.x, a.y, b.x, b.y) < chebyshev(a.x, a.y, best.x, best.y) ? b : best), null);
  s.target = t.id;
  s.act = 'hunting';
  while (hasStep(s)) {
    useStep(s);
    if (beside(g, room, a, t.x, t.y)) {
      strikeAnimal(g, room, a, t, ev);
      return true;
    }
    if (!toward(g, room, a, t.x, t.y)) break;
  }
  return true;
}

// Company (rule 51, part 05's five acts): roaming, now and then it goes to one of its own, or a
// kind it keeps with, and plays, grooms or cuddles a few turns beside it.
function company(g, room, a, ev) {
  const R = row(a);
  const s = st(a);
  if (s.comp && s.comp.until >= g.turn) {
    const m = animalsIn(room).find((b) => b.id === s.comp.with);
    if (!m || m.asleep || isHostile(m)) {
      s.comp = null;
      return false;
    }
    s.companyDay = dayNow(g);
    seenDoing(g, room, a, 'keeps');
    if (chebyshev(a.x, a.y, m.x, m.y) > 1 && hasStep(s)) {
      useStep(s);
      toward(g, room, a, m.x, m.y);
    }
    return true;
  }
  s.comp = null;
  if (a.doing !== 'roaming' || hungerOf(a) >= 1 || !chance(rng(g), C().company)) return false;
  const kin = (b) => (R.plays ?? []).includes(b.kind) || (R.cuddles ?? []).includes(b.kind) || (b.kind === a.kind && R.lives !== 'alone');
  const mate = animalsIn(room).find((b) => b !== a && !b.asleep && !isHostile(b) && kin(b) && chebyshev(a.x, a.y, b.x, b.y) <= C().companyNear);
  if (!mate) return false;
  const how = (R.plays ?? []).includes(mate.kind) || R.temper === 'playful' ? 'playing' : (R.cuddles ?? []).includes(mate.kind) ? (chance(rng(g), 0.5) ? 'cuddling' : 'grooming') : 'grooming';
  const until = g.turn + int(rng(g), ...C().companyTurns);
  s.comp = { with: mate.id, until, how };
  st(mate).comp = { with: a.id, until, how };
  return true;
}

// Its range by day, where its level file gives one (a hare's ring of rooms): roaming, it walks to a
// square of one of them.
function roamRange(g, room, a) {
  const s = st(a);
  if (!a.roam?.length || a.doing !== 'roaming') return false;
  if (!s.goal || s.goal.until < g.turn) {
    const rooms = [a.home.room, ...a.roam].filter((p) => g.level.places[p]);
    const to = g.level.places[pick(rng(g), rooms)];
    const { size } = terrainGrid(to.t);
    const spots = [];
    for (let y = 1; y < size - 1; y++) for (let x = 1; x < size - 1; x++) if (mayStand(g, to, x, y, a)) spots.push([x, y]);
    if (!spots.length) return false;
    const [x, y] = pick(rng(g), spots);
    s.goal = { room: to.id, x, y, until: g.turn + 60 };
  }
  if (!chance(rng(g), row(a).day?.stroll ?? 0.6)) return true;
  const r = goTo(g, room, a, s.goal.room, s.goal.x, s.goal.y);
  if (r !== 'moved') s.goal = null;
  return true;
}

// A body with no day of its own (the phoenix, the circular serpent): it keeps to its place, and
// back to it when it has strayed.
function keepPlace(g, room, a) {
  if (row(a).rooted) return;
  if (room.id !== a.home.room || chebyshev(a.x, a.y, a.home.x, a.home.y) > 1) goTo(g, room, a, a.home.room, a.home.x, a.home.y);
}

// An enemy of its kind in sight in its room (part 03 3.11: the moon's dogs and the crayfish they
// fight for what it holds): it goes at it, unless it is afraid. Returns whether it took its turn.
function feud(g, room, a, ev) {
  const R = row(a);
  // enraged, the nearest it can fight, of any kind (the wave B merge)
  const raging = isEnraged(g, a) ? nearestFoe(g, room, a) : null;
  if (!raging && (!R.enemies?.length || !(R.blow?.much > 0))) return false;
  const foe = raging && raging !== 'you' ? raging : animalsIn(room).find((b) => R.enemies?.includes(b.kind) && !b.sys?.animals?.below && !b.sys?.animals?.knockedOut && seesAnimal(g, room, a, b));
  if (!foe) return false;
  const s = st(a);
  s.act = null;
  if (beside(g, room, a, foe.x, foe.y)) strikeAnimal(g, room, a, foe, ev);
  else if (hasStep(s)) {
    useStep(s);
    toward(g, room, a, foe.x, foe.y);
  }
  seenDoing(g, room, a, 'fights');
  return true;
}

// Going on with its day: what its nature does now; its enemies; its hunger; company; its range;
// its day.
export function goOn(g, room, a, ev) {
  const R = row(a);
  const s = st(a);
  if (NATURES[R.nature]?.day?.(g, room, a, ev)) return;
  if (feud(g, room, a, ev)) return;
  if (hunger(g, room, a, ev)) return;
  if (company(g, room, a, ev)) return;
  if (roamRange(g, room, a)) return;
  if (R.day && lives(g, a)) {
    const was = a.doing;
    // its day goes at its speed too: a slow animal about its day moves every other turn
    if (!a.asleep && a.doing !== 'feeding' && !hasStep(s)) return;
    if (!a.asleep) useStep(s);
    liveDay(g, room, a);
    if (a.eating) {
      s.ateDay = dayNow(g);
      seenDoing(g, room, a, 'eats');
    }
    if (a.asleep && was) s.sleptDay = dayNow(g);
    return;
  }
  keepPlace(g, room, a);
}

// ---- waking -----------------------------------------------------------------------------------------------

// Does a sleeper wake to you this turn (rule 12)? A light sleeper to your step within 2 squares;
// any to you beside it in the light if it sees keenly; never in a deep sleep it is held in.
function wakesTo(g, room, a) {
  if (room !== currentRoom(g)) return false;
  const R = row(a);
  const s = st(a);
  if (s.deepSleep > g.turn || R.sleeper === 'deepest') return false;
  const d = chebyshev(a.x, a.y, g.x, g.y);
  const stepped = gs(g).lastStep?.turn >= g.turn - 1;
  if (R.sleeper === 'light' && d <= 2 && (stepped || R.neverUnwary)) return true;
  return R.sleeper !== 'deep' && d <= 1 && stepped && (R.senses?.hearing ?? 'plain') !== 'none' && chance(rng(g), 0.25);
}

function rouse(g, a) {
  a.asleep = false;
  a.calm = true;
  a.doing = null;
  a.goal = null;
}

// Come to, after a knock-out (rule 62): 1 hp, cowed toward you a day, and the blow was a wrong.
function comeTo(g, a) {
  const s = st(a);
  s.knockedOut = null;
  if (a.body?.conditions) delete a.body.conditions.knockedOut;
  a.hp = Math.max(1, a.hp);
  s.cowed = g.turn + C().cowedFor;
  a.asleep = false;
  a.calm = true;
}

// Content (rule 52): fed, slept, in company and unafraid, today.
function contentNow(g, a) {
  const s = st(a);
  const d = dayNow(g);
  if (['flee', 'panic'].includes(s.stance)) s.afraidDay = d;
  if (s.ateDay === d && s.companyDay === d && s.afraidDay !== d) s.content = d;
}

// ---- the brain ------------------------------------------------------------------------------------------

defineBrain('beast', (g, room, a, ev) => {
  const R = row(a);
  const s = st(a);
  const N = NATURES[R.nature] ?? {};
  s.struck = false;
  a.eating = false;
  settle(g, a);
  // knocked out: helpless until it comes to; stunned: it loses its turn; caught or wedged: held
  if (s.knockedOut) {
    if (g.turn < s.knockedOut) return false;
    comeTo(g, a);
  }
  if (s.stunned >= g.turn) return false;
  if (s.caught) {
    N.caught?.(g, room, a, ev);
    // held in a trap (catchAnimal): it cries now and then, and may break free, its strength against
    // the trap's hold (part 07 rule 68)
    if (typeof s.caught === 'object') {
      if ((g.turn - s.caught.since) % 5 === 0) makeNoise(g, room, a.x, a.y, 3, ev);
      const strength = R.stats?.strength ?? 10;
      if (!s.caught.trap && chance(rng(g), (strength / (strength + (s.caught.hold ?? 10))) * C().breakFree)) s.caught = false;
    }
    return false;
  }
  // held: the crayfish's pinch, a magic weapon's power (the items' hold), lying helpless (the body's
  // stunned, knocked out, fainted, still: its lieDown, the wave B creatures merge)
  if (s.held > g.turn || isHeld(g, a) || a.body?.out) return false;
  // its speed: a step budget a turn (rule 5); spent, every other turn nothing
  s.steps = Math.min(2, (s.steps ?? 0) + (C().speed[R.speed] ?? 1));
  if (lags(g, a)) s.steps = 0;
  if (N.before?.(g, room, a, ev)) return s.struck;
  const alive = !!R.day && lives(g, a);
  if (alive) stirs(g, a);
  if (a.asleep) {
    if (wakesTo(g, room, a)) {
      rouse(g, a);
      notice(g, room, a, ev);
    } else {
      N.asleep?.(g, room, a, ev);
      s.steps = 0;
      return s.struck;
    }
  }
  // you: noticed by its senses, or lost
  const here = room === currentRoom(g);
  if (here && perceives(g, room, a) && !lyingStill(g, a)) notice(g, room, a, ev);
  else if (s.noticed != null && g.turn - (s.seenAt ?? s.noticed) > C().forget) s.noticed = null;
  if (here) learnName(g, room, a);
  dangers(g, room, a);
  // its stance toward you
  let stance = stanceOf(g, room, a);
  if (N.stance) stance = N.stance(g, room, a, stance) ?? stance;
  if (stance && HOSTILE.has(stance) && lyingStill(g, a)) stance = R.niche === 'scavenger' ? 'come' : null;
  // shy of you but not afraid, and you are not in its room: it goes on with its day (and its
  // roaming keeps out of your room: day.js)
  if ((stance === 'flee' || stance === 'keepOff') && !here && !isAfraid(g, room, a)) stance = null;
  s.stance = stance;
  a.calm = !HOSTILE.has(stance);
  if (HOSTILE.has(stance)) {
    a.sawAt = g.turn;
    s.act = null;
  }
  switch (stance) {
    case 'drive':
    case 'fight':
    case 'hunt1':
    case 'hunt2':
    case 'huntLevel':
      hunt(g, room, a, ev, stance);
      break;
    case 'flee':
      flee(g, room, a, ev, false);
      break;
    case 'panic':
      flee(g, room, a, ev, true);
      break;
    case 'keepOff':
      keepOff(g, room, a, ev);
      break;
    case 'watch':
      if (!here) goOn(g, room, a, ev);
      break;
    case 'come':
      approach(g, room, a, ev, 2);
      break;
    case 'forFood':
      forFood(g, room, a, ev);
      break;
    case 'follow':
      approach(g, room, a, ev, 2, R.temper === 'calm' ? 1 : 2);
      break;
    case 'play':
      approach(g, room, a, ev, 1);
      if (s.near) s.comp = { with: 'you', until: g.turn + 1, how: 'playing' };
      break;
    case 'stand':
      stand(g, room, a, ev);
      break;
    case 'friend':
      friend(g, room, a, ev);
      break;
    case 'roll': // the urchin rolled; the mirror cat over its image; the rabbit below
    case 'tend':
    case 'below':
      break;
    default:
      goOn(g, room, a, ev);
  }
  contentNow(g, a);
  // driven from its home three times in a day, it counts itself hunted and finds another (part 05)
  if ((s.fled ?? 0) >= C().drivenMoves) rehome(g, a);
  return s.struck;
});

// You lie still (the fox's lesson, rule 31): to whatever has not seen you move since, you are a
// carcass. The green lion spares you; a hunter that takes only the living passes; scavengers come.
function lyingStill(g, a) {
  const G = gs(g);
  if (!G.still || g.turn - G.stillSince < C().stillTurns) return false;
  const s = st(a);
  if (s.seenAt != null && s.seenAt > G.stillSince) return false;
  return true;
}

// A new home (part 05 rule 27): the nearest room of its level, not yours, with space for it, its
// den the first square it may stand on there.
function rehome(g, a) {
  const s = st(a);
  s.fled = 0;
  const near = [...roomsNear(g.level, a.home.room, 3, row(a).size)].filter((p) => p !== a.home.room && p !== g.room);
  for (const p of near) {
    const r = g.level.places[p];
    if (!r || !roomFor(r, a)) continue;
    const { size } = terrainGrid(r.t);
    for (let y = 1; y < size - 1; y++) {
      for (let x = 1; x < size - 1; x++) {
        if (!mayStand(g, r, x, y, a)) continue;
        a.home = { room: p, x, y };
        s.moved = g.turn;
        return;
      }
    }
  }
  s.stray = true;
}

export { hunt, flee, approach, keepOff, seesSquare };

// Caught (part 03 rule 34; part 07's traps call it through the animals' api): held where it is
// until it breaks free, is freed (`> free` on its page) or is killed. `hold`: the trap's hold. A
// trap of the items' (`trap: true`) is the items' to break free of (its wear, its springing): the
// animal cries in it and does nothing else, and the items let it go (freeCaught).
export function catchAnimal(g, a, hold = 10, { trap = false } = {}) {
  const s = st(a);
  s.caught = { hold, since: g.turn, ...(trap && { trap: true }) };
  a.asleep = false;
  fright(g, a, C().fear.fright, a);
}
export function freeCaught(a) {
  if (a?.sys?.animals?.caught) a.sys.animals.caught = false;
}
