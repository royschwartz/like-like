// The squeeze (part 04 rules 7, 8, 11, 12): the squeezer is the items' machine (its page, hopper and
// battery); this is what it does. One helping goes in (a helping of live small creatures, or one
// plant or fungus, fresh or wilted). To liquid: 1 charge and 5 turns, one dose of the thing's liquid
// colour at its strength. To gas: 3 charges and 15 turns, one dose of its vapour. A wilted plant
// gives a dose a step weaker; a slight plant, wilted, nothing. It goes into a vessel you carry (the
// one in your hand first): a vial, jar, flask, bottle or pot for liquid, a canister or tank for gas;
// with none, liquid pools on the floor and gas fills the room. It leaves pulp: three quarters of the
// food that was in the thing. Anything else put in (a dead creature, meat, a dry plant, pulp, a
// stone, any item) and the squeezer runs, nothing comes out, and the charge is spent. It is loud.
// A leech that has drunk gives the colour of what it drank from, a step under that body's size.
// Claude's reading: "under the spout" is a vessel you carry; provisional.

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { addChoices, defineRun } from '../../core/hooks.js';
import { say, makeRoom } from '../../core/log.js';
import { endTurn } from '../../core/turn.js';
import { currentRoom, fxAt, noise } from '../../core/world.js';
import { squeezeCharge, batteryOf, isVessel, fillVessel, liquidIn, itemRow, openMachine, atOf } from '../items/api.js';
import { foodOf } from '../life/api.js';
import { material } from './catalogue.js';
import { gatheredEssence } from './plants.js';
import { essenceLiquid, pour } from './potions.js';
import { letOut } from './gas.js';
import { learn } from './record.js';
import { tell } from './tell.js';
import { idx } from './state.js';
import { weaker } from './colours.js';

const C = () => CONFIG.matter;
const T = () => TEXT.matter;
const B = () => CONFIG.items.battery;

// What a thing gives the squeezer: { color, strength } or null (a wasted squeeze).
export function squeezes(it, gas = false) {
  const row = material(it?.key);
  if (!row) return null;
  if (row.sort === 'creature') {
    if (it.dead || !itemRow(it.key)?.alive && !['eel', 'fish'].includes(it.key)) return null;
    if (it.key === 'leeches' && it.drank) return { color: it.drank.color, strength: weaker(it.drank.strength) ?? 'slight' };
    const color = gas ? row.vapour : row.color;
    return color ? { color, strength: row.strength } : null;
  }
  if (!['plant', 'fungus', 'ground'].includes(row.sort)) return null;
  if (row.strength === 'whole') return { color: 'white', strength: 'whole' };
  return gatheredEssence(it, gas);
}

// The vessel a squeeze goes into: the one in your hand, else the first you carry with room.
function vesselFor(g, gas, liquid) {
  const room = (v) => {
    const cap = gas ? itemRow(v.key)?.gas ?? 0 : itemRow(v.key)?.doses ?? 0;
    const l = liquidIn(v);
    if (!cap || v.inside?.length || (v.key === 'jar' && v.holes)) return false;
    if (l && !!l.gas !== gas) return false;
    return (l?.doses ?? 0) < cap;
  };
  const list = g.items.filter((v) => isVessel(v.key) && v.key !== 'lampOil' && room(v));
  return list.find((v) => atOf(v) === 'hand') ?? list[0] ?? null;
}

addChoices('squeezer', (g, e) => {
  const fx = e?.at ? fxAt(currentRoom(g), e.at.x, e.at.y) : null;
  if (!fx?.items?.length) return [];
  const charges = fx.battery?.charges ?? 0;
  const out = [];
  if (charges >= B().liquid) out.push({ label: T().choice.squeezeLiquid, kind: 'action', run: 'matter.squeeze', arg: 'liquid' });
  if (charges >= B().gas) out.push({ label: T().choice.squeezeGas, kind: 'action', run: 'matter.squeeze', arg: 'gas' });
  return out;
}, { order: -10 });

defineRun('matter.squeeze', (g, e, o, ev) => {
  const room = currentRoom(g);
  const { x, y } = e.at;
  const fx = fxAt(room, x, y);
  const it = fx?.items?.[0];
  const gas = o.arg === 'gas';
  if (!it || !squeezeCharge(g, room, idx(x, y), gas)) return;
  g.event = null;
  makeRoom(g, T().log.squeeze);
  say(g, T().log.squeeze, 'plain');
  noise(g, { room, x, y, loud: C().squeeze.loud }, ev);
  const turns = gas ? C().squeeze.gasTurns : C().squeeze.liquidTurns;
  for (let k = 0; k < turns; k++) if (endTurn(g, ev).died || g.over) return;
  const e2 = squeezes(it, gas);
  if (!e2) {
    // a wasted squeeze: nothing comes out; the thing comes out as it went in
    tell(g, T().log.nothing, 'bad');
    return reopen(g, ev, x, y);
  }
  // pulp is left: three quarters of the food that was in it
  fx.items.splice(0, 1);
  const meals = (foodOf(it.key)?.meals ?? 0) * C().squeeze.pulpShare;
  if (meals > 0 && it.key !== 'pulp') fx.items.push({ key: 'pulp', meals });
  learn(g, 'thing', it.key, gas ? 'vapour' : 'liquid', e2.color === 'white' && e2.strength === 'whole' ? 'white' : e2.color, ev, false);
  learn(g, 'thing', it.key, 'strength', e2.strength, ev);
  const liquid = essenceLiquid(e2.color, e2.strength, 1, gas, it.moon === 'full' ? 'full' : it.moon === 'new' ? 'new' : null);
  const v = vesselFor(g, gas, liquid);
  if (v) fillVessel(g, v, liquid, 1, ev);
  else if (gas) {
    tell(g, T().log.fills);
    letOut(g, room, e2.color, e2.strength, 1, ev);
  } else {
    tell(g, T().log.pools);
    pour(g, room, g.x, g.y, liquid, ev);
  }
  reopen(g, ev, x, y);
});
// The squeezer's page again, as it is now, if you are still beside it.
function reopen(g, ev, x, y) {
  if (g.over || g.event || Math.max(Math.abs(g.x - x), Math.abs(g.y - y)) > 1) return;
  openMachine(g, ev, 'squeezer', x, y);
}
export { batteryOf };
