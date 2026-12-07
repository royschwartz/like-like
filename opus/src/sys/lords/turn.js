// A lord's turn, wherever it is (part 06 rules 9 to 14, 35 to 37, 59 to 64, 67): its force fills at
// home and falls abroad; its regard rises from what you do on its level and falls when nothing
// raises it; it wakes at its depth; hungry, drawn by your love, awake or roused it teleports, its
// sign dim two turns where it will stand and `fading` the turn before it goes; it gives and takes;
// roused, it fights, follows you and, in the domain, calls the others. The lords' clocks run on
// every level (rule 67), on the game's own turns.
//
// Where a lord can be: at home (its temple), coming (its dim sign on the squares it will fill),
// abroad at a place of its kind, or fading. It moves within a room only as its row says (the Guide
// walks; the Lantern and the Shell never move), and between rooms and levels only by jumping.

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { float } from '../../rng.js';
import { terrainGrid } from '../../grid.js';
import { chebyshev, NEIGHBOURS } from '../../path.js';
import { on, emit } from '../../core/hooks.js';
import { rngOf } from '../../core/state.js';
import { say, canSay } from '../../core/log.js';
import { currentRoom, noise, DIRS, nearestFree } from '../../core/world.js';
import { frighten, hasCondition, isNarcissistic } from '../body/api.js';
import { heldLight, itemRow, trapAt, wearStep } from '../items/api.js';
import { animalsOf, kindOf as animalKind, alarm } from '../animals/api.js';
import { roomsHearing } from '../environment/api.js';
import {
  row, roomOf, inDomain, living, squaresOf, distTo, here, inYourRoom, callOf, atHome, openFor, placesIn, placeNearYou,
  lordAt, fills,
} from './state.js';
import {
  helplessWhy, isHelpless, isHeld, inItsLight, giveDose, takeLove, lordStrikes, rouse, sleep, sated, drain,
} from './fight.js';

const C = () => CONFIG.lords;
const T = () => TEXT.lords;
const rng = (g) => rngOf(g, 'lords');
const sayIf = (g, text, kind = 'plain') => (canSay(g, text) ? say(g, text, kind) : null);
// A noise a lord makes itself: no lord's regard rises from it (rule 9).
let lordsOwn = false;
function lordNoise(g, room, x, y, loud, ev) {
  lordsOwn = true;
  try {
    noise(g, { room: room.id, x, y, loud }, ev);
  } finally {
    lordsOwn = false;
  }
}

// ---- regard and depth (rules 9 to 11, 64) ---------------------------------------------------------

// Regard rises only while you are on the lord's level; nothing of yours raises it while you are
// unnoticed (the Guide's touch).
export function raise(g, L, n, { yours = true } = {}) {
  if (L.dead || n <= 0 || !here(g, L) || L.coming) return;
  if (yours && g.body && hasCondition(g, g, 'unnoticed')) return;
  L.regard += n;
  L.raisedAt = g.turn;
}

// The love a lord feels on you: none while you are unnoticed (the dead face, part 02; the wave B
// merge).
const felt = (g) => (g.body && hasCondition(g, g, 'unnoticed') ? 0 : g.love);

// Its depth of sleep now: its kind's, twice after a meal, half after a fight; three quarters while
// you are on its level or carry 10 love in a room joined to its; half with 40 love on its level.
export function depthNow(g, L) {
  const R = row(L);
  if (R.depth == null) return Infinity;
  let d = R.depth;
  if ((L.deepUntil ?? -1) > g.turn) d *= 2;
  if ((L.halfUntil ?? -1) > g.turn) d *= C().depth.half;
  let f = 1;
  const D = C().depth;
  if (here(g, L)) {
    f = Math.min(f, D.onLevel);
    if (felt(g) >= D.narcissistic) f = Math.min(f, D.half);
    const room = currentRoom(g);
    const joined = L.room === g.room || DIRS.some((dir) => room.nb[dir] === L.room);
    if (joined && felt(g) >= D.felt) f = Math.min(f, D.joined);
  }
  if ((L.toldUntil ?? -1) > g.turn) f = Math.min(f, D.onLevel);
  return d * f;
}

export function wake(g, L, ev) {
  if (!L.asleep || L.dead) return;
  L.asleep = false;
  L.wokeAt = g.turn;
  if (inYourRoom(g, L)) {
    sayIf(g, T().log.wakes(callOf(L)), 'slot');
    frighten(g, C().fright.wakes, `lord:${L.kind}`);
  }
}

