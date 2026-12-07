// Gas (part 01 rules 38 to 48, table 3.3), counted in puffs to a room, 0 to 8 of each gas: 1 to 3
// thin, 4 to 8 thick. Every gas is heavy (thin, it lies on the low squares), level (everywhere, weakly)
// or light (thin, it hangs under the roof and touches only what is high).
//
// Twice a beat on the level you are on: a release of more than a dose is pushed on at once (it is
// pushed when it is let go: `release`); the draught carries a puff of every level or light gas
// down its path from room to room and out of the dungeon; light gas rises a puff through each open
// hole in the ceiling, heavy gas sinks a puff through each open hole in the floor and down stairs;
// thick heavy gas creeps into rooms beside that hold two fewer. Each gas fades a puff every so many
// turns. Sources keep giving: fire smoke, a mire marsh air, a low room dead air, a rift its breath,
// a hot bath steam, a sealed room its stale air once when opened, dynamite dust.
//
// What it does to you: dead air, thick, or thin where you stand low, and thick smoke, are no air
// after the delay of rule 45 (1 energy a turn, then 1 hp); thick smoke, steam, fume and dust leave
// you seeing one square; steam soaks you; marsh air, thick, may give the ague; smoke, fume and dust
// the cough. A flame goes out in thick dead air, or low in thin; marsh air goes off at any flame: a
// flash when thin, a blast when thick (rule 56). Effects on the body go through its api.

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { KINDS, defineKinds, defineAbility, definePlacer, on, first } from '../../core/hooks.js';
import { currentRoom, setTerrain, noise, OPP } from '../../core/world.js';
import { rngOf } from '../../core/state.js';
import { say, canSay } from '../../core/log.js';
import { endTurn } from '../../core/turn.js';
import { float } from '../../rng.js';
import { apply, harm, spend, energyOf } from '../body/api.js';
import { animalsIn } from '../animals/api.js';
import { held, setLit, removeItem, atOf, isClothing } from '../items/api.js';
import { later, you, roomEnv, levelEnv, idx, xy, inside, EIGHT, onGrid, joined, levelOf, bandOf, hash, SIZE } from './state.js';
import { putOutLanterns } from './lanterns.js';
import { burningIn, ignite, fuelAt, catchFire, burnYou } from './fire.js';
import { soak, underWater, hurt } from './water.js';
import { lets, openDoor, changePassage } from './passages.js';
import { plain } from './terrain.js';

const G = () => CONFIG.environment.gas;
const T = TEXT.environment;

// ---- the six natural airs (table 3.3) --------------------------------------------------------------
// color: what it projects (rule 72); wisp: its wisps' colour, where it is drawn (drawings 22, 26, 27);
// weight: heavy, level, light; fades: turns a puff; blinds: thick, you see one square; noAir: no
// air (thick; thin on low squares, a heavy gas); thickNoAir: no air only thick (smoke); cough:
// breathed, the cough; wets: it soaks; ague: thick, the sickness of the mire; dose: thick, breathed
// as a plain dose of its colour (fume); explodes: a flame sets it off; putsOut: a flame goes out.
defineKinds('gases', [
  { key: 'smoke', color: 'black', wisp: 'dim-white', weight: 'light', fades: 10, blinds: true, thickNoAir: true, cough: true },
  { key: 'steam', color: 'white', wisp: 'white', weight: 'light', fades: 5, blinds: true, wets: true },
  { key: 'deadAir', color: 'light-blue', wisp: null, weight: 'heavy', fades: 40, noAir: true, putsOut: true },
  { key: 'marshAir', color: 'light-green', wisp: null, weight: 'light', fades: 60, explodes: true, ague: true },
  { key: 'fume', color: 'deep-yellow', wisp: 'deep-yellow', weight: 'heavy', fades: 20, blinds: true, cough: true, dose: 'deep-yellow' },
  { key: 'dust', color: 'light-yellow', wisp: 'light-yellow', weight: 'level', fades: 30, blinds: true, cough: true },
]);

export const puffs = (room, gas) => room?.gas?.[gas] ?? 0;
export const thick = (room, gas) => puffs(room, gas) >= G().thick;
const rowOf = (gas) => KINDS.gases[gas] ?? { weight: 'level', fades: 15 };
const gasesIn = (room) => Object.keys(room?.gas ?? {}).filter((k) => room.gas[k] > 0);

