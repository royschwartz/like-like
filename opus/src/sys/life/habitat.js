// Habitats, and the homes that are spoiled (part 05 rules 26 to 29). Each room of the level you are
// on has a state, read from what the environment puts in it (water, gas, fire, ash), what lies in it
// (rot, a hornets' nest), who is in it (crowding) and where the lords are:
//
//   flooded   water on more than half its open squares (or on an animal's den square)
//   gassed    any gas in the room
//   burning   fire on any square
//   burnt     more than half its open ground is ash
//   fouled    a hornets' nest in it, or more than 8 helpings of rot
//   haunted   a lord in it or the next room (g.lords, wave B)
//   crowded   its residents over the room's points
//
// When a room comes to a state it was not in at the last beat, `life.disrupted` is emitted, `(g,
// room, cause, ev)`: what creatures (wave B) hang an animal's alarm or flight on. A home is spoiled
// for an animal when its room is in a state its kind is not spared (its row's `spared`, a list of
// these words; swimmers are spared a flood). Flood, gas, fire and a lord are alarms, judged on the
// beat; eaten out (two days at its lowest vigour) and crowded (a whole day over) are slow, judged on
// the day. A spoiled animal is asked of the `life.spoiled` hook, `(g, animal, room, cause, ev) =>
// true` if a creature's brain takes it over; else it goes (rule 29): to the nearest fit room on its
// level within three passages, then any fit room, which is its home from then; with none, by the
// stairs to the next level, where it waits as a stray until you come (never a way you took in the
// last 50 turns, never the only one of its kind); else it stays, a stray. A fit room: one its kind
// can live its day in (its home stock), with space, and not spoiled for it.

import { CONFIG } from '../../config.js';
import { terrainGrid } from '../../grid.js';
import { ask, emit, on } from '../../core/hooks.js';
import { terrainKind, ringSide, DIRS, nearestFree } from '../../core/world.js';
import { animalsOf, animalsIn, rowOf, roomFor, roomPoints, roomsNear, wayTo, movesOf } from '../animals/api.js';
import { job } from './clock.js';
import { stockAt } from './stocks.js';
import { gasesFoulFor } from '../environment/api.js';

const S = () => CONFIG.life.spoiled;
const WATER = new Set(['shallowWater', 'deepWater', 'foulWater', 'runningWater', 'strongWater', 'hotWater', 'burningWater']);
const roomLife = (room) => (room.sys.life ??= {});

// The open squares of a room: what a body could stand or wade in.
const openSquares = (room) => room.t.map((t, i) => i).filter((i) => terrainKind(room.t[i]).walk || WATER.has(room.t[i]));

// Helpings of rot lying in a room: rotten meat, four to a meal.
function rotIn(room) {
  const S2 = CONFIG.life.spoil.meat;
  return (room.corpses ?? []).filter((c) => !c.bones && (c.age ?? 0) >= S2.rotten).reduce((n, c) => n + c.meat * 4, 0);
}

// Is a lord in this room or the next (part 05 rule 27: haunted)?
function lordNear(g, room) {
  const near = new Set([room.id, ...DIRS.map((d) => room.nb[d]).filter((n) => n != null)]);
  return (g.lords ?? []).some((l) => l && l.depth === room.depth && near.has(l.room) && (l.hp ?? 1) > 0);
}

// How the room's water stood when it was first played: a pool is a pool, not a flood.
function baseWater(room) {
  const L = roomLife(room);
  if (!L.base) {
    const squares = room.t.map((t, i) => (WATER.has(t) ? i : -1)).filter((i) => i >= 0);
    L.base = { level: room.water?.level ?? 0, wet: squares.length, squares };
  }
  return L.base;
}

// The state of a room now: { flooded, gassed, burning, burnt, fouled, haunted, crowded }. Flooded:
// its water risen two levels, or on more than half the ground that was dry.
export function habitatOf(g, room) {
  const open = openSquares(room);
  const base = baseWater(room);
  const wet = open.filter((i) => WATER.has(room.t[i])).length;
  const ash = open.filter((i) => room.t[i] === 'ash').length;
  const dry = open.length - base.wet;
  return {
    flooded: (room.water?.level ?? 0) - base.level >= 2 || (dry > 0 && (wet - base.wet) * 2 > dry),
    // a gas not the room's own, thick or harmful (review fixes: any wisp, the room's own too)
    gassed: gasesFoulFor(room).length > 0,
    burning: Object.values(room.fire ?? {}).some((n) => n > 0),
    burnt: open.length > 0 && ash * 2 > open.length,
    fouled: Object.values(room.fx ?? {}).some((fx) => fx.kind === 'nest') || rotIn(room) > S().rot,
    haunted: lordNear(g, room),
    crowded: roomPoints(room) > CONFIG.animals.roomPoints,
  };
}
const ALARMS = ['flooded', 'gassed', 'burning', 'haunted'];
const SLOW = ['burnt', 'fouled', 'crowded'];

