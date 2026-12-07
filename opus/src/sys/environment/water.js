// Water (part 01 rules 23 to 37, table 3.4). A room's water stands at one of five levels over the
// heights of its squares (low, floor, high), and each square is dry, shallow, deep or under by the
// table in CONFIG.environment.water.depths. A level picture draws the water as it stands when the
// game begins (spec/opus-levels.md: "Water squares are low squares"): a room with only shallow
// water stands pooled (its water low, the rest floor); a room with deep water stands awash (its
// deep water low, its shallows floor, its dry ground high), so every picture is the table's own.
//
// Wading (shallow) is heard in the room. Swimming (deep) takes two turns a stroke and a breath,
// soaks you and all you carry, puts out a flame, lets go a large thing in your hands (wood floats,
// the rest sinks) and may wash a live thing out of a pocket. Under water there is no air. What lies
// on deep water sinks; `dive` brings it up. Once a beat, rooms side by side find their level
// through passages that let water through; springs fill to their top and drains let it go. Water
// never leaves its level (rule 31): no hole is ever wet, and a room with a hole never rises above
// drowned. Foul, strong, hot, cold and burning water do what 3.4 says, through the body's api.

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { KINDS, defineAbility, definePlacer, on, emit } from '../../core/hooks.js';
import { currentRoom, setTerrain, noise, OPP } from '../../core/world.js';
import { terrainGrid } from '../../grid.js';
import { rngOf } from '../../core/state.js';
import { endTurn } from '../../core/turn.js';
import { makeRoom, sayAnyway } from '../../core/log.js';
import { float } from '../../rng.js';
import { apply, spend, harm } from '../body/api.js';
import { atOf, sizeOf, held, removeItem, gain, layDown, looseIn, setLit, nameOf, soak as soakThing } from '../items/api.js';
import { WATERS, waterTerrain } from './terrain.js';
import { putOutLanterns } from './lanterns.js';
import { lets } from './passages.js';
import { later, you, roomEnv, idx, xy, inside, joined, levelOf, bandOf } from './state.js';

const C = () => CONFIG.environment.water;
const T = TEXT.environment;

// ---- a square's water -------------------------------------------------------------------------------

// How deep the water is on square i: 'dry', 'shallow', 'deep' or 'under' (ARCHITECTURE.md 3.3).
export function waterAt(room, i) {
  const w = WATERS[room?.t?.[i]];
  if (!w) return 'dry';
  if (room.water?.level >= 4 && w.kind !== 'burning') return 'under';
  return w.depth;
}
// The kind of water on square i ('plain', 'foul', 'strong', 'hot', 'cold', 'black', 'burning'),
// or null: for whatever drinks or pours (parts 04 and 05).
export const waterKindAt = (room, i) => WATERS[room?.t?.[i]]?.kind ?? null;
export const isWet = (room, i) => !!WATERS[room?.t?.[i]];

// ---- the room's water as the level is made -------------------------------------------------------

// The kind most of a room's water is: its first kind other than plain, else plain.
function mainKind(room) {
  const kinds = room.t.map((t) => WATERS[t]?.kind).filter(Boolean);
  return kinds.find((k) => k !== 'plain') ?? (kinds.length ? 'plain' : null);
}

function setUp(room) {
  const wet = room.t.map((t) => WATERS[t] ?? null);
  const any = wet.some(Boolean);
  const file = room.water ?? null;
  if (!any && !file) {
    room.water = null;
    return;
  }
  const deep = wet.some((w) => w?.depth === 'deep');
  const kind = file?.kind ?? mainKind(room) ?? 'plain';
  room.water = {
    level: deep ? 2 : any ? 1 : 0,
    kind,
    warmth: kind === 'hot' ? 'hot' : kind === 'cold' ? 'cold' : 'plain',
    running: wet.some((w) => w?.running) || ['youngRiver', 'falls'].includes(room.kind),
    trend: null,
    under: null, // what is under its ice, where it has ice
    ...file,
  };
  if (!room.height) {
    room.height = room.t.map((t, i) => {
      const [x, y] = xy(i);
      if (!inside(x, y)) return null;
      const w = wet[i];
      if (w) return deep ? (w.depth === 'deep' ? 'low' : 'floor') : 'low';
      return deep ? 'high' : 'floor';
    });
  } else if (file?.level != null) {
    flow(room, room.water.level);
  }
  // what lies on deep water when the level is made has sunk to the bottom
  sinkLoose(room);
}

