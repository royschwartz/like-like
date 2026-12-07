// Fire (part 01 rules 49 to 56, table 3.9), per square: `room.fire[i]` is the turns a square has
// left to burn, -1 for a fire that does not go out (burning water, a wall of fire, a hearth).
//
// Each turn on the level you are on, each burning square tries each of the four beside it that
// holds fuel, at that fuel's chance (doubled downwind in a draught, halved upwind), and crosses a
// passage only where fuel lies just inside both rooms. A square burns its turns and leaves what its
// fuel leaves (ash; a thorny wall a charred wall whose thorns grow back in a day). Nothing burns on
// water or anything wet, sand, salt, ash, tile, bare rock or ice. Fire gives light (light.js) and
// smoke (gas.js), puts nothing out but is put out by water. Things lying on a burning square that
// burn (cloth, paper, rope, wood) are gone.
//
// You: stepping onto a burning square, or standing on one, a burning blow of 2 and you catch fire
// (unless you are wet); burning, 1 hp a turn until water, a soaking, or `put out the flames` (a
// turn and 2 energy). Beside three or more burning squares, 1 hp a turn. Animals do not walk into
// fire (the `blocks` hook) and are burnt where it reaches them. `burn` puts a flame in your hands
// to fuel beside you.

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { KINDS, defineAbility, defineAim, on, emit } from '../../core/hooks.js';
import { currentRoom, setTerrain, DIRS, OPP } from '../../core/world.js';
import { rngOf } from '../../core/state.js';
import { say, canSay } from '../../core/log.js';
import { endTurn } from '../../core/turn.js';
import { float } from '../../rng.js';
import { apply, harm, spend, hasCondition } from '../body/api.js';
import { animalsIn } from '../animals/api.js';
import { looseIn, kindOf, setLit, held, heldTorch } from '../items/api.js';
import { WATERS, plain, waterTerrain } from './terrain.js';
import { later, you, roomEnv, idx, xy, FOUR, EIGHT, arrivalOf, onGrid, levelOf, beyond } from './state.js';
import { youAreWet, thingWet } from './water.js';
import { flameInHand } from './lanterns.js';
import { lets } from './passages.js';
import { wallOf, setWall } from './walls.js';

const F = () => CONFIG.environment.fire;
const T = TEXT.environment;

// The fuel a square holds now, or null: its row in CONFIG.environment.fire.fuels. Reeds burn only
// once no water lies beside them.
export function fuelAt(room, i) {
  const t = wallOf(room, i) === 'thorny' ? 'thornyWall' : room.t[i];
  const fuel = F().fuels[t];
  if (!fuel) return null;
  if (fuel.dry) {
    const [x, y] = xy(i);
    if (EIGHT.some(([dx, dy]) => onGrid(x + dx, y + dy) && WATERS[room.t[idx(x + dx, y + dy)]])) return null;
  }
  return fuel;
}
export const isBurning = (room, i) => room?.fire?.[i] != null;
export const burningIn = (room) => Object.keys(room?.fire ?? {}).length;

// Set square i of a room alight: it burns its fuel's turns (-1: for good). Black water becomes
// burning water, for good. What was there is gone once it burns out. Returns whether it caught.
export function ignite(g, room, i, ev = []) {
  if (isBurning(room, i)) return false;
  const fuel = fuelAt(room, i);
  if (!fuel) return false;
  room.fire ??= {};
  if (fuel.leaves === 'burningWater') {
    setTerrain(room, i, 'burningWater');
    room.fire[i] = -1;
  } else room.fire[i] = fuel.burns;
  emit('environment.ignited', g, room, i, ev);
  return true;
}

// Put square i's fire out (water, sand thrown on it): it leaves what its fuel leaves, as if burnt
// out, but a lasting fire stays where it rides (burning water is never put out: rule 55).
export function quench(g, room, i) {
  if (!isBurning(room, i) || room.t[i] === 'burningWater') return false;
  delete room.fire[i];
  return true;
}

// A flame put to something: a lit thing landing on square i (a thrown torch, part 07) lights it
// one time in two (rule 50). For items' throw to call.
export function kindle(g, room, x, y, ev = []) {
  if (float(rngOf(g, 'environment.fire')) >= F().thrownLights) return false;
  return ignite(g, room, idx(x, y), ev);
}