// What spoils a room for an animal's kind, of the causes in `which`, or null.
export function spoiledFor(g, room, a, which = [...ALARMS, ...SLOW]) {
  const row = rowOf(a);
  const spared = new Set(row.spared ?? []);
  if (movesOf(a).includes('swims')) spared.add('flooded');
  const h = habitatOf(g, room);
  // a den come under water is flooded for it, whatever the rest of the room
  const den = a.home?.room === room.id ? terrainGrid(room.t).idx(a.home.x, a.home.y) : -1;
  if (den >= 0 && WATER.has(room.t[den]) && !baseWater(room).squares.includes(den) && !spared.has('flooded')) h.flooded = true;
  // a gas its kind lives in (the circular serpent's fume) does not drive it out
  if (h.gassed && gasesFoulFor(room).every((gas) => (row.home ?? []).includes(gas))) h.gassed = false;
  return which.find((c) => h[c] && !spared.has(c)) ?? null;
}

// Can an animal live its day in this room: its home stock there (or no need of one), space for it,
// and nothing spoiling it?
export function fitHome(g, room, a) {
  const day = rowOf(a).day;
  if (!room) return false;
  if (day?.homeStock && !stockAt(room, day.homeStock)) return false;
  if (day?.home && room.kind !== day.home) return false;
  if (room.id !== a.room && !roomFor(room, a)) return false;
  return !spoiledFor(g, room, a);
}

// ---- judging --------------------------------------------------------------------------------------

// Each beat: the rooms' states, with `life.disrupted` for each that has come; the alarms for the
// animals in them. Each day: the slow causes, for the animals at home.
job('habitat', (g, level, turns, ev) => {
  for (const room of level.rooms) {
    const L = roomLife(room);
    const now = habitatOf(g, room);
    const was = L.habitat ?? {};
    for (const [cause, on2] of Object.entries(now)) if (on2 && !was[cause]) emit('life.disrupted', g, room, cause, ev);
    L.habitat = now;
  }
  for (const a of animalsOf(level)) {
    const room = level.places[a.room];
    if (!room) continue;
    const cause = spoiledFor(g, room, a, ALARMS);
    if (!cause) continue;
    // away from home, it goes home; at home, its home is spoiled
    if (a.home?.room !== room.id && !ask('life.spoiled', g, a, room, cause, ev).some(Boolean)) {
      if (a.calm && !a.asleep) Object.assign(a, { doing: 'homing', goal: null, homingSince: a.age ?? 0 });
      continue;
    }
    if (a.home?.room === room.id) spoil(g, level, room, a, cause, ev);
  }
}, { every: 'beat', order: 80 });

job('homes', (g, level, turns, ev) => {
  for (const a of animalsOf(level)) {
    const room = level.places[a.room];
    if (!room || !rowOf(a).day) continue;
    const L = (a.sys.life ??= {});
    // eaten out: at its lowest vigour for two days
    const lowest = (a.vigour ?? 0) <= -(rowOf(a).day.steps ?? 2);
    L.lowDays = lowest ? (L.lowDays ?? 0) + 1 : 0;
    L.crowdedDays = habitatOf(g, room).crowded ? (L.crowdedDays ?? 0) + 1 : 0;
    if (a.home?.room !== room.id) continue;
    const cause = L.lowDays >= S().eatenOut ? 'eatenOut' : L.crowdedDays >= S().crowded ? 'crowded' : spoiledFor(g, room, a, SLOW);
    if (cause) spoil(g, level, room, a, cause, ev, { slow: true });
  }
}, { every: 'day', order: 85 });