// Does a gas touch square i of a room (rule 39)? Thick, everywhere; thin heavy, the low squares;
// thin level, everywhere; thin light, the high squares (and what flies).
export function touches(room, gas, i) {
  const n = puffs(room, gas);
  if (n <= 0) return false;
  if (n >= G().thick) return true;
  const h = room.height?.[i] ?? 'floor';
  const w = rowOf(gas).weight;
  return w === 'level' || (w === 'heavy' && h === 'low') || (w === 'light' && h === 'high');
}

// A room full of water holds no gas.
const full = (room) => (room.water?.level ?? 0) >= 4;

// Set a room's puffs of a gas, 0 to 8.
function setPuffs(room, gas, n) {
  room.gas ??= {};
  const v = Math.max(0, Math.min(G().most, Math.round(n)));
  if (v > 0 && !full(room)) room.gas[gas] = v;
  else delete room.gas[gas];
}

// The rooms joined to a room through passages that let air past, nearest first.
function airRooms(level, room) {
  const seen = new Set([room.id]);
  const out = [];
  let ring = [room];
  while (ring.length) {
    const next = [];
    for (const r of ring) {
      for (const { pass, other } of joined(level, r)) {
        if (seen.has(other.id) || !lets(pass, 'gas') || full(other)) continue;
        seen.add(other.id);
        out.push(other);
        next.push(other);
      }
    }
    ring = next;
  }
  return out;
}

// Let `n` puffs of a gas go in a room (rule 40's overflow, at once): the first dose stays, each
// further dose goes to the nearest room joined to it that holds less; four doses or more are
// shared among every room joined to it, at least 2 to each. A room holds at most 8.
export function release(g, room, gas, n, ev = []) {
  if (n <= 0 || full(room)) return;
  const level = levelOf(g, room);
  const D = G().dose;
  const here = puffs(room, gas);
  if (n <= D || here + n <= D) {
    pushOn(level, room, gas, here + n);
    return;
  }
  const others = airRooms(level, room);
  if (n >= 4 * D && others.length) {
    const each = Math.max(2, Math.floor((n - D) / others.length));
    setPuffs(room, gas, here + D);
    for (const o of others) setPuffs(o, gas, puffs(o, gas) + each);
    return;
  }
  setPuffs(room, gas, here + D);
  let rest = n - D;
  for (const o of others) {
    if (rest <= 0) break;
    if (puffs(o, gas) >= puffs(room, gas)) continue;
    const give = Math.min(D, rest);
    setPuffs(o, gas, puffs(o, gas) + give);
    rest -= give;
  }
}
// More than a room holds is pushed on to the rooms beside it.
function pushOn(level, room, gas, total) {
  const most = G().most;
  setPuffs(room, gas, Math.min(most, total));
  let rest = total - most;
  if (rest <= 0) return;
  for (const o of airRooms(level, room)) {
    if (rest <= 0) break;
    const give = Math.min(rest, most - puffs(o, gas));
    if (give <= 0) continue;
    setPuffs(o, gas, puffs(o, gas) + give);
    rest -= give;
  }
}