// Your step: in the room where a lord stands, its regard rises (on villi no step is felt; in the
// Lantern's low glow it counts double); each loud thing you wear counts too.
on('stepped', (g, room, x, y) => {
  for (const L of living(g)) {
    if (!here(g, L) || L.room !== room.id || L.coming || !L.asleep) continue;
    const M = row(L).minds;
    if (!M.steps) continue;
    const t = room.t[y * terrainGrid(room.t).size + x];
    if (t === 'villi') continue;
    let n = M.glow && distTo(L, x, y) <= 1 ? C().regard.glowStep : C().regard.step;
    n += g.items.filter((it) => it.at === 'worn' && itemRow(it.key)?.loud).length * C().regard.loudWorn;
    raise(g, L, n);
  }
});

// A sound it hears (part 01's reaches): soft 1, loud 5, great 10; never its own or another lord's.
on('heard', (g, sound) => {
  if (lordsOwn) return;
  const N = CONFIG.environment.noise;
  const n = sound.loud >= N.great ? C().regard.heard.great : sound.loud >= N.loud ? C().regard.heard.loud : sound.loud >= N.soft ? C().regard.heard.soft : 0;
  if (!n) return;
  const listening = living(g).filter((L) => here(g, L) && !L.coming && row(L).minds.sound);
  if (!listening.length) return;
  const rooms = roomsHearing(g, sound);
  for (const L of listening) if (rooms.includes(L.room)) raise(g, L, n);
});

// ---- force and jumps (rules 35, 59 to 63) ----------------------------------------------------------

// What a jump costs: 1, and 1 more for every level it rises; home is free.
export function jumpCost(L, to) {
  if (to.depth === L.home.depth && to.room === L.home.room) return 0;
  return 1 + Math.max(0, L.depth - to.depth);
}
// Can it go there: its reach, and never arriving with less than 4 (unless called or roused).
export function canGo(L, to, { pressed = false } = {}) {
  const R = row(L);
  if (to.depth < R.reach) return false;
  const left = L.force - jumpCost(L, to);
  return pressed ? left >= 0 : left >= C().force.arriveWith;
}

// It goes: from your sight, `fading` a turn first; elsewhere at once.
export function leave(g, L, to, ev) {
  if (L.dead || isHeld(g, L)) return false;
  if (inYourRoom(g, L) && !L.fading) {
    L.fading = { to };
    return true;
  }
  jump(g, L, to, ev);
  return true;
}
// The jump itself: home at once, for nothing; elsewhere it pays, and on your level its sign stands
// dim two turns first (animals there run).
export function jump(g, L, to, ev) {
  const home = to === 'home' || (to.depth === L.home.depth && to.room === L.home.room);
  if (inYourRoom(g, L) && canSay(g, T().log.goes(callOf(L)))) say(g, T().log.goes(callOf(L)), 'slot');
  if (home) return arriveHome(g, L);
  L.force = Math.max(0, L.force - jumpCost(L, to));
  // a lord coming onto a level: magic's vertical gaze hears it (part 02 rule 26.2)
  emit('lords.coming', g, { lord: L, depth: to.depth, place: to.room, turns: to.depth === g.depth ? C().coming : 0 }, ev);
  if (to.depth === g.depth) {
    L.coming = { depth: to.depth, room: to.room, x: to.x, y: to.y, at: g.turn + C().coming, roused: !!to.roused };
    alarm(g, g.level.places[to.room], to.x, to.y, ev);
    return;
  }
  place(L, to);
  L.asleep = false;
  if (to.roused) L.roused = true;
}
function place(L, at) {
  L.depth = at.depth;
  L.room = at.room;
  L.x = at.x;
  L.y = at.y;
}
// Home: in its temple, asleep until its force is full (longer if it has fed); a fight over, at half
// its depth for two days.
function arriveHome(g, L) {
  place(L, L.home);
  // you standing where its home is (the Shell's is the square before the great door): it comes
  // home all the same, and you are put on the nearest square free of it. Claude's.
  if (g.depth === L.depth && g.room === L.room && fills(L, g.x, g.y)) {
    const to = nearestFree(g, currentRoom(g), g.x, g.y, null);
    if (to) [g.x, g.y] = to;
  }
  L.coming = null;
  L.fading = null;
  if (L.roused) L.halfUntil = g.turn + C().depth.afterRoused;
  L.roused = false;
  L.restUntil = null;
  if (row(L).depth != null) {
    L.asleep = true;
    L.regard = 0;
  }
}
export const goHome = (g, L, ev) => (atHome(L) && !L.coming ? false : leave(g, L, 'home', ev));
on('lords.goHome', (g, L, ev) => goHome(g, L, ev));

