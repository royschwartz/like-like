// Breaking through (part 01 rule 18) and clearing thorns (rule 12).
//
// With a pickaxe in your hands, standing just inside the middle of a wall with a room beyond it
// that has no way through to you, you can dig through: a winding wall in 20 turns, a cave wall in
// twice that, the thin wall of a secret passage in 10; 4 energy, loud. It leaves a new passage one
// square wide (spec/opus-levels.md has pickaxes on levels 4 and 8, and a secret passage on level 4).
// Built and crystalline walls never break. A thorny wall is a cave wall under its thorns.
//
// With a blade in your hands, thorns or brambles beside you, or a thorn-choked passage, are cut
// back: in 2 turns with a machete or a sickle, 6 with any other blade. A cleared square grows back
// in a day.

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { KINDS, defineAbility, on } from '../../core/hooks.js';
import { currentRoom, setTerrain, noise, DIRS, OPP } from '../../core/world.js';
import { say, canSay } from '../../core/log.js';
import { endTurn } from '../../core/turn.js';
import { spend } from '../body/api.js';
import { held } from '../items/api.js';
import { idx, EIGHT, onGrid, gapOf, arrivalOf, levelOf, roomEnv } from './state.js';
import { changePassage, setGap, pickaxeInHand } from './passages.js';
import { wallOf } from './walls.js';

const T = TEXT.environment;
// what a wall square is to a pickaxe: a cave wall, a winding wall; built, crystalline and thorny
// walls (under their thorns) are not dug
const digsAs = (room, i) => {
  const t = room.t[i];
  if (t === 'spring') return 'winding';
  if (t !== 'wall' || room.style === 'tiled') return null;
  const make = wallOf(room, i);
  return make === 'winding' ? 'winding' : make ? null : 'cave';
};

// The side you could dig through from where you stand: { d, other, thin } or null.
function digSide(g) {
  if (!pickaxeInHand(g)) return null;
  const room = currentRoom(g);
  const level = levelOf(g, room);
  for (const d of DIRS) {
    const [ax, ay] = arrivalOf(d);
    if (ax !== g.x || ay !== g.y) continue;
    const pass = room.pass?.[d];
    const gx = room.gx + (d === 'e' ? 1 : d === 'w' ? -1 : 0);
    const gy = room.gy + (d === 's' ? 1 : d === 'n' ? -1 : 0);
    if (gx < 0 || gy < 0 || gx > 2 || gy > 2) continue;
    const other = level.places[gy * 3 + gx];
    if (!other || other.kind === 'throneRoom' || room.kind === 'throneRoom') continue;
    if (pass?.kind === 'secret') return { d, other, pass, turns: CONFIG.environment.dig.thin };
    if (pass) continue;
    const [a, b] = [digsAs(room, idx(...gapOf(d))), digsAs(other, idx(...gapOf(OPP[d])))];
    if (!a || !b) continue;
    const kind = a === 'cave' || b === 'cave' ? 'cave' : 'winding';
    return { d, other, pass: null, turns: CONFIG.environment.dig[kind] };
  }
  return null;
}

defineAbility({
  id: 'environment.dig',
  color: 'black', // the fertile dark: work in the depths
  order: 72,
  offered: (g) => !!digSide(g),
  label: () => T.ability.dig,
  run: (g, ev) => {
    const at = digSide(g);
    if (!at) return;
    const room = currentRoom(g);
    const level = levelOf(g, room);
    spend(g, g, CONFIG.environment.dig.energy, 'dig');
    noise(g, { room: room.id, x: g.x, y: g.y, loud: CONFIG.environment.noise.loud }, ev);
    for (let k = 0; k < at.turns; k++) {
      const t = endTurn(g, ev);
      if (t.died || g.event) return;
    }
    if (at.pass) changePassage(level, at.pass, 'open', ev);
    else {
      const pass = { kind: 'open', a: room.id, b: at.other.id, side: at.d, dug: true };
      room.nb[at.d] = at.other.id;
      at.other.nb[OPP[at.d]] = room.id;
      room.pass[at.d] = pass;
      at.other.pass[OPP[at.d]] = pass;
      level.passages.push(pass);
      setGap(level, pass);
      setTerrain(room, idx(...gapOf(at.d)), 'door');
      setTerrain(at.other, idx(...gapOf(OPP[at.d])), 'door');
    }
    if (canSay(g, T.log.dugThrough)) say(g, T.log.dugThrough, 'plain');
  },
});

// ---- cutting thorns ----------------------------------------------------------------------------------
const BLADES = new Set(['machete', 'sickle']);
const bladeInHand = (g) => {
  const it = held(g);
  return it && KINDS.items[it.key]?.blow?.kind === 'sharp' ? it : null;
};
// What you could cut beside you: a square of thorns or brambles, or a thorn-choked passage.
function cuttable(g) {
  if (!bladeInHand(g)) return null;
  const room = currentRoom(g);
  for (const [dx, dy] of EIGHT) {
    const [x, y] = [g.x + dx, g.y + dy];
    if (!onGrid(x, y)) continue;
    const i = idx(x, y);
    const t = room.t[i];
    if (t === 'thorns' || t === 'brambles') return { i, t };
    if (t === 'thornGap') {
      const d = DIRS.find((s) => idx(...gapOf(s)) === i);
      if (d && room.pass?.[d]?.kind === 'thorns') return { i, t, d };
    }
  }
  return null;
}
defineAbility({
  id: 'environment.cut',
  color: 'deep-green', // nourishing nature; its bad face, being swallowed
  order: 57,
  offered: (g) => !!cuttable(g),
  label: () => TEXT.environment.ability.cut,
  run: (g, ev) => {
    const c = cuttable(g);
    if (!c) return;
    const turns = BLADES.has(bladeInHand(g).key) ? 2 : 6;
    for (let k = 0; k < turns; k++) {
      const t = endTurn(g, ev);
      if (t.died || g.event) return;
    }
    const room = currentRoom(g);
    const regrow = g.turn + CONFIG.environment.ground.regrow;
    if (c.d) {
      const pass = room.pass[c.d];
      changePassage(levelOf(g, room), pass, 'open', ev);
      pass.regrow = { kind: 'thorns', at: regrow };
    } else cutThorns(g, room, c.i);
  },
});
// A square of thorns or brambles cut down to dirt, growing back in a day (rule 12). Returns whether
// there was one. Yours above, and the playful beast's (animals.saw: the wave B creatures merge).
export function cutThorns(g, room, i) {
  const t = room.t[i];
  if (t !== 'thorns' && t !== 'brambles') return false;
  setTerrain(room, i, 'floor');
  roomEnv(room).regrow[i] = { t, at: g.turn + CONFIG.environment.ground.regrow };
  return true;
}
// A thorn-choked passage cut back grows back in a day.
on('turn.world', (g, ev) => {
  for (const pass of g.level.passages) {
    if (!pass.regrow || g.turn < pass.regrow.at) continue;
    changePassage(g.level, pass, pass.regrow.kind, ev);
    delete pass.regrow;
  }
});