// Burnt out: the fuel's leavings. A thorny wall is a charred cave wall, its thorns back in a day.
function burnOut(g, room, i) {
  const fuel = fuelAt(room, i) ?? F().fuels[room.t[i]];
  delete room.fire[i];
  if (!fuel || fuel.burns < 0) return;
  if (wallOf(room, i) === 'thorny') {
    setWall(room, i, null);
    roomEnv(room).regrow[i] = { wall: 'thorny', at: g.turn + F().regrow };
    return;
  }
  setTerrain(room, i, fuel.leaves ?? 'floor');
  if (room.grassAt && i in room.grassAt) delete room.grassAt[i];
}

// What lies on a burning square and burns is gone: cloth, paper, rope, wood.
function burnThings(room, i) {
  const loose = looseIn(room);
  const [x, y] = xy(i);
  for (const it of loose.slice()) {
    if (it.x !== x || it.y !== y) continue;
    const burns = KINDS.items[it.key]?.burns ?? (F().burnsKinds.includes(kindOf(it.key)) || F().burnsKeys.includes(it.key));
    if (burns) loose.splice(loose.indexOf(it), 1);
  }
}

// The way the draught blows through a room: the side it comes in by and the side it leaves, or null.
const windOf = (g, room) => levelOf(g, room).sys?.environment?.draught?.through?.[room.id] ?? null;

// One turn of every fire on a level: spread, burn, and burn out.
function fireTurn(g, level, ev) {
  const r = rngOf(g, 'environment.fire');
  const catching = [];
  for (const room of level.rooms) {
    if (!room.fire) continue;
    const wind = windOf(g, room);
    for (const k of Object.keys(room.fire).map(Number)) {
      const [x, y] = xy(k);
      FOUR.forEach(([dx, dy], n) => {
        const [nx, ny] = [x + dx, y + dy];
        if (!onGrid(nx, ny)) return;
        const j = idx(nx, ny);
        const t = room.t[j];
        // a passage: across it only where fuel lies just inside both rooms
        if (KINDS.terrain[t]?.passage) {
          const d = DIRS[n];
          const other = beyond(level, room, d);
          const pass = room.pass?.[d];
          if (!other || !pass || !lets(pass, 'fire')) return;
          const a = idx(...arrivalOf(OPP[d]));
          if (fuelAt(other, a) && !isBurning(other, a)) catching.push([other, a, fuelAt(other, a).catches]);
          return;
        }
        const fuel = fuelAt(room, j);
        if (!fuel || isBurning(room, j)) return;
        let p = fuel.catches;
        if (wind) {
          const d = DIRS[n];
          if (d === wind.to) p *= F().wind.down;
          else if (d === wind.from) p *= F().wind.up;
        }
        catching.push([room, j, p]);
      });
    }
  }
  for (const [room, j, p] of catching) if (float(r) < p) ignite(g, room, j, ev);
  for (const room of level.rooms) {
    if (!room.fire) continue;
    for (const k of Object.keys(room.fire).map(Number)) {
      // water on it puts it out
      if (WATERS[room.t[k]] && room.t[k] !== 'burningWater') {
        quench(g, room, k);
        emit('environment.steam', g, room, 1, ev);
        continue;
      }
      burnThings(room, k);
      // a fire that burns on a fixture's square (rare) or a lasting one stays as it is
      if (room.fire[k] < 0) continue;
      room.fire[k]--;
      if (room.fire[k] <= 0) burnOut(g, room, k);
    }
    if (!Object.keys(room.fire).length) room.fire = null;
    // animals standing in fire are burnt
    for (const a of animalsIn(room).slice()) if (isBurning(room, idx(a.x, a.y))) harm(g, a, { much: F().blow, kind: 'burning', by: 'world' }, ev);
  }
  // ice beside fire melts in a few turns, to the water under it (3.2)
  for (const room of level.rooms) {
    if (!room.fire) continue;
    room.t.forEach((t, i) => {
      if (t !== 'ice') return;
      const [x, y] = xy(i);
      if (!FOUR.some(([dx, dy]) => onGrid(x + dx, y + dy) && isBurning(room, idx(x + dx, y + dy)))) return;
      const E = roomEnv(room);
      E.melting ??= {};
      E.melting[i] = (E.melting[i] ?? 0) + 1;
      if (E.melting[i] < F().melts) return;
      delete E.melting[i];
      setTerrain(room, i, waterTerrain(room.water?.under ?? 'cold', 'deep'));
    });
  }
  // what was charred grows back
  for (const room of level.rooms) {
    const E = roomEnv(room);
    for (const [k, gr] of Object.entries(E.regrow)) {
      if (g.turn < gr.at) continue;
      if (isBurning(room, Number(k))) continue;
      if (gr.wall) setWall(room, Number(k), gr.wall);
      else setTerrain(room, Number(k), gr.t);
      delete E.regrow[k];
    }
  }
}
on('turn.world', (g, ev) => fireTurn(g, g.level, ev), { order: -10 });