// An animal's home spoiled: the creatures' brain may take it; else it goes.
function spoil(g, level, room, a, cause, ev, { slow = false } = {}) {
  if (ask('life.spoiled', g, a, room, cause, ev).some(Boolean)) return;
  // what is rooted cannot go: it stays, home or not (review fixes)
  if (rowOf(a).rooted) return;
  const L = (a.sys.life ??= {});
  const to = fitRoom(g, level, room, a);
  if (to) return rehome(g, to, a, cause, room, !slow);
  // slow causes move it only where there is somewhere better on its level (Claude's: a starving
  // toad with nowhere else to go stays at its worms)
  if (slow) return;
  if (!S().staysOnLevel?.includes(a.kind) && leaveLevel(g, level, room, a, ev)) return;
  L.stray = true;
  L.left = { room: room.id, cause };
}

// The nearest fit room: within three passages, then any (rule 29, steps 1 and 2).
function fitRoom(g, level, from, a) {
  const size = rowOf(a).size;
  const near = roomsNear(level, from.id, S().near, size);
  const order = (ids) => [...ids].map((id) => level.places[id]).filter((r) => r && r !== from && fitHome(g, r, a));
  const reach = (r) => wayTo(level, from.id, r.id, size) != null;
  return order(near).find(reach) ?? order(level.rooms.map((r) => r.id)).find(reach) ?? null;
}

// Its home is now a fit room: where it will sleep, the free square nearest the room's middle. It goes
// there by its day (homing), woken by an alarm if it slept.
function rehome(g, room, a, cause, from, alarm = false) {
  const spot = nearestFree(g, room, 3, 3, a) ?? [3, 3];
  a.home = { room: room.id, x: spot[0], y: spot[1] };
  const L = (a.sys.life ??= {});
  L.left = { room: from.id, cause };
  L.stray = false;
  // an alarm wakes a sleeper, calm, and it goes; one awake and against you is not turned from you
  if (alarm && a.asleep) Object.assign(a, { asleep: false, calm: true });
  if (!a.asleep && a.calm) {
    a.doing = 'homing';
    a.goal = null;
    a.homingSince = a.age ?? 0;
  }
}

// ---- leaving the level (rule 29, step 3; rule 23) ------------------------------------------------

// The square just inside a way in the ring.
function inside(x, y) {
  const side = ringSide(x, y);
  const step = { n: [0, 1], s: [0, -1], w: [1, 0], e: [-1, 0] }[side] ?? [0, 0];
  return [x + step[0], y + step[1]];
}

// A walker takes the stairs: off this level, set down just inside the other end, where it waits,
// frozen with that level, a stray (rule 23). Not a way you took in the last 50 turns (rule 88).
function leaveLevel(g, level, room, a, ev) {
  if (!movesOf(a).some((m) => m === 'walks' || m === 'climbs' || m === 'flies')) return false;
  const took = g.sys.life?.tookWay;
  const size = rowOf(a).size;
  for (const st of level.stairs ?? []) {
    if (took && took.depth === level.depth && took.place === st.place && g.turn - took.turn < S().yourWay) continue;
    if (st.place !== room.id && wayTo(level, room.id, st.place, size) == null) continue;
    const depth = level.depth + (st.way === 'down' ? 1 : -1);
    const other = g.levels?.[depth];
    const end = other?.stairs?.find((s) => s.place === st.place && s.way !== st.way);
    if (!end) continue;
    const to = other.places[end.place];
    if (!to || !roomFor(to, a)) continue;
    const [ix, iy] = inside(end.x, end.y);
    const spot = nearestFree(g, to, ix, iy, a);
    if (!spot) continue;
    const list = animalsIn(room);
    list.splice(list.indexOf(a), 1);
    (to.animals ??= []).push(a);
    Object.assign(a, { depth, room: to.id, x: spot[0], y: spot[1], home: { room: to.id, x: spot[0], y: spot[1] }, goal: null, doing: null, asleep: true, calm: false });
    const L = (a.sys.life ??= {});
    L.stray = true;
    L.came = { depth: level.depth, turn: g.turn };
    emit('life.left', g, a, level, other, ev);
    return true;
  }
  return false;
}

// The way you take off a level, so nothing takes it on your heels (rule 88).
on('leaveLevel', (g, level, how) => {
  if (!g.sys.life) return;
  const room = level.places[g.room];
  g.sys.life.tookWay = { depth: level.depth, place: room?.id ?? g.room, how, turn: g.turn };
});