// ---- the draught (rule 41) ----------------------------------------------------------------------
// A level's two nostrils (rifts in outer walls, the pictures' `)`): air comes in at one and leaves
// at the other, along the shortest way through passages that let air past. Which is in: a level's
// placer may say; else the one in the room farther east (then farther south), as every level of
// spec/opus-levels.md has it. No draught where the level's tendency has none, where a nostril is
// stopped or under water, or where no way joins them.
function nostrils(level) {
  const out = [];
  for (const room of level.rooms) {
    room.t.forEach((t, i) => {
      if (t !== 'nostril') return;
      const r = roomEnv(room).rifts[i] ?? {};
      out.push({ room, i, way: r.way ?? null, stopped: !!r.stopped || (room.water?.level ?? 0) >= 4 });
    });
  }
  return out;
}
const sideOfRing = (i) => {
  const [x, y] = xy(i);
  return y === 0 ? 'n' : y === SIZE - 1 ? 's' : x === 0 ? 'w' : x === SIZE - 1 ? 'e' : null;
};
export function draughtOf(g, level) {
  const tend = level.tendency ?? [];
  if (tend.some((k) => KINDS.tendencies[k]?.changes?.draught === 'none') && !tend.some((k) => KINDS.tendencies[k]?.changes?.draught === 'strong')) return null;
  const ns = nostrils(level);
  if (ns.length < 2 || ns.some((n) => n.stopped)) return null;
  let into = ns.find((n) => n.way === 'in');
  if (!into) into = ns.slice().sort((a, b) => b.room.gx - a.room.gx || b.room.gy - a.room.gy || a.i - b.i)[0];
  const outof = ns.find((n) => n !== into && n.way !== 'in') ?? ns.find((n) => n !== into);
  // the shortest way, through passages that let air past (north, east, south, west first)
  const prev = new Map([[into.room.id, null]]);
  const queue = [into.room];
  for (let q = 0; q < queue.length; q++) {
    const r = queue[q];
    if (r === outof.room) break;
    const to = r.sys?.environment?.draughtTo;
    for (const { d, pass, other } of joined(level, r)) {
      if (prev.has(other.id) || !lets(pass, 'gas') || (to && d !== to && r !== outof.room)) continue;
      prev.set(other.id, { from: r.id, d });
      queue.push(other);
    }
  }
  if (!prev.has(outof.room.id)) return null;
  const path = [outof.room.id];
  while (prev.get(path[0])) path.unshift(prev.get(path[0]).from);
  // the way the air blows through each room: the side it comes in by and the side it leaves
  const through = {};
  path.forEach((id, k) => {
    const from = k === 0 ? sideOfRing(into.i) : OPP[prev.get(id).d];
    const to = k === path.length - 1 ? sideOfRing(outof.i) : prev.get(path[k + 1]).d;
    through[id] = { from, to };
  });
  const strong = tend.some((k) => KINDS.tendencies[k]?.changes?.draught === 'strong');
  return { path, through, strength: strong ? G().strong : G().draught };
}
// Kept on the level each turn, for fire and the sense page to read.
function keepDraught(g, level) {
  levelEnv(level).draught = draughtOf(g, level);
}

// ---- moving, twice a beat ------------------------------------------------------------------------

function moveGas(g, level) {
  const D = levelEnv(level).draught;
  // the draught: one puff (two, strong) of each level or light gas from each room on the path to
  // the next downwind; from the last, out of the dungeon. From the far end back, so a puff moves once.
  if (D) {
    for (let k = D.path.length - 1; k >= 0; k--) {
      const room = level.places[D.path[k]];
      const next = k + 1 < D.path.length ? level.places[D.path[k + 1]] : null;
      for (const gas of gasesIn(room)) {
        if (rowOf(gas).weight === 'heavy') continue;
        const n = Math.min(D.strength, puffs(room, gas));
        setPuffs(room, gas, puffs(room, gas) - n);
        if (next) setPuffs(next, gas, puffs(next, gas) + n);
      }
    }
  }
  // holes: light gas up a hole in the ceiling, heavy gas down a hole in the floor and down stairs
  for (const room of level.rooms) {
    for (const gas of gasesIn(room)) {
      const w = rowOf(gas).weight;
      if (w === 'light') {
        const up = g.levels?.[level.depth - 1]?.places[room.id];
        if (up?.hole && up.t[idx(up.hole.x, up.hole.y)] === 'hole') {
          setPuffs(room, gas, puffs(room, gas) - 1);
          setPuffs(up, gas, puffs(up, gas) + 1);
        }
      } else if (w === 'heavy') {
        const down = g.levels?.[level.depth + 1]?.places[room.id];
        const ways = (room.hole && room.t[idx(room.hole.x, room.hole.y)] === 'hole' ? 1 : 0) + (room.t.includes('stairs') ? 1 : 0);
        if (down && ways) {
          const n = Math.min(ways, puffs(room, gas));
          setPuffs(room, gas, puffs(room, gas) - n);
          setPuffs(down, gas, puffs(down, gas) + n);
        }
      }
    }
  }
  // creeping: thick heavy gas gives a puff to each room beside it that holds two fewer
  for (const room of level.rooms) {
    for (const gas of gasesIn(room)) {
      if (rowOf(gas).weight !== 'heavy' || !thick(room, gas)) continue;
      for (const { pass, other } of joined(level, room)) {
        if (!lets(pass, 'gas') || puffs(other, gas) > puffs(room, gas) - 2) continue;
        setPuffs(room, gas, puffs(room, gas) - 1);
        setPuffs(other, gas, puffs(other, gas) + 1);
      }
    }
  }
}