// It appears where its sign stood dim: awake, or roused if it came roused; if the place was taken
// meanwhile, the nearest other place of its kind, or another turn's wait.
function appear(g, L, ev) {
  const c = L.coming;
  const room = g.levels[c.depth].places[c.room];
  let at = openFor(g, L, room, c.x, c.y) ? { depth: c.depth, room: c.room, x: c.x, y: c.y } : null;
  if (!at && c.depth === g.depth) at = placeNearYou(g, L, { any: c.roused });
  if (!at) {
    if (g.turn - c.at > 5) {
      L.coming = null;
      return arriveHome(g, L);
    }
    return;
  }
  L.coming = null;
  place(L, at);
  L.asleep = false;
  if (c.roused) L.roused = true;
  if (row(L).round) L.restUntil = g.turn + C().guideRests;
  L.wokeAt = g.turn;
  bindIfTrapped(g, L, ev);
  if (inYourRoom(g, L)) {
    sayIf(g, T().log.appears(callOf(L)), 'slot');
    frighten(g, C().fright.appears, `lord:${L.kind}`);
  }
  // abroad, the room is spoiled for animals two days (part 05 rule 27 reads g.lords)
}

// Its force: in its own temple it fills a point every 25 turns; abroad, below the domain, it falls
// a point in its row's `falls` turns; at none, home.
function forceClock(g, L, ev) {
  const R = row(L);
  if (atHome(L) && !L.coming) {
    if (L.force < R.force && g.turn - (L.forceAt ?? 0) >= C().force.fillEvery) {
      L.force++;
      L.forceAt = g.turn;
    } else if (L.force >= R.force) L.forceAt = g.turn;
    return;
  }
  L.forceAt ??= g.turn;
  if (!inDomain(L.depth) && g.turn - L.forceAt >= R.falls) {
    L.force = Math.max(0, L.force - 1);
    L.forceAt = g.turn;
  }
  if (L.force <= 0 && !L.coming) goHome(g, L, ev);
}

// ---- where it goes (rules 12, 36, 60, 62) -----------------------------------------------------------

// Come to you on your level, at the nearest place of its kind (rule 60). True if it set out.
export function comeToYou(g, L, ev, { roused = false, pressed = false } = {}) {
  if (L.dead || L.coming || L.fading || isHeld(g, L)) return false;
  if (g.level.places[g.room]?.kind === 'throneRoom') return false;
  const at = placeNearYou(g, L, { any: roused });
  if (!at || !canGo(L, at, { pressed: pressed || roused })) return false;
  if (inYourRoom(g, L)) return false;
  L.asleep = false;
  jump(g, L, { ...at, roused }, ev);
  return true;
}

// Hungry, it goes out once its force is full (rule 36): to you if your level is within its reach
// and a place of its kind is near you; else it feeds where you are not, at once (rule 67): the
// Shell on the dead, any other on the animals holding the most love within its reach.
function feed(g, L, ev) {
  const R = row(L);
  if (R.fill == null && !R.eats) return false;
  if (g.depth >= R.reach && comeToYou(g, L, ev)) return true;
  if (R.eats) return eatAbroad(g, L, ev);
  let got = 0;
  for (let d = R.reach; d <= 12 && L.fed < R.fill; d++) {
    if (d === g.depth) continue;
    const prey = animalsOf(g.levels[d]).filter((a) => !a.empty && a.hp > 0).sort((a, b) => (C().animalHolds[animalKind(b)?.size] ?? 0) - (C().animalHolds[animalKind(a)?.size] ?? 0));
    for (const a of prey) {
      if (L.fed >= R.fill) break;
      got += drain(g, L, a, R.fill - L.fed, ev);
    }
  }
  if (!sated(g, L, ev)) L.hungryAt = g.turn + C().coming * 100;
  return got > 0;
}