// Each room of each level, as it is made: its water and heights.
on('levelBuilt', (g, level) => {
  for (const room of level.rooms) setUp(room);
}, { order: -20 });

// ---- placers: springs and drains, from a level file -----------------------------------------------
// { spring: [x, y], top: 1..4, every: turns }: a spring in the wall (the picture's S) fills its room
// a level every so many turns, to its top. Where a level names none, each S in a picture is a spring
// holding its room at the level it was made with, slow in the upper band and fast below (4.2).
definePlacer('spring', (level, room, put) => {
  roomEnv(room).springs.push({ i: idx(...put.spring), top: put.top ?? null, every: put.every ?? null, set: true });
});
// { drain: [x, y], open: true }: a drain takes a level every so many turns while open (rule 32).
definePlacer('drain', (level, room, put) => {
  roomEnv(room).drains.push({ i: idx(...put.drain), open: put.open !== false, every: put.every ?? null });
});
on('levelBuilt', (g, level) => {
  for (const room of level.rooms) {
    const E = roomEnv(room);
    room.t.forEach((t, i) => {
      if (t === 'spring' && !E.springs.some((s) => s.i === i)) E.springs.push({ i, top: null, every: null });
    });
    for (const s of E.springs) {
      s.top ??= Math.max(1, room.water?.level ?? 1);
      s.every ??= bandOf(level.depth) === 'upper' ? C().spring.slow : C().spring.fast;
    }
    for (const d of E.drains) d.every ??= C().drain;
  }
}, { order: -15 });

// ---- the water rising and falling ------------------------------------------------------------------

// The squares of a room as its water stands at `lvl`: each open square of known height is dry,
// shallow or deep by the table. A hole, a fixture, a gap, ice and a spout keep what they are;
// ground the water leaves is mud for a day (rule 14).
function flow(room, lvl, g = null) {
  const E = roomEnv(room);
  room.height ??= room.t.map((t, i) => (inside(...xy(i)) ? 'floor' : null));
  const kind = room.water?.kind ?? 'plain';
  const table = C().depths[lvl];
  const changed = [];
  room.t.forEach((t, i) => {
    const h = room.height[i];
    if (!h) return;
    const row = KINDS.terrain[t];
    if (!row || row.fixture || row.passage || row.bump || !row.walk || t === 'spout' || t === 'ice') return;
    const depth = table[h];
    const w = WATERS[t];
    if (depth === 'dry') {
      if (w && w.kind !== 'burning') {
        setTerrain(room, i, 'mud');
        E.mudSince[i] = g?.turn ?? 0;
        changed.push(i);
      }
      return;
    }
    if (w?.kind === 'burning') return; // it rides on the water as it is
    const want = waterTerrain(kind === 'black' && depth === 'deep' ? 'black' : kind, depth, room.water?.running && h === 'low');
    if (t !== want) {
      setTerrain(room, i, want);
      delete E.mudSince[i];
      changed.push(i);
    }
  });
  return changed;
}