// ---- sources ------------------------------------------------------------------------------------

// The rifts of a room as the level is made: each R breathes the air of its depth (marsh air in the
// upper band, fume in the middle, dead air below; a placer may say), so many puffs every so often.
function setUpRifts(level) {
  const band = bandOf(level.depth);
  const R = G().rift;
  for (const room of level.rooms) {
    const E = roomEnv(room);
    room.t.forEach((t, i) => {
      if (t !== 'rift' && t !== 'nostril') return;
      const r = (E.rifts[i] ??= {});
      if (t === 'nostril') return;
      r.air ??= band === 'upper' ? 'marshAir' : band === 'middle' ? 'fume' : 'deadAir';
      r.breath ??= R.puffs[band];
      r.every ??= R.every;
    });
  }
}
on('levelBuilt', (g, level) => setUpRifts(level), { order: 5 });

// { rift: [x, y], air: 'fume', breath: 4, every: 60, feeds: 'n' }: a rift in a wall square of this
// room (it becomes one). `feeds`: the side whose passage is a wall of fire it feeds; it gives no gas
// to the room (its marsh air burns as it comes), and stopped, the fire dies (rule 55).
definePlacer('rift', (level, room, put) => {
  const i = idx(...put.rift);
  setTerrain(room, i, 'rift');
  const r = (roomEnv(room).rifts[i] ??= {});
  for (const k of ['air', 'breath', 'every', 'feeds']) if (put[k] != null) r[k] = put[k];
});
// { nostril: [x, y], way: 'in' | 'out' }: which way the draught goes through this nostril.
definePlacer('nostril', (level, room, put) => {
  const i = idx(...put.nostril);
  if (room.t[i] !== 'nostril') setTerrain(room, i, 'nostril');
  (roomEnv(room).rifts[i] ??= {}).way = put.way ?? null;
});
// { draught: 'w' }: the side the draught leaves this room by, where the level means a way other
// than the first of two as short (north, east, south, west first).
definePlacer('draught', (level, room, put) => {
  roomEnv(room).draughtTo = put.draught;
});
// { gas: 'marshAir', puffs: 3 }: gas standing in the room as the level begins.
definePlacer('gas', (level, room, put) => {
  room.gas ??= {};
  room.gas[put.gas] = Math.min(8, put.puffs ?? G().dose);
  (roomEnv(room).ownGas ??= []).includes(put.gas) || roomEnv(room).ownGas.push(put.gas);
});

// The gases a room makes or holds of itself: its kind's air (a mire's marsh air, a low room's dead
// air), a hot pool's steam, its rifts' breath, what stood in it as the level began. What lives
// there lives with them (review fixes: the bath's own steam drove its beasts out at turn 9).
export function ownGases(room) {
  const own = new Set(roomEnv(room).ownGas ?? []);
  const air = KINDS.rooms[room.kind]?.air;
  if (air) own.add(air);
  if (room.water?.warmth === 'hot') own.add('steam');
  for (const r of Object.values(roomEnv(room).rifts ?? {})) if (r.air && !r.feeds) own.add(r.air);
  return own;
}
// A gas that would drive an animal from a room: not the room's own, and thick, or no air or a dose
// where it lies (thin and heavy, on the low squares only: rule 39).
export function gasesFoulFor(room) {
  const own = ownGases(room);
  const lies = (gas) => room.t.some((t, i) => touches(room, gas, i));
  return gasesIn(room).filter((gas) => !own.has(gas) && (thick(room, gas) || ((rowOf(gas).noAir || rowOf(gas).dose) && lies(gas))));
}