// The dead it eats (the Shell): corpses not yet eaten hollow, and meat lying.
export function deadIn(room) {
  const out = (room?.corpses ?? []).filter((c) => !c.bones && !c.eatenBy).map((c) => ({ corpse: c, x: c.x, y: c.y }));
  for (const it of room?.loose ?? []) if (it.key === 'meat') out.push({ meat: it, x: it.x, y: it.y });
  return out;
}
// It eats one of the dead (10 turns, helpless: rule 26): the corpse is hollow after, meat gone.
function startEating(g, L, dead) {
  L.helpless.eating = g.turn + C().eatTurns;
  L.eating = dead;
  if (inYourRoom(g, L)) sayIf(g, T().log.eats(callOf(L)));
}
function doneEating(g, L, ev, room = roomOf(g, L)) {
  const d = L.eating;
  L.eating = null;
  if (!d) return;
  if (d.corpse) {
    d.corpse.bones = true;
    d.corpse.meat = 0;
    d.corpse.eatenBy = L.id;
  }
  if (d.meat && room) room.loose.splice(room.loose.indexOf(d.meat), 1);
  L.fed += 2;
  // eaten, it lies as if dead again among what is left, unless something keeps it awake
  if (!sated(g, L, ev) && atHome(L) && L.regard < depthNow(g, L)) sleep(g, L);
}
// The Shell, hungry, on the dead within its reach that you are not beside: eaten at once.
function eatAbroad(g, L, ev) {
  const R = row(L);
  for (let d = R.reach; d <= 12 && L.fed < R.fill; d++) {
    if (d === g.depth) continue;
    for (const room of g.levels[d].rooms) {
      if (room.kind === 'throneRoom') continue;
      for (const dead of deadIn(room)) {
        if (L.fed >= R.fill) break;
        L.eating = dead;
        doneEating(g, L, ev, room);
      }
    }
  }
  if (L.fed < R.fill) L.hungryAt = g.turn + 250;
  return true;
}

// The Guide's round (its record, spec/opus-levels.md 3.13): with its force full it goes to the
// crossing of the level you are on, the first time you are on that level, if it is within its reach
// and above the domain; it rests there 100 turns with its goods out, then goes on to your level if
// you have gone on to one it has not rested on, else home.
function crossingOf(g, depth) {
  const level = g.levels[depth];
  const pinned = level.rooms.find((r) => (r.sys?.lords?.places ?? []).some((p) => p.kind === 'impersonalGuide'));
  if (pinned) return pinned;
  const at = C().crossings[depth];
  return at == null ? null : level.places[at] ?? null;
}
function crossingSpot(g, L, depth) {
  const room = crossingOf(g, depth);
  if (!room) return null;
  const you = depth === g.depth && room.id === g.room;
  for (const [x, y] of placesIn(g, L, room)) {
    if (!openFor(g, L, room, x, y)) continue;
    if (you && distTo(L, g.x, g.y, { x, y }) < C().apart) continue;
    return { depth, room: room.id, x, y };
  }
  return null;
}
function round(g, L, ev) {
  if (L.noRound || (L.staysUntil ?? -1) > g.turn) return;
  const R = row(L);
  const visited = (L.visited ??= {});
  // a level it has not yet rested on, within its reach and above the domain: yours
  const due = g.depth >= R.reach && g.depth < 11 && !visited[g.depth];
  const go = () => {
    const to = crossingSpot(g, L, g.depth);
    if (!to || !canGo(L, to)) return false;
    visited[g.depth] = true;
    jump(g, L, to, ev);
    return true;
  };
  if (atHome(L)) {
    if (L.force >= R.force && due) go();
    return;
  }
  if ((L.restUntil ?? Infinity) > g.turn) return;
  if (due && go()) return;
  goHome(g, L, ev);
}

// ---- helpless: bound (the Guide in a jaw trap at a crossing) ---------------------------------------

function bindIfTrapped(g, L, ev) {
  const room = roomOf(g, L);
  for (const [x, y] of squaresOf(L)) {
    const t = trapAt(room, x, y);
    const tr = t && itemRow(t.key)?.trap;
    if (!t?.armed || t.sprung || !tr?.takes?.includes('medium')) continue;
    t.sprung = true;
    t.holding = L.id;
    L.helpless.bound = { x, y, tryAt: g.turn + C().trapTry.every };
    if (inYourRoom(g, L)) sayIf(g, T().log.bound(callOf(L)));
    return true;
  }
  return false;
}
function boundTry(g, L) {
  const b = L.helpless.bound;
  if (!b || g.turn < b.tryAt) return;
  b.tryAt = g.turn + C().trapTry.every;
  if (float(rng(g)) >= C().trapTry.breaks) return;
  const room = roomOf(g, L);
  const t = room ? trapAt(room, b.x, b.y) : null;
  if (t) {
    t.holding = null;
    wearStep(null, t, 1, true);
  }
  L.helpless.bound = null;
  if (inYourRoom(g, L)) sayIf(g, T().log.free(callOf(L)));
}