// A room's water to level `lvl` (0 to 4): its squares follow, a fire on them goes out, what lies on
// deep water sinks, and while you are in it or beside it the log says it comes or goes.
export function setLevel(g, room, lvl, ev = []) {
  const top = room.hole ? C().holeTop : 4;
  const next = Math.max(0, Math.min(top, lvl));
  room.water ??= { level: 0, kind: 'plain', warmth: 'plain', running: false, trend: null };
  const was = room.water.level ?? 0;
  if (next === was) return false;
  room.water.level = next;
  room.water.trend = next > was ? 'rising' : 'falling';
  room.water.trendAt = g.turn;
  const changed = flow(room, next, g);
  // water to the roof puts the lanterns out (rule 20)
  if (next >= 4) putOutLanterns(room);
  emit('environment.flooded', g, room, changed, ev);
  sinkLoose(room);
  const here = currentRoom(g);
  const near = room === here || joined(levelOf(g, here), here).some((j) => j.other === room);
  const line = next > was ? T.log.waterComes : T.log.waterGoes;
  if (near && room.depth === g.depth) later(g, line, 'slot');
  return true;
}

// ---- what lies in the water ----------------------------------------------------------------------

// What floats: wood and the like (rule 34). Items may mark a kind `floats`.
const FLOATS = new Set(['spear', 'torch', 'rope']);
const floats = (key) => KINDS.items[key]?.floats ?? FLOATS.has(key);

// Things lying on deep water sink to the bottom of their square, out of reach but by diving.
export function sinkLoose(room) {
  const E = roomEnv(room);
  const loose = looseIn(room);
  for (const it of loose.slice()) {
    const i = idx(it.x, it.y);
    if (!WATERS[room.t[i]] || WATERS[room.t[i]].depth !== 'deep' || floats(it.key)) continue;
    loose.splice(loose.indexOf(it), 1);
    E.sunk.push(it);
  }
}
export const sunkAt = (room, i) => roomEnv(room).sunk.filter((it) => idx(it.x, it.y) === i);

// ---- you in the water --------------------------------------------------------------------------

// Soaked: you and all you carry are wet for a while (rule 28); a flame in your hands goes out.
export function soak(g, ev = []) {
  const Y = you(g);
  const until = g.turn + C().wet;
  Y.wetUntil = until;
  apply(g, g, { line: 'wet', does: 'adds', long: { dose: C().wet }, source: 'environment.water' }, { ev });
  for (const it of g.items) {
    it.sys = { ...it.sys, environment: { ...it.sys?.environment, wet: until } };
    // the items' own record of wet (a match, a stick, a light will not light): wave A merge
    soakThing(g, it);
    if (it.lit) setLit(it, false);
  }
  // a burning body is put out by water
  Y.burning = false;
  apply(g, g, { line: 'burning', does: 'lifts' }, { ev });
}
export const youAreWet = (g) => you(g).wetUntil > g.turn;
// Is a thing wet now?
export const thingWet = (g, it) => Math.max(it?.sys?.environment?.wet ?? -1, it?.wet ?? -1) > g.turn;

// A stroke in deep water: what you carry gets soaked, a large thing in your hands is let go, and
// each open pocket may lose what lives in it.
function stroke(g, room, ev) {
  const Y = you(g);
  const W = C();
  spend(g, g, room.water?.warmth === 'cold' || WATERS[room.t[idx(g.x, g.y)]]?.kind === 'cold' ? W.cold : W.stroke.energy, 'swim');
  Y.turns = Math.max(Y.turns, W.stroke.turns);
  soak(g, ev);
  const hand = held(g);
  if (hand && ['large', 'extra large'].includes(sizeOf(hand.key))) {
    // said, whatever else the step says (review fixes: the ladder went without a word)
    sayAnyway(g, T.log.letGo(nameOf(hand)), 'bad');
    removeItem(g, hand);
    const { inHand, at, ...rest } = hand;
    layDown(room, rest, g.x, g.y);
    sinkLoose(room);
  }
  const r = rngOf(g, 'environment.water');
  for (const it of g.items.slice()) {
    if (!KINDS.items[it.key]?.alive || atOf(it) === 'hand') continue;
    if (float(r) >= W.pockets) continue;
    removeItem(g, it);
    later(g, T.log.pocketDied, 'slot');
  }
}

