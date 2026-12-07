// The animals in wave A's world (the wave B creatures merge). What the natures ask of other systems
// through their named hooks is answered here, through those systems' apis:
//   'animals.fire'    fire on a square (the phoenix, the useless bull): the environment's ignite, or,
//                     on ground with no fuel, a fire of the nature's own turns
//   'animals.ash'     ash where the phoenix burned, and worms in it, once its fire is out (life's)
//   'animals.douse'   a lantern put out (the green lion)
//   'animals.gas'     bad air let go in a room (the circular serpent's poison air: the fume)
//   'animals.saw'     thorns cut down where the playful beast goes (the environment's cutThorns)
//   'animals.cleanse' a room's foul water plain for a day, and the taint of what lives in it lifted
//   'animals.root'    what was buried comes up where the earthly pig roots (the items' hidden)
//   'animals.drag'    the great fish drags you a square into deep water (the environment's stroke)
// And what the world does to an animal each turn, on the level you are on: a body that neither swims
// nor flies in deep water, or in air that is no air, holds its breath and then drowns a point a
// turn, and climbs out where it can; strong water bites what stands in it as it bites you; deep
// running water carries what does not swim downstream a square a turn (part 01 rule 34).
// Claude's, provisional.

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { terrainGrid } from '../../grid.js';
import { NEIGHBOURS, chebyshev, isStep } from '../../path.js';
import { KINDS, emit, on } from '../../core/hooks.js';
import { currentRoom, mayStand, setTerrain, terrainKind, blockerAt, STEP } from '../../core/world.js';
import { apply, harm } from '../body/api.js';
import { looseIn, gain, canCarry, layDown } from '../items/api.js';
import { addHelpings } from '../life/api.js';
import {
  ignite, isBurning, lanternOn, release, cutThorns, waterKindAt, waterTerrain, WATERS, touches, thick,
} from '../environment/api.js';
import { st, rs, seeing, forget } from './state.js';
import { BESIDE_LORDS } from './kinds.js';
import { wakeAnimal } from './animal.js';
import { animalsIn, rowOf, movesOf, fliesNow, isWater, isDeep } from './animal.js';
import { tell } from './blows.js';

const C = () => CONFIG.animals;
const inGrid = (room, x, y) => {
  const { size } = terrainGrid(room.t);
  return x >= 0 && y >= 0 && x < size && y < size;
};

// ---- the natures' hooks -------------------------------------------------------------------------

on('animals.fire', (g, room, x, y, turns, ev = []) => {
  if (!inGrid(room, x, y)) return;
  const i = terrainGrid(room.t).idx(x, y);
  if (isBurning(room, i) || ignite(g, room, i, ev)) return;
  // no fuel there: a fire of the nature's own (its dung, its own body), on open dry ground only
  const k = terrainKind(room.t[i]);
  if (!k.walk || k.passage || k.bump || isWater(room, i)) return;
  (room.fire ??= {})[i] = turns;
  emit('environment.ignited', g, room, i, ev);
  forget(room);
});

on('animals.ash', (g, room, x, y) => {
  if (!inGrid(room, x, y)) return;
  const R = rs(room);
  (R.ashAt ??= []).push(terrainGrid(room.t).idx(x, y));
});

on('animals.douse', (g, room, x, y) => {
  const l = lanternOn(room, terrainGrid(room.t).idx(x, y));
  if (!l || l.lit === false) return;
  l.lit = false;
  forget(room);
});

// The part 03 gases by the names the natures use, where they are not a row of KINDS.gases.
const GAS_OF = { poison: 'fume' };
on('animals.gas', (g, room, kind, turns, ev = []) => {
  const gas = KINDS.gases[kind] ? kind : GAS_OF[kind] ?? 'fume';
  release(g, room, gas, CONFIG.environment.gas.dose, ev);
});

on('animals.saw', (g, room, x, y) => {
  if (!inGrid(room, x, y)) return;
  const { idx } = terrainGrid(room.t);
  let cut = false;
  for (const [dx, dy] of [[0, 0], ...NEIGHBOURS]) {
    if (inGrid(room, x + dx, y + dy) && cutThorns(g, room, idx(x + dx, y + dy))) cut = true;
  }
  if (cut) forget(room);
});