// ---- each turn -------------------------------------------------------------------------------------

// What each kind gives and takes, awake or roused, while you are near (rules 2, 14, 15).
const GIVES = {
  awareLantern(g, L, ev) {
    if (!inItsLight(g, L)) return;
    giveDose(g, L, ev);
    const R = row(L);
    const narrowed = g.turn - (L.tookAt ?? L.wokeAt ?? g.turn) >= R.takes.narrowsAfter;
    const every = narrowed ? R.takes.narrowed : R.takes.every;
    if ((g.turn - (L.wokeAt ?? 0)) % every === 0) takeLove(g, L, R.takes.much, ev, { pull: R.pull });
    // while its light is on you, every sleeping lord on its level gains a point of regard a turn
    for (const o of living(g)) if (o !== L && o.asleep && o.depth === L.depth) raise(g, o, 1, { yours: false });
  },
  namelessShell(g, L, ev) {
    if (!inYourRoom(g, L) || distTo(L, g.x, g.y) > row(L).near) return;
    giveDose(g, L, ev);
  },
  impersonalGuide() {},
  // the eight not in this game: near you in its room, its dose and its pull
  any(g, L, ev) {
    if (!inYourRoom(g, L)) return;
    giveDose(g, L, ev);
    const R = row(L);
    if (R.takes && (g.turn - (L.wokeAt ?? 0)) % R.takes.every === 0) takeLove(g, L, R.takes.much, ev, { pull: R.pull, sure: R.pull == null });
  },
};
const gives = (L) => GIVES[L.kind] ?? GIVES.any;

// The Guide walks a square toward you, roused (it walks on one square, wades and swims).
function walkToward(g, L) {
  if (row(L).moves === 'never' || !inYourRoom(g, L) || distTo(L, g.x, g.y) <= 1) return;
  const room = roomOf(g, L);
  let best = null;
  for (const [dx, dy] of NEIGHBOURS) {
    const at = { x: L.x + dx, y: L.y + dy };
    if (!openFor(g, L, room, at.x, at.y)) continue;
    const d = distTo(L, g.x, g.y, at);
    if (!best || d < best.d) best = { ...at, d };
  }
  if (best && best.d < distTo(L, g.x, g.y)) {
    L.x = best.x;
    L.y = best.y;
  }
}

// The call (rule 23): a roused lord in the domain calls once, a great noise; every other lord of the
// game in the domain wakes roused and comes to it, but one whose colour and its own undo each other.
function call(g, L, ev) {
  if (L.called || !inDomain(L.depth)) return;
  L.called = true;
  const room = roomOf(g, L);
  if (here(g, L) && room) lordNoise(g, room, L.x, L.y, CONFIG.environment.noise.great, ev);
  const R = row(L);
  for (const o of living(g)) {
    if (o === L || !inDomain(o.depth)) continue;
    const Ro = row(o);
    if (Ro.bane === R.color || R.bane === Ro.color) continue;
    o.regard += C().regard.called;
    rouse(g, o, ev);
    if (here(g, o) && o.room === g.room) continue;
    comeToYou(g, o, ev, { roused: true, pressed: true });
  }
}

function asleepTurn(g, L, ev) {
  const R = row(L);
  // the Shell wakes to eat a death in its room (its record)
  if (R.eats) {
    const dead = deadIn(roomOf(g, L));
    if (dead.length) {
      L.asleep = false;
      L.wokeAt = g.turn;
      return startEating(g, L, dead[0]);
    }
  }
  if (L.regard >= depthNow(g, L)) return wake(g, L, ev);
  const full = L.force >= R.force;
  if (full && g.turn >= L.hungryAt) return feed(g, L, ev);
  // drawn by your love (rule 36): 40 or more on a level within its reach, within a day
  if (full && isNarcissistic(g) && felt(g) > 0 && g.depth >= R.reach && float(rng(g)) < 1 / 125) comeToYou(g, L, ev);
}