// Stepping onto water: a wade is heard in the room; a stroke in deep water as above.
on('stepped', (g, room, x, y, ev) => {
  const i = idx(x, y);
  const depth = waterAt(room, i);
  if (depth === 'dry') return;
  if (depth === 'shallow') {
    noise(g, { room: room.id, x, y, loud: CONFIG.environment.noise.soft }, ev);
    return;
  }
  stroke(g, room, ev);
}, { order: 5 });

// Diving: on deep water with something on the bottom under you, a turn under water brings the
// first of it up (rule 27). Offered while something lies there.
defineAbility({
  id: 'environment.dive',
  color: 'deep-blue', // open to the earth: down into it
  order: 35,
  offered: (g) => {
    const room = currentRoom(g);
    const i = idx(g.x, g.y);
    return waterAt(room, i) !== 'dry' && waterAt(room, i) !== 'shallow' && sunkAt(room, i).length > 0;
  },
  label: () => T.ability.dive,
  run: (g, ev) => {
    const room = currentRoom(g);
    const [it] = sunkAt(room, idx(g.x, g.y));
    you(g).under = true;
    soak(g, ev);
    const t = endTurn(g, ev);
    you(g).under = false;
    if (t.died || !it) return;
    const E = roomEnv(room);
    E.sunk.splice(E.sunk.indexOf(it), 1);
    const { x, y, ...rest } = it;
    // what the dive brought up is said over what the water said in its turn (two lines an action)
    const line = TEXT.items.log.pickUp(TEXT.items.thing[it.key] ?? it.key);
    makeRoom(g, line);
    gain(g, rest, line);
  },
});

// Is there no air for you now under water: in a full room, diving, or crossing a flooded passage?
export function underWater(g) {
  const Y = you(g);
  if (Y.under) return true;
  const room = currentRoom(g);
  return waterAt(room, idx(g.x, g.y)) === 'under';
}

// What the kinds of water do to whoever stands in them (3.4), each turn: strong water bites the
// legs every few turns; cold water chills at once; hot water ends cold.
on('turn.you', (g, ev, t) => {
  const room = currentRoom(g);
  const i = idx(g.x, g.y);
  const kind = waterKindAt(room, i);
  if (!kind) return;
  const W = C();
  if (kind === 'strong' && t.clock % W.strong === 0) hurt(g, 'leg', 'burning', ev, 'environment.strong');
  if (kind === 'cold') apply(g, g, { line: 'cold', does: 'adds', long: { dose: CONFIG.environment.warmth.cold }, source: 'environment.cold' }, { ev });
  if (kind === 'hot') {
    apply(g, g, { line: 'cold', does: 'lifts' }, { ev });
    if (roomEnv(room).hotEnd === i) hurt(g, 'leg', 'burning', ev, 'environment.scald');
  }
  if (WATERS[room.t[i]]?.depth === 'deep' || room.water?.level >= 4) soak(g, ev);
}, { order: 15 });

// A slight harm on a place of the body (part 08's injury, by its place): through the body's form,
// and, where the body has no line for that place yet, a point of hp so it is felt.
export function hurt(g, place, kind, ev, source) {
  const { took } = apply(g, g, { line: place, does: 'adds', much: 'slight', kind, long: 'healed', source }, { ev });
  if (!took) harm(g, g, { much: 1, kind, by: 'world' }, ev);
  return took;
}

// { hotEnd: [x, y] }: the hot end of a bath, where it scalds (3.4, hot water).
definePlacer('hotEnd', (level, room, put) => {
  roomEnv(room).hotEnd = idx(...put.hotEnd);
});

// ---- the water moving, once a beat ------------------------------------------------------------------