function sources(g, level, t) {
  const band = bandOf(level.depth);
  for (const room of level.rooms) {
    const kind = KINDS.rooms[room.kind] ?? {};
    // fire: a puff of smoke twice a beat for every three squares burning, at least one
    const fires = burningIn(room);
    if (fires && t.half) setPuffs(room, 'smoke', puffs(room, 'smoke') + Math.max(1, Math.floor(fires / G().smokePer)));
    // a mire: marsh air, up to the band's top
    if (kind.air === 'marshAir' && t.clock % G().mire.every === 0 && puffs(room, 'marshAir') < G().mire.top[band]) setPuffs(room, 'marshAir', puffs(room, 'marshAir') + 1);
    // a low room: dead air, up to the band's top
    if (kind.air === 'deadAir' && t.clock % G().low.every[band] === 0 && puffs(room, 'deadAir') < G().low.top[band]) setPuffs(room, 'deadAir', puffs(room, 'deadAir') + 1);
    // a hot pool: steam, held
    if (room.water?.warmth === 'hot' && puffs(room, 'steam') < G().hotSteam) setPuffs(room, 'steam', G().hotSteam);
    // rifts: their breath, every so often, unless stopped or feeding a wall of fire
    for (const r of Object.values(roomEnv(room).rifts)) {
      if (!r.air || r.stopped || r.feeds || (room.water?.level ?? 0) >= 3) continue;
      if (t.clock % r.every === 0) release(g, room, r.air, r.breath);
    }
  }
}

function fade(level, t) {
  for (const room of level.rooms) {
    for (const gas of gasesIn(room)) {
      const every = rowOf(gas).fades ?? 15;
      if (t.clock % every === 0) setPuffs(room, gas, puffs(room, gas) - 1);
    }
  }
}

// ---- marsh air and flame (rule 56) -----------------------------------------------------------------

// Is there a flame in a room: a burning square, a lit lantern, your lit torch while you are there?
export function flameIn(g, room) {
  if (burningIn(room)) return true;
  if ((room.lanterns ?? []).some((l) => l.lit !== false)) return true;
  return room === currentRoom(g) && !!held(g)?.lit;
}

// Thin marsh air at a flame: a flash. All of it is gone; what it touched takes a slight burn (you,
// holding the flame up in it); loud; frightening.
function flash(g, room, ev) {
  setPuffs(room, 'marshAir', 0);
  noise(g, { room: room.id, x: 3, y: 3, loud: CONFIG.environment.noise.loud }, ev);
  if (room !== currentRoom(g)) return;
  const i = idx(g.x, g.y);
  if (held(g)?.lit || touches(room, 'marshAir', i) || room.height?.[i] === 'high') hurt(g, 'chest', 'burning', ev, 'environment.flash');
  fright(g, ev);
  later(g, T.log.flash, 'slot');
}
// Thick marsh air at a flame: a blast. Every body in the room takes 5, burning, and catches fire;
// every square that can burn catches; lanterns go out; shut doors burst; a great noise; the marsh
// air in the rooms beside goes off a turn later (rule 56).
export function blast(g, room, ev, much = 5) {
  const level = levelOf(g, room);
  setPuffs(room, 'marshAir', 0);
  noise(g, { room: room.id, x: 3, y: 3, loud: CONFIG.environment.noise.great }, ev);
  putOutLanterns(room);
  room.t.forEach((t, i) => {
    if (fuelAt(room, i)) ignite(g, room, i, ev);
  });
  for (const { pass } of joined(level, room)) if (pass.kind === 'door') openDoor(g, level, pass, ev);
  for (const a of animalsIn(room).slice()) harm(g, a, { much, kind: 'burning', by: 'world' }, ev);
  if (room === currentRoom(g)) {
    burnYou(g, much, ev);
    catchFire(g, ev);
    fright(g, ev);
    if (canSay(g, T.log.blast)) say(g, T.log.blast, 'slot');
  }
  for (const { other } of joined(level, room)) if (puffs(other, 'marshAir') > 0) roomEnv(other).flash = g.turn + 1;
}
// A fright: the mood stands higher a while (the body's mood).
function fright(g, ev) {
  apply(g, g, { line: 'mood', does: 'sets', much: 'plain', long: { dose: 20 }, source: 'environment.fright' }, { ev });
}

function flames(g, level, ev) {
  for (const room of level.rooms) {
    const E = roomEnv(room);
    const due = E.flash && E.flash <= g.turn;
    if (due) E.flash = 0;
    if (puffs(room, 'marshAir') <= 0) continue;
    if (!due && !flameIn(g, room)) continue;
    if (thick(room, 'marshAir')) blast(g, room, ev);
    else flash(g, room, ev);
  }
}

// ---- what it does to you, each turn ----------------------------------------------------------------

// No air for you now: under water, or in bad air past its delay.
export const noAir = (g) => underWater(g) || !!you(g).airless;