function awakeTurn(g, L, ev) {
  const R = row(L);
  if (L.eating && (L.helpless.eating ?? 0) <= g.turn) doneEating(g, L, ev);
  if (isHelpless(g, L)) return;
  if (R.eats) {
    const dead = deadIn(roomOf(g, L));
    if (dead.length && !L.eating) return startEating(g, L, dead[0]);
  }
  if (R.round) round(g, L, ev);
  if (L.coming || L.fading || L.dead) return;
  gives(L)(g, L, ev);
  if (L.dead || g.over) return;
  if (!atHome(L)) return;
  // at home and awake: it comes to you if it can (rule 14); with you gone and nothing to mind, it
  // sleeps again
  if (here(g, L) && L.room !== g.room && !R.round && !L.eating) comeToYou(g, L, ev);
  if (!here(g, L) && L.regard <= 0 && !R.round && !L.eating) sleep(g, L);
}

function rousedTurn(g, L, ev) {
  if (isHelpless(g, L)) return;
  call(g, L, ev);
  if (!here(g, L) || L.room !== g.room) {
    if (comeToYou(g, L, ev, { roused: true, pressed: true })) return;
    if (L.force <= 0) return goHome(g, L, ev);
    // at home with you out of its reach two days, the fight is over: it sleeps at half its depth
    L.lostAt ??= g.turn;
    if (atHome(L) && g.turn - L.lostAt >= C().depth.afterRoused) {
      L.lostAt = null;
      L.halfUntil = g.turn + C().depth.afterRoused;
      L.roused = false;
      sleep(g, L);
    }
    return;
  }
  L.lostAt = null;
  walkToward(g, L);
  lordStrikes(g, L, ev);
  if (L.dead || g.over) return;
  gives(L)(g, L, ev);
}

function lordTurn(g, L, ev) {
  forceClock(g, L, ev);
  if (L.coming) {
    if (g.turn >= L.coming.at) appear(g, L, ev);
    return;
  }
  if (L.fading) {
    const to = L.fading.to;
    L.fading = null;
    return jump(g, L, to, ev);
  }
  if (L.helpless.bound) boundTry(g, L);
  // regard falls a point every 5 turns when nothing raises it
  if (L.regard > 0 && g.turn - L.raisedAt >= C().regard.falls && (g.turn - L.raisedAt) % C().regard.falls === 0) L.regard--;
  // what you carry into its room, each turn: a light it minds, each full 20 love
  if (inYourRoom(g, L) && L.asleep) {
    const M = row(L).minds;
    if (M.light && heldLight(g)?.lit) raise(g, L, C().regard.light);
    raise(g, L, Math.floor(felt(g) / C().regard.loveEach));
  }
  if (L.asleep) asleepTurn(g, L, ev);
  else if (L.roused) rousedTurn(g, L, ev);
  else awakeTurn(g, L, ev);
}

// Every lord of the game, every turn, wherever it is (ARCHITECTURE.md 2.4: turn.lords).
on('turn.lords', (g, ev) => {
  for (const L of g.lords ?? []) {
    if (L.dead || g.over) continue;
    lordTurn(g, L, ev);
  }
});

// ---- you arriving (rules 62, 64) ---------------------------------------------------------------------

// You set foot on level 11 or 12: every lord of the game that is away goes home at once, for nothing.
// A roused lord follows you up or down at its cost; a waking after a death ends every fight.
on('enterLevel', (g, level, how, ev) => {
  if (!g.lords) return;
  if (how === 'wake') {
    for (const L of living(g)) if (L.roused) goHome(g, L, ev);
    return;
  }
  if (inDomain(level.depth)) for (const L of living(g)) if (!atHome(L) && !isHeld(g, L)) jump(g, L, 'home', ev);
});
// You come into another room: an awake lord abroad follows to a place of its kind in your room or
// one joined to it, for 1 force (the Guide rests where it is); a roused one follows in its own turn.
on('enterRoom', (g, room, from, ev) => {
  for (const L of living(g)) {
    if (L.asleep || L.roused || L.coming || !here(g, L) || atHome(L) || row(L).round) continue;
    if (L.room === room.nb[from]) comeToYou(g, L, ev, { pressed: true });
  }
});

// Does a living lord sleep on a level (its home is there)? Daily life asks (`life.barren`).
export const sleepsOn = (g, depth) => living(g).some((L) => L.home.depth === depth);
