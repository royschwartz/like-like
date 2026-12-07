// Essence as gas (part 04 rules 8, 9, 21): a gas of each colour is a row of the environment's
// KINDS.gases (part 01: "a matter essence can be a row too"), so it hangs, drifts, sinks and fades
// by the environment's rules: deep blue heavy (it sinks down holes and stairs), light blue light (it
// hangs twice as long and never sinks), the rest level. A dose of gas is the environment's dose of
// puffs. A canister lets out its dose in its room; a tank all it holds at once, which the
// environment spreads (two doses reach a room beside, four the level). Each breather takes the
// gas's weight on entering and again every 10 turns, asking the question each time; a cloth mask
// halves it, a gas mask stops it (the items' guards). Whoever lets out a canister with the
// guardian stone in it takes nothing from it. A burnt plant gives smoke of its vapour, a step
// weaker, thin. Claude's, provisional.

import { CONFIG } from '../../config.js';
import { KINDS, defineKinds, on, first } from '../../core/hooks.js';
import { currentRoom } from '../../core/world.js';
import { rngOf } from '../../core/state.js';
import { float } from '../../rng.js';
import { guards, breatheGas } from '../items/api.js';
import { animalsIn } from '../animals/api.js';
import { release, puffs, touches } from '../environment/api.js';
import { COLOURS } from './colours.js';
import { mr, idx, ms } from './state.js';
import { dose } from './dose.js';
import { givesOf, isEssence } from './potions.js';
import { learn } from './record.js';

const C = () => CONFIG.matter;
// The gas key of a colour: essenceRed, essenceDeepGreen...
export const gasKey = (color) => `essence${color.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join('')}`;
const COLOR_OF = Object.fromEntries(COLOURS.map((c) => [gasKey(c), c]));
export const isEssenceGas = (key) => key in COLOR_OF;

defineKinds('gases', COLOURS.map((color) => ({
  key: gasKey(color),
  color,
  wisp: color,
  weight: color === 'deep-blue' ? 'heavy' : color === 'light-blue' ? 'light' : 'level',
  fades: color === 'light-blue' ? 30 : 15,
  essence: true,
})));

// Let a gas of an essence go in a room: `doses` doses at `strength`.
export function letOut(g, room, color, strength, doses, ev = [], { spared = false } = {}) {
  const D = CONFIG.environment.gas.dose;
  const key = gasKey(color);
  const M = mr(room);
  const was = M.airs[key];
  const S = C().strengths;
  M.airs[key] = was && S.indexOf(was) > S.indexOf(strength) ? was : strength;
  release(g, room, key, Math.max(1, Math.round(doses * D)), ev);
  // a tank's gas spreads to rooms beside: they hold it at the same strength
  for (const r of g.levels?.[room.depth]?.rooms ?? []) if (r !== room && puffs(r, key) > 0) mr(r).airs[key] ??= strength;
  if (spared) ms(g).spared = { key, until: g.turn + 60 };
  ms(g).breathedAt ??= {};
  delete ms(g).breathedAt[key];
}

// A canister's or a tank's valve opened (the items' page): the gas in it goes into the room.
on('items.gas', (g, { room, gas }, ev) => {
  if (!isEssence(gas)) return;
  const spared = gas.stone === 'guardianStone';
  for (const p of givesOf(gas)) letOut(g, room, p.color, p.strength, p.n, ev, { spared });
});
// The dark stone: a dose poured into water goes up as gas over the room.
on('matter.gasUp', (g, room, x, y, p, ev) => letOut(g, room, p.color, p.strength, p.n ?? 1, ev));

// What essence gas touches a square now: [{ key, color, strength }].
function airsAt(room, i) {
  const out = [];
  for (const key of Object.keys(room?.gas ?? {})) {
    if (!isEssenceGas(key) || !touches(room, key, i)) continue;
    out.push({ key, color: COLOR_OF[key], strength: room.sys?.matter?.airs?.[key] ?? 'slight' });
  }
  return out;
}

// Each breather takes the gas's weight on entering and every 10 turns (rule 21).
on('turn.you', (g, ev) => {
  if (!g.level || !g.body) return;
  const room = currentRoom(g);
  const M = ms(g);
  M.breathedAt ??= {};
  const here = airsAt(room, idx(g.x, g.y));
  for (const key of Object.keys(M.breathedAt)) if (!here.some((a) => a.key === key)) delete M.breathedAt[key];
  // holding your breath (magic's long breath, `breath.held`): gas does not land (the wave B merge)
  if (first('breath.held', g)) return;
  for (const a of here) {
    const last = M.breathedAt[a.key];
    if (last != null && g.turn - last < C().breathEvery) continue;
    M.breathedAt[a.key] = g.turn;
    if (M.spared?.key === a.key && M.spared.until > g.turn) continue;
    const mask = Math.max(guards(g).gas, (M.mouthUntil ?? 0) > g.turn ? 0.5 : 0);
    if (mask >= 1) continue;
    if (mask > 0) breatheGas(g);
    // a cloth mask halves it: half the breaths land
    if (mask > 0 && float(rngOf(g, 'matter.mask')) < mask) continue;
    dose(g, g, { color: a.color, strength: a.strength }, ev);
    learn(g, 'colour', a.color, 'place', a.color, ev, false);
  }
}, { order: 24 });
// An act of breath or voice done in gas (part 02 rule 8): you take the gas's dose again, through
// what guards your mouth (magic's `magic.breathed`; the wave B merge).
on('magic.breathed', (g, ev) => {
  if (!g.level || !g.body || first('breath.held', g)) return;
  const room = currentRoom(g);
  const M = ms(g);
  for (const a of airsAt(room, idx(g.x, g.y))) {
    if (M.spared?.key === a.key && M.spared.until > g.turn) continue;
    const mask = Math.max(guards(g).gas, (M.mouthUntil ?? 0) > g.turn ? 0.5 : 0);
    if (mask >= 1 || (mask > 0 && float(rngOf(g, 'matter.mask')) < mask)) continue;
    dose(g, g, { color: a.color, strength: a.strength }, ev);
  }
});
on('turn.animals', (g, ev) => {
  if (!g.level) return;
  for (const room of g.level.rooms) {
    if (!Object.keys(room.gas ?? {}).some(isEssenceGas)) continue;
    for (const a of animalsIn(room)) {
      const airs = airsAt(room, idx(a.x, a.y));
      if (!airs.length) continue;
      a.sys ??= {};
      const at = ((a.sys.matter ??= {}).breathedAt ??= {});
      for (const air of airs) {
        if (at[air.key] != null && g.turn - at[air.key] < C().breathEvery) continue;
        at[air.key] = g.turn;
        dose(g, a, { color: air.color, strength: air.strength }, ev);
      }
    }
  }
}, { order: 5 });