on('turn.world', (g, ev, t) => {
  const level = g.level;
  for (const room of level.rooms) {
    const E = roomEnv(room);
    if (room.water?.trend && g.turn - (room.water.trendAt ?? 0) >= 10) room.water.trend = null;
    // ground the water left dries out in a day
    for (const [k, since] of Object.entries(E.mudSince)) {
      if (g.turn - since < C().mud) continue;
      if (room.t[k] === 'mud') setTerrain(room, Number(k), 'floor');
      delete E.mudSince[k];
    }
    for (const s of E.springs) if (t.clock % s.every === 0 && (room.water?.level ?? 0) < s.top) setLevel(g, room, (room.water?.level ?? 0) + 1, ev);
    for (const d of E.drains) if (d.open && t.clock % d.every === 0 && (room.water?.level ?? 0) > 0) setLevel(g, room, room.water.level - 1, ev);
    // what was dropped or thrown onto deep water sinks
    if (room.water && room.loose?.length) sinkLoose(room);
  }
  if (t.beat) findLevel(g, level, t, ev);
}, { order: 0 });

// Rule 30: where a room stands at 2 or more, and 2 or more above the room through a passage that
// lets water through, a level moves across. Rubble lets it through every second beat; a shut door
// holds until the difference is 3, then bursts open (a great noise). The water must reach the
// passage: the square just inside it, in the higher room, wet at its level (the merge of the
// levels, December 7: a pool drawn in a room, its banks dry, drained into the dry room beside it
// within a beat, and its deep water went shallow).
function findLevel(g, level, t, ev) {
  for (const pass of level.passages) {
    const a = level.places[pass.a];
    const b = level.places[pass.b];
    if (!a || !b) continue;
    const la = a.water?.level ?? 0;
    const lb = b.water?.level ?? 0;
    const [hi, lo] = la >= lb ? [a, b] : [b, a];
    const diff = Math.abs(la - lb);
    if (Math.max(la, lb) < 2 || diff < 2) continue;
    const [ax, ay] = terrainGrid(hi.t).arrivals[hi === a ? pass.side : OPP[pass.side]];
    if (C().depths[Math.max(la, lb)][hi.height?.[idx(ax, ay)] ?? 'floor'] === 'dry' && !WATERS[hi.t[idx(ax, ay)]]) continue;
    let flows = lets(pass, 'water');
    if (pass.kind === 'door' && diff >= C().burst) {
      emit('environment.burst', g, level, pass, ev);
      flows = true;
    }
    if (!flows || (flows === 'half' && Math.floor(t.clock / 10) % C().rubbleEvery)) continue;
    lo.water ??= { level: 0, kind: hi.water.kind, warmth: hi.water.warmth, running: false, trend: null };
    setLevel(g, hi, (hi.water.level) - 1, ev);
    setLevel(g, lo, (lo.water.level ?? 0) + 1, ev);
  }
}

// ---- falls: what you land in ------------------------------------------------------------------------
// A fall onto the square under a hole (rule 13): deep water, no injury; soft ground (villi, sand,
// ash, mud, straw, a pile of clothing) halves the chances; hard ground (rubble, bones, shards, ice)
// makes them half as likely again. The body rolls the fall; this is its factor, for body's `fell`.
export function landingOf(g) {
  const room = currentRoom(g);
  const i = idx(g.x, g.y);
  if (waterAt(room, i) === 'deep' || waterAt(room, i) === 'under') return 0;
  const land = KINDS.terrain[room.t[i]]?.env?.landing;
  if (land === 'soft') return 0.5;
  if (land === 'hard') return 1.5;
  if (looseIn(room).some((it) => it.x === g.x && it.y === g.y && KINDS.items[it.key]?.kind === 'clothing')) return 0.5;
  return 1;
}
// The body's fall asks it (the `landing` hook: the merge of the levels, December 7; the body rolled
// every fall alike, so a jump into level 12's dead water could sprain an ankle).
on('landing', (g) => landingOf(g));
// Landing in deep water soaks you.
on('enterLevel', (g, level, how, ev) => {
  if (how !== 'hole') return;
  const room = currentRoom(g);
  if (['deep', 'under'].includes(waterAt(room, idx(g.x, g.y)))) soak(g, ev);
}, { order: 5 });