// ---- you and fire ------------------------------------------------------------------------------------

// On fire: one record, the body's condition 'burning' (review fixes: the environment kept a flag
// of its own, which neither a death nor the body's smothering cleared, so you woke on fire).
export const onFire = (g) => (g.body ? hasCondition(g, g, 'burning') : !!you(g).burning);

// You catch fire, unless you are wet (rule 52; part 08's burning).
export function catchFire(g, ev) {
  if (youAreWet(g)) return false;
  if (onFire(g)) return false;
  apply(g, g, { line: 'burning', does: 'adds', source: 'environment.fire' }, { ev });
  if (!g.body) you(g).burning = true;
  later(g, T.log.onFire, 'bad');
  return true;
}
// A burning blow: off your hp, kind 'burning'.
export function burnYou(g, much, ev) {
  harm(g, g, { much, kind: 'burning', by: 'world' }, ev);
}
// The flames on you put out.
export function putOutYou(g, ev) {
  if (!onFire(g)) return;
  you(g).burning = false;
  apply(g, g, { line: 'burning', does: 'lifts' }, { ev });
  later(g, T.log.fireOut, 'plain');
}

// Stepping onto a burning square: you catch fire, and the turn's burning blow follows (turn.you).
on('stepped', (g, room, x, y, ev) => {
  if (!isBurning(room, idx(x, y))) return;
  if (canSay(g, T.log.burned)) say(g, T.log.burned, 'bad');
  catchFire(g, ev);
}, { order: 6 });

// Each turn: standing in fire burns; beside three or more burning squares, 1 hp; burning, 1 hp,
// until water or wet puts it out.
on('turn.you', (g, ev) => {
  const room = currentRoom(g);
  const i = idx(g.x, g.y);
  if (onFire(g) && (youAreWet(g) || WATERS[room.t[i]] && room.t[i] !== 'burningWater')) putOutYou(g, ev);
  if (isBurning(room, i)) {
    burnYou(g, F().blow, ev);
    catchFire(g, ev);
  }
  // burning on open ground: the body's own turn takes its 1 hp (skin.js), once
  const near = EIGHT.filter(([dx, dy]) => onGrid(g.x + dx, g.y + dy) && isBurning(room, idx(g.x + dx, g.y + dy))).length;
  if (near >= F().beside) burnYou(g, 1, ev);
  // a lit torch held on a burning square or beside fire stays lit; a wet one will not catch
}, { order: 16 });

// Animals do not walk into fire.
on('blocks', (g, room, x, y, who) => who !== g && isBurning(room, idx(x, y)));

// Putting out the flames on you: a turn and 2 energy (part 08's burning).
defineAbility({
  id: 'environment.smother',
  color: 'red', // activity, the animal: the body acting for itself
  order: 5,
  offered: (g) => onFire(g),
  label: () => T.ability.smother,
  run: (g, ev) => {
    spend(g, g, F().smother, 'smother');
    putOutYou(g, ev);
    endTurn(g, ev);
  },
});

// ---- burn: a flame in your hands put to fuel beside you (rule 50) -----------------------------------