on('animals.cleanse', (g, room) => {
  const squares = [];
  room.t.forEach((t, i) => {
    const w = WATERS[t];
    if (w?.kind !== 'foul') return;
    setTerrain(room, i, waterTerrain('plain', w.depth, !!w.running));
    squares.push(i);
  });
  const R = rs(room);
  const was = room.water?.kind === 'foul';
  if (was) room.water.kind = 'plain';
  if (squares.length || was) R.cleansed = { until: g.turn + C().day, squares, was };
  // "that water · any taint or poison · lifts · a day": what lives in its water is clean again
  for (const s of room.stocks ?? []) if (s.taint && [].concat(s.on ?? []).some((on) => WATERS[on])) delete s.taint;
  forget(room);
});

on('animals.root', (g, room, x, y) => {
  for (const it of looseIn(room)) if (it.hidden && it.x === x && it.y === y) delete it.hidden;
});

on('animals.drag', (g, room, x, y, ev = []) => {
  if (room !== currentRoom(g)) return;
  const { idx } = terrainGrid(room.t);
  const { m } = seeing(g, room);
  let best = null;
  for (const [dx, dy] of NEIGHBOURS) {
    const [nx, ny] = [g.x + dx, g.y + dy];
    if (!inGrid(room, nx, ny) || !isStep(m.corner, g.x, g.y, nx, ny)) continue;
    const i = idx(nx, ny);
    if (!isDeep(room, i) || !terrainKind(room.t[i]).walk || blockerAt(g, room, nx, ny)) continue;
    const d = chebyshev(nx, ny, x, y);
    if (!best || d < best.d) best = { x: nx, y: ny, d };
  }
  if (!best) return;
  [g.x, g.y] = [best.x, best.y];
  ev.push({ type: 'thrown', x: g.x, y: g.y });
  tell(g, TEXT.animals.log.dragged, 'bad');
  emit('stepped', g, room, g.x, g.y, ev);
});

// ---- what the world does to them, each turn ----------------------------------------------------

// No air for it on its square: deep water it can neither swim nor fly out of, or a gas that is no
// air touching it (dead air; smoke where it is thick). Gas-proof kinds breathe anything.
function airless(g, room, a, i) {
  if (isDeep(room, i) && !movesOf(a).includes('swims') && !fliesNow(g, a)) return 'water';
  if (rowOf(a).gasProof || movesOf(a).includes('swims')) return null;
  for (const [gas, n] of Object.entries(room.gas ?? {})) {
    if (!(n > 0)) continue;
    const row = KINDS.gases[gas] ?? {};
    if ((row.noAir && touches(room, gas, i)) || (row.thickNoAir && thick(room, gas))) return 'air';
  }
  return null;
}

// Out of the deep water onto the nearest square beside it that is not, if it may stand there.
function climbOut(g, room, a) {
  const { m } = seeing(g, room);
  const { idx } = terrainGrid(room.t);
  for (const [dx, dy] of NEIGHBOURS) {
    const [x, y] = [a.x + dx, a.y + dy];
    if (!inGrid(room, x, y) || !isStep(m.corner, a.x, a.y, x, y) || isDeep(room, idx(x, y))) continue;
    if (!mayStand(g, room, x, y, a)) continue;
    [a.x, a.y] = [x, y];
    return true;
  }
  return false;
}

// The way deep running water runs in a room: the level file's `water.flow` (a side), else along the
// longer spread of its running squares, east or south. Claude's, provisional.
function downstream(room) {
  if (room.water?.flow && STEP[room.water.flow]) return STEP[room.water.flow];
  const { size } = terrainGrid(room.t);
  const xs = [];
  const ys = [];
  room.t.forEach((t, i) => {
    if (!WATERS[t]?.running) return;
    xs.push(i % size);
    ys.push(Math.floor(i / size));
  });
  if (!xs.length) return null;
  return Math.max(...xs) - Math.min(...xs) >= Math.max(...ys) - Math.min(...ys) ? STEP.e : STEP.s;
}