function breathe(g, ev, t) {
  const room = currentRoom(g);
  const Y = you(g);
  const i = idx(g.x, g.y);
  Y.breathed ??= {};
  // holding your breath (magic's long breath, `breath.held`): no air does not choke you and gas
  // does not land (part 02; the wave B merge)
  if (first('breath.held', g)) {
    Y.airless = false;
    Y.breath = 0;
    return;
  }
  let airless = false;
  for (const gas of Object.keys(KINDS.gases)) {
    const row = rowOf(gas);
    if (!touches(room, gas, i)) {
      Y.breathed[gas] = 0;
      continue;
    }
    const turns = (Y.breathed[gas] = (Y.breathed[gas] ?? 0) + 1);
    const isThick = thick(room, gas);
    if ((row.noAir || (row.thickNoAir && isThick)) && turns > G().delay.medium) airless = true;
    if (row.wets && isThick) soak(g, ev);
    if (row.ague && isThick && t.beat && float(rngOf(g, 'environment.gas')) < G().ague) apply(g, g, { line: 'ague', does: 'adds', long: 'healed', source: 'environment.marshAir' }, { ev });
    if (row.cough && turns === (isThick ? G().cough.thick : G().cough.thin)) apply(g, g, { line: 'cough', does: 'adds', long: { dose: 250 }, source: `environment.${gas}` }, { ev });
    if (row.dose && isThick && turns % G().fume === 0) apply(g, g, { line: 'taint', does: 'adds', much: 'plain', color: row.dose, source: `environment.${gas}` }, { ev });
    // the smallest first: a live thing you carry dies in bad air at once, and the log says so
    if (row.noAir || (row.thickNoAir && isThick)) {
      const alive = g.items.filter((it) => KINDS.items[it.key]?.alive);
      for (const it of alive) removeItem(g, it);
      if (alive.length) later(g, T.log.pocketDied, 'slot');
    }
    // a flame goes out in it
    if (row.putsOut && held(g)?.lit) {
      setLit(held(g), false);
      later(g, T.log.flameOut, 'slot');
    }
  }
  if (rowOf('deadAir').putsOut && thick(room, 'deadAir')) putOutLanterns(room);
  Y.airless = airless;
  // no air: a breath of energy a turn, then hp (part 08's rule)
  if (noAir(g)) {
    Y.breath = (Y.breath ?? 0) + 1;
    if (energyOf(g, g) > 0) spend(g, g, 1, 'noAir');
    else {
      harm(g, g, { much: 1, kind: 'blunt', by: 'world' }, ev);
      if (!Y.told.noAir) {
        later(g, T.log.noAir, 'bad');
        Y.told.noAir = true;
      }
    }
  } else {
    Y.breath = 0;
    Y.told.noAir = false;
  }
}

// The level you are on: sources, fading and flame every turn; the moving twice a beat.
on('turn.world', (g, ev, t) => {
  const level = g.level;
  keepDraught(g, level);
  sources(g, level, t);
  fade(level, t);
  if (t.half) moveGas(g, level);
  flames(g, level, ev);
}, { order: 10 });
// before the body's clock (order 20), so a breath spent for want of air is not given back that turn
on('turn.you', (g, ev, t) => breathe(g, ev, t), { order: 19 });
on('enterLevel', (g, level) => keepDraught(g, level));

// A sealed room opened the first time breathes out its stale air (rule 43).
on('environment.unsealed', (g, level, room) => release(g, room, 'deadAir', G().sealed));
// Water meeting fire: steam.
on('environment.steam', (g, room, n) => setPuffs(room, 'steam', puffs(room, 'steam') + n));
// The body asks whether you breathe bad air (part 08 3.5: the cough mends only out of it): a gas that
// brings the cough in the room you are in (wave A merge: asked, now answered).
on('body.badAir', (g, who) => {
  if (who !== g) return null;
  const room = currentRoom(g);
  return Object.keys(room?.gas ?? {}).some((k) => KINDS.gases[k]?.cough && puffs(room, k) > 0) ? true : null;
});

// ---- what you see ----------------------------------------------------------------------------------

// In thick smoke, steam, fume or dust you see one square (rule 21): every square of the room blocks
// sight and light but your own.
on('opaque', (g, room, opaque) => {
  if (!gasesIn(room).some((k) => rowOf(k).blinds && thick(room, k))) return;
  const mine = g && room === currentRoom(g) ? idx(g.x, g.y) : -1;
  for (let i = 0; i < opaque.length; i++) if (i !== mine) opaque[i] = true;
});