// The squares beside you whose fuel would catch from your flame.
function fuelBeside(g) {
  const room = currentRoom(g);
  return EIGHT.map(([dx, dy]) => [g.x + dx, g.y + dy]).filter(([x, y]) => onGrid(x, y) && fuelAt(room, idx(x, y)) && !isBurning(room, idx(x, y)));
}
const canBurn = (g) => flameInHand(g) && !thingWet(g, held(g)) && fuelBeside(g).length > 0;
function burnAt(g, x, y, ev) {
  const room = currentRoom(g);
  ignite(g, room, idx(x, y), ev);
  say(g, T.log.lit, 'plain');
  endTurn(g, ev);
}
defineAbility({
  id: 'environment.burn',
  color: 'red', // activity; its bad face, criminal violence
  order: 52,
  offered: canBurn,
  label: () => T.ability.burn,
  run: (g, ev) => {
    const spots = fuelBeside(g);
    if (spots.length === 1) return burnAt(g, ...spots[0], ev);
    g.aiming = { by: 'environment.burn' };
  },
});
// With more than one square to burn, the next tap says which.
defineAim('environment.burn', {
  path: (g, x, y) => (fuelBeside(g).some(([a, b]) => a === x && b === y) ? [{ x, y }] : []),
  at: (g, x, y, ev) => {
    g.aiming = null;
    if (fuelBeside(g).some(([a, b]) => a === x && b === y)) burnAt(g, x, y, ev);
  },
});

// A torch in your hands lit at fire or embers beside you (embers: "a torch can be lit", 3.2).
const fireBeside = (g) => {
  const room = currentRoom(g);
  return EIGHT.some(([dx, dy]) => onGrid(g.x + dx, g.y + dy) && (isBurning(room, idx(g.x + dx, g.y + dy)) || room.t[idx(g.x + dx, g.y + dy)] === 'embers'))
    || room.t[idx(g.x, g.y)] === 'embers';
};
defineAbility({
  id: 'environment.kindle',
  color: 'light-yellow', // active intelligence: the lantern's, as the torch's own lighting
  order: 51,
  offered: (g) => {
    const torch = heldTorch(g);
    return !!torch && !torch.lit && !thingWet(g, torch) && (torch.burnt ?? 0) < CONFIG.items.torch.burns && fireBeside(g);
  },
  label: () => T.ability.kindle,
  run: (g, ev) => {
    setLit(heldTorch(g), true);
    endTurn(g, ev);
  },
});

// Embers relight fuel laid beside them, and a lasting fire too (rule 55): each turn, the fuel
// beside them may catch as from fire.
on('turn.world', (g, ev) => {
  const r = rngOf(g, 'environment.fire');
  for (const room of g.level.rooms) {
    room.t.forEach((t, i) => {
      if (t !== 'embers') return;
      const [x, y] = xy(i);
      for (const [dx, dy] of FOUR) {
        if (!onGrid(x + dx, y + dy)) continue;
        const j = idx(x + dx, y + dy);
        const fuel = fuelAt(room, j);
        if (fuel && !isBurning(room, j) && float(r) < fuel.catches / 4) ignite(g, room, j, ev);
      }
    });
  }
}, { order: -11 });

// Lasting fires as the level is made: burning water burns for good; a passage that is a wall of
// fire is fire across its gap.
on('levelBuilt', (g, level) => {
  for (const room of level.rooms) {
    room.t.forEach((t, i) => {
      if (t === 'burningWater') {
        room.fire ??= {};
        room.fire[i] = -1;
      }
    });
  }
});

// Drawn: fire over a burning square (drawing 29, its larger tongue, red); embers show red only where
// nothing else lights.
on('cell', (g, room, i, cell) => {
  // (burning water draws its own flames, in flame over its red: wave A merge, red on red was lost)
  if (isBurning(room, i) && room.t[i] !== 'burningWater') (cell.over ??= []).unshift({ char: '^', drawing: 29, color: 'red' });
  if (room.t[i] === 'embers' && !room.lanterns?.some((l) => l.lit !== false) && !burningIn(room) && !(room === currentRoom(g) && heldTorch(g)?.lit)) {
    cell.glyph = { ...cell.glyph, color: 'red' };
  }
});

// Holding on a burning square: "fire", and what burns.
on('readout', (g, room, i) => {
  if (!isBurning(room, i) || room.t[i] === 'burningWater') return null;
  const ground = TEXT.environment.ground[room.t[i]] ?? (room.t[i] === 'grass' ? TEXT.readout.ground.grass : null);
  return plainFire([T.fixture.fire, ground].filter(Boolean));
}, { order: -5 });
const plainFire = (parts) => plain('fire', parts);
