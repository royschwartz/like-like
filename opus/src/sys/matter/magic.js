// What matter answers for magic (part 02; the wave B merge):
//   'magic.bear'     the birth of the seed on a plant or fungus: what it would bear comes now, a
//                    fresh one gathered into your hands (or onto its square), carrying the slip's
//                    taint; the plant is spent, taken to nothing and back only while its level is
//                    healthy (part 05)
//   'magic.essence'  the open essence: the essence let out as a slight gas where you stand
//   'magic.union'    the result of the union: what the things you carry would make, squeezed and
//                    mixed, as a colour and a strength (worked out, never said or learned)
// The double dose of an act of breath or voice in gas, and the long breath keeping gas off, are in
// gas.js. Claude's, provisional.

import { TEXT } from '../../text.js';
import { on } from '../../core/hooks.js';
import { gain, canCarry, layDown } from '../items/api.js';
import { material, essenceOf } from './catalogue.js';
import { plantAt, plantEssence, gatheredEssence } from './plants.js';
import { letOut } from './gas.js';
import { partsOf, essenceLiquid, mix } from './potions.js';

const T = () => TEXT.matter;
const name = (key) => TEXT.items.thing[key] ?? T().name[key];

on('magic.bear', (g, o) => {
  if (!o || o.animal || !o.room) return null;
  const p = plantAt(o.room, o.x, o.y);
  if (!p || p.sownAt != null) return null;
  if (o.ask) return true;
  const essence = plantEssence(g, o.room, p);
  const it = { key: p.key, age: 0, ...(essence.color && { color: essence.color }) };
  if (p.key === 'lunaria') it.moon = essence.moon;
  if (p.color) it.color = p.color;
  if (p.strength) it.strength = p.strength;
  if (o.taint) it.taint = o.taint;
  delete p.pickedAt;
  p.dugAt = (g.levels?.[o.room.depth] ?? g.level)?.clock ?? g.turn;
  if (canCarry(g, p.key)) gain(g, it, T().log.pick(name(p.key)), 'plain');
  else layDown(o.room, it, o.x, o.y);
  return true;
});

on('magic.essence', (g, o, ev) => {
  if (!o?.color || !o.room) return null;
  letOut(g, o.room, o.color, o.much ?? 'slight', 1, ev);
  return true;
});

// A thing as the liquid it would give: a vessel's liquid as it is; a gathered plant or ground its
// essence as it is now (wilted weaker, dry nothing); a small live thing its kind's.
function liquidFor(it) {
  if (it.liquid?.doses > 0) return it.liquid;
  const row = material(it.key);
  if (!row) return null;
  const e = row.sort === 'creature' ? essenceOf(it.key) : gatheredEssence(it);
  return e ? essenceLiquid(e.color, e.strength, 1) : null;
}
on('magic.union', (g, things) => {
  const ls = (things ?? []).map(liquidFor).filter(Boolean);
  if (ls.length < 2) return null;
  let r = ls[0];
  for (const l of ls.slice(1)) r = mix(g, r, l, [], { quiet: true });
  const parts = partsOf(r).filter((p) => p.n > 0);
  if (!parts.length || !(r.doses > 0)) return { name: TEXT.magic.sees.nothing };
  const main = parts.slice().sort((a, b) => b.n - a.n)[0];
  return { color: main.color, word: T().strength[main.strength] ?? null };
});