on('turn.animals', (g, ev) => {
  if (!g.level) return;
  const W = CONFIG.environment.water;
  for (const room of g.level.rooms) {
    const R = room.sys?.animals;
    // the phoenix's ash, once its fire is out: ash, with worms in it
    if (R?.ashAt?.length) {
      R.ashAt = R.ashAt.filter((i) => {
        if (isBurning(room, i)) return true;
        const k = terrainKind(room.t[i]);
        if (k.walk && !k.passage && !WATERS[room.t[i]]) setTerrain(room, i, 'ash');
        addHelpings(room, 'worms', C().ashWorms, { on: ['ash'] });
        return false;
      });
    }
    // the flesh animal's clean water fouls again after a day
    if (R?.cleansed && g.turn >= R.cleansed.until) {
      for (const i of R.cleansed.squares) {
        const w = WATERS[room.t[i]];
        if (w?.kind === 'plain') setTerrain(room, i, waterTerrain('foul', w.depth, !!w.running));
      }
      if (R.cleansed.was && room.water) room.water.kind = 'foul';
      R.cleansed = null;
    }
    const animals = animalsIn(room);
    if (!animals.length) continue;
    const { idx } = terrainGrid(room.t);
    for (const a of animals.slice()) {
      const s = st(a);
      if (s.below || a.hp <= 0) continue;
      const i = idx(a.x, a.y);
      // its breath
      const none = airless(g, room, a, i);
      if (!none) s.breath = 0;
      else {
        if (none === 'water' && !a.asleep && climbOut(g, room, a)) {
          s.breath = 0;
          continue;
        }
        s.breath = (s.breath ?? 0) + 1;
        if (s.breath > C().breath) {
          // drowned or smothered: no blood shed (life's corpses, the hide's grade)
          (a.sys.life ??= {}).bloodless = true;
          harm(g, a, { much: 1, by: 'world' }, ev);
          if (!animalsIn(room).includes(a)) continue;
        }
      }
      // strong water bites the legs of whatever stands in it (3.4)
      if (waterKindAt(room, i) === 'strong' && g.turn % W.strong === 0) {
        const { took } = apply(g, a, { line: 'leg', does: 'adds', much: 'slight', kind: 'burning', long: 'healed', source: 'environment.strong' }, { ev });
        if (!took) harm(g, a, { much: 1, kind: 'burning', by: 'world' }, ev);
        if (!animalsIn(room).includes(a)) continue;
      }
      // deep running water carries what does not swim
      const w = WATERS[room.t[i]];
      if (w?.running && w.depth === 'deep' && !movesOf(a).includes('swims') && !fliesNow(g, a)) {
        const d = downstream(room);
        if (!d) continue;
        const [x, y] = [a.x + d[0], a.y + d[1]];
        if (!inGrid(room, x, y) || !isWater(room, idx(x, y)) || !terrainKind(room.t[idx(x, y)]).walk) continue;
        if (blockerAt(g, room, x, y) || (room === currentRoom(g) && g.x === x && g.y === y)) continue;
        [a.x, a.y] = [x, y];
      }
    }
  }
}, { order: -10 });

// ---- magic and daily life (the wave B merge) ----------------------------------------------------------

// The wild heart (part 02): enraged for its turns, it wakes and goes for the nearest thing it can
// fight (mind.js's isEnraged).
on('magic.enraged', (g, a, turns) => {
  if (!a || a === g || !a.kind) return;
  st(a).enragedUntil = Math.max(st(a).enragedUntil ?? -1, g.turn + turns);
  if (a.asleep) wakeAnimal(g, a);
});

// The birth of the seed on an animal that bears something (part 03 rule 41: the goat's milk, the
// sheep's fleece): what it would give comes now, into your hands or onto your square, carrying the
// slip's taint; then it bears nothing for ~1000 turns. Asked first (`ask`) whether it bears at all.
const BEARS = { milk: 'milk', shear: 'fleece' };
on('magic.bear', (g, o, ev) => {
  const a = o?.animal;
  const key = a && BEARS[rowOf(a)?.friend];
  if (!key) return null;
  if (o.ask) return !((st(a).bornUntil ?? -1) > g.turn);
  st(a).bornUntil = g.turn + (KINDS.acts?.birthOfSeed?.barren ?? 1000);
  if (!KINDS.items[key]) return true;
  const it = { key, of: a.kind, ...(o.taint && { taint: o.taint }) };
  if (canCarry(g, key)) gain(g, it, TEXT.animals.log[key === 'milk' ? 'milked' : 'sheared'], 'good');
  else layDown(currentRoom(g), it, g.x, g.y);
  return true;
});

// A home spoiled (part 05 rule 29) that the creatures keep: the kinds that live beside the lords
// (BESIDE_LORDS, `lordProof`) stay in a room a lord haunts, as levels 11 and 12 have them.
on('life.spoiled', (g, a, room, cause) => (cause === 'haunted' && (rowOf(a)?.lordProof || BESIDE_LORDS.includes(a.kind)) ? true : null));