// Wisps over a room: three to five squares when thin, most when thick, in the gas's colour; they
// shift as the turns go (drawings 22, 26, 27). Dead air and marsh air are not drawn.
const WISPS = [22, 26, 27];
export function wispAt(g, room, i) {
  const [x, y] = xy(i);
  if (!inside(x, y)) return null;
  const now = Math.floor((g?.turn ?? 0) / 2);
  for (const gas of gasesIn(room)) {
    const row = rowOf(gas);
    if (!row.wisp) continue;
    const n = puffs(room, gas);
    const share = n >= G().thick ? 0.8 : (2 + n) / 25;
    const h = hash(room.key ?? 0, i, gas.length * 31 + gas.charCodeAt(0), now);
    // thick, the art draws three wisps to the square (its `cut`, wave A merge)
    if (h < share) return { gas, glyph: { char: '~', drawing: WISPS[Math.floor(h * 1000) % 3], color: row.wisp, ...(n >= G().thick && { cut: 'thick' }) } };
  }
  return null;
}
on('cell', (g, room, i, cell) => {
  const w = wispAt(g, room, i);
  if (w) (cell.over ??= []).push(w.glyph);
});
// Holding on a wisp: the gas, and thin or thick (rule 38).
on('readout', (g, room, i) => {
  const w = wispAt(g, room, i);
  if (!w) return null;
  return plain(`gas.${w.gas}`, [T.gas[w.gas], thick(room, w.gas) ? T.gas.thick : T.gas.thin]);
}, { order: 5 });

// ---- stopping a rift (rule 43) ------------------------------------------------------------------
// A rag, or a piece of clothing you carry and do not wear, stuffed into a rift beside you (a turn):
// it breathes no more while it holds; fume eats the cloth through in 200 turns. A nostril stopped,
// the draught stops; a rift that feeds a wall of fire stopped, the fire dies.
function riftBeside(g) {
  const room = currentRoom(g);
  for (const [dx, dy] of EIGHT) {
    const [x, y] = [g.x + dx, g.y + dy];
    if (!onGrid(x, y)) continue;
    const i = idx(x, y);
    if ((room.t[i] === 'rift' || room.t[i] === 'nostril') && !roomEnv(room).rifts[i]?.stopped) return i;
  }
  return null;
}
const stuffing = (g) => g.items.find((it) => it.key === 'rag') ?? g.items.find((it) => isClothing(it.key) && atOf(it) !== 'worn') ?? null;
defineAbility({
  id: 'environment.stop',
  color: 'black', // the fertile dark: work in the depths
  order: 58,
  offered: (g) => riftBeside(g) != null && !!stuffing(g),
  label: () => T.ability.stop,
  run: (g, ev) => {
    const room = currentRoom(g);
    const i = riftBeside(g);
    const cloth = stuffing(g);
    removeItem(g, cloth);
    const r = (roomEnv(room).rifts[i] ??= {});
    r.stopped = { key: cloth.key, until: r.air === 'fume' ? g.turn + 200 : null };
    if (r.feeds) {
      const pass = room.pass?.[r.feeds];
      if (pass?.kind === 'fire') changePassage(levelOf(g, room), pass, 'open', ev);
    }
    say(g, T.log.stopped, 'plain');
    endTurn(g, ev);
  },
});
// Fume eats the cloth through.
on('turn.world', (g) => {
  for (const room of g.level.rooms) {
    for (const r of Object.values(roomEnv(room).rifts)) if (r.stopped?.until != null && g.turn >= r.stopped.until) r.stopped = null;
  }
}, { order: 11 });

// The empty lake's crust: a step by anything your size or larger lets a puff of marsh air out.
on('stepped', (g, room, x, y) => {
  if (room.t[idx(x, y)] !== 'crackedMud' || !KINDS.rooms[room.kind]?.crust) return;
  setPuffs(room, 'marshAir', puffs(room, 'marshAir') + 1);
}, { order: 7 });

// What a room projects while a gas is thick in it (rule 72): the thickest's colour.
export function gasColor(room) {
  const thickOnes = gasesIn(room).filter((k) => thick(room, k)).sort((a, b) => puffs(room, b) - puffs(room, a));
  return thickOnes.length ? rowOf(thickOnes[0]).color : null;
}
export { gasesIn };
