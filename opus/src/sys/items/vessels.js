// Vessels (part 07 rules 52 to 56; join ruling 36): what holds a liquid or a gas, a dose being what
// one squeeze gives. A vial holds 1, a jar 2, a flask, a bottle, a wine bottle or a pot 3, a bucket
// 6; a canister 1 dose of gas, a tank 4. What a vessel holds is `liquid: { what, color, doses }`;
// through glass you see its colour, so its sign and its page take that colour (rule 54).
//
// On a vessel's page: fill it from water on or beside your square (it takes what that water is),
// in a turn; pour it out on the ground; pour it onto a weapon, coating its next 3 blows that land
// (rule 27); pour it into another; drink a dose; open a canister's or a tank's valve; break a wine
// bottle into a broken bottle, a weapon (rule 55); punch holes in a jar's lid with a point. What a
// liquid or a gas does (a splash, a drink, a pool, a gas in a room, a mixing) is part 04's (matter,
// wave B) and part 01's: they listen to `items.pour`, `items.drink`, `items.mix`, `items.gas` and
// `items.splash`, and the squeezer fills a vessel under its spout by `fillVessel`.

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { terrainGrid } from '../../grid.js';
import { KINDS, definePage, defineRun, emit, first } from '../../core/hooks.js';
import { say } from '../../core/log.js';
import { endTurn } from '../../core/turn.js';
import { openEvent, paragraphs } from '../../core/pages.js';
import { currentRoom, around } from '../../core/world.js';
import { hasTag, nameOf, rowOf } from './carry.js';
import { gone } from './condition.js';
import { isWater } from './light.js';
import { refreshItem } from './pages.js';
import { addItemChoices, addMoreLines } from './registry.js';

// How many doses a vessel holds of a liquid, and of a gas.
export const dosesOf = (key) => rowOf(key)?.doses ?? 0;
export const gasOf = (key) => rowOf(key)?.gas ?? 0;
export const isVessel = (key) => dosesOf(key) > 0 || gasOf(key) > 0;
// What a vessel holds now (a thing made with `full` in its row comes full: alcohol).
export const liquidIn = (it) => it?.liquid ?? (rowOf(it?.key)?.full && it.liquid !== null ? { ...rowOf(it.key).full } : null);
const ensure = (it) => {
  if (it.liquid === undefined && rowOf(it.key)?.full) it.liquid = { ...rowOf(it.key).full };
  return it.liquid ?? null;
};
// Room for a liquid: a whole vessel with no things in it, a jar's lid without holes.
const openFor = (it) => dosesOf(it.key) > 0 && !gone(it) && !(it.inside?.length) && !it.holes;

// The water on or beside your square, by its terrain: { what, color } or null.
function waterNear(g) {
  const room = currentRoom(g);
  const { idx } = terrainGrid(room.t);
  const spots = [{ x: g.x, y: g.y }, ...around(room, g.x, g.y)];
  for (const c of spots) {
    const t = room.t[idx(c.x, c.y)];
    if (isWater(t)) return { what: t, color: KINDS.terrain[t]?.liquidColor ?? KINDS.waters?.[t]?.color ?? null };
  }
  return null;
}

// Fill a vessel with a liquid, as much as it holds less what is in it (the squeezer's spout uses
// this too). A different liquid with what is there mixes: `items.mix` says what comes of it.
export function fillVessel(g, it, liquid, doses = Infinity, ev = []) {
  const cap = liquid.gas ? gasOf(it.key) : dosesOf(it.key);
  const now = ensure(it);
  const room = cap - (now?.doses ?? 0);
  const n = Math.max(0, Math.min(room, doses));
  if (!n) return 0;
  if (now && now.what !== liquid.what) {
    const mixed = first('items.mix', g, now, { ...liquid, doses: n }, ev);
    it.liquid = mixed ?? { what: 'mixed', color: now.color ?? liquid.color ?? null, doses: now.doses + n };
  } else it.liquid = { what: liquid.what, color: liquid.color ?? null, doses: (now?.doses ?? 0) + n, ...(liquid.gas && { gas: true }) };
  return n;
}
// A dose out of a vessel; empty, it holds nothing.
function takeDose(it, n = 1) {
  const l = ensure(it);
  if (!l) return null;
  l.doses -= n;
  const out = { ...l, doses: n };
  if (l.doses <= 0) it.liquid = null;
  return out;
}

// ---- its page -----------------------------------------------------------------------------------

// How much it holds, after what it is, in the colour of what it holds.
addMoreLines((it) => {
  if (!isVessel(it.key) || it.key === 'lampOil') return [];
  const l = liquidIn(it);
  if (!l?.doses) return [];
  return [{ text: TEXT.items.doses(l.doses), color: l.color ?? null }];
});
// A weapon coated with a liquid: wet, in its colour (rule 79's slot is his; the one-word state till then).
addMoreLines((it) => (it.coat && it.coat.until > -1 ? [{ text: TEXT.items.state.wet, color: it.coat.color ?? null }] : []));

const weaponsToCoat = (g) => g.items.filter((w) => (hasTag(w.key, 'blade') || hasTag(w.key, 'point')) && !gone(w));
const vesselsWithRoom = (g, it) => g.items.filter((v) => v !== it && openFor(v) && (liquidIn(v)?.doses ?? 0) < dosesOf(v.key));

addItemChoices(40, (g, e, it) => {
  if (!isVessel(it.key) || it.key === 'lampOil') return [];
  const I = TEXT.items.item;
  const l = liquidIn(it);
  const out = [];
  if (gasOf(it.key)) {
    if (l?.doses) out.push({ label: I.valve, kind: 'action', run: 'valve' });
    return out;
  }
  if (!gone(it)) {
    if (openFor(it) && (l?.doses ?? 0) < dosesOf(it.key) && waterNear(g)) out.push({ label: I.fillHere, kind: 'action', run: 'fillVessel' });
    if (l?.doses) {
      out.push({ label: I.drink, kind: 'action', run: 'drink' });
      out.push({ label: I.pourOut, kind: 'action', run: 'pourOut' });
      if (weaponsToCoat(g).length) out.push({ label: I.coat, kind: 'action', run: 'coatWhich' });
      if (vesselsWithRoom(g, it).length) out.push({ label: I.pourInto, kind: 'action', run: 'pourIntoWhich' });
    }
    if (it.key === 'jar' && !it.holes && g.items.some((p) => (hasTag(p.key, 'point') || hasTag(p.key, 'blade')) && !gone(p))) out.push({ label: I.punch, kind: 'action', run: 'punch' });
    if (it.key === 'wineBottle') out.push({ label: I.breakBottle, kind: 'action', run: 'breakBottle' });
  }
  return out;
});

const after = (g, e, ev) => {
  endTurn(g, ev);
  refreshItem(g, e);
};
defineRun('fillVessel', (g, e, o, ev) => {
  const it = g.items[e.item];
  const w = waterNear(g);
  if (!it || !w) return;
  fillVessel(g, it, w, Infinity, ev);
  say(g, TEXT.items.log.filled(nameOf(it)), 'plain');
  after(g, e, ev);
});
defineRun('drink', (g, e, o, ev) => {
  const it = g.items[e.item];
  const dose = it && takeDose(it);
  if (!dose) return;
  say(g, TEXT.items.log.drinks, 'plain');
  emit('items.drink', g, dose, ev);
  after(g, e, ev);
});
defineRun('pourOut', (g, e, o, ev) => {
  const it = g.items[e.item];
  const l = it && liquidIn(it);
  if (!l?.doses) return;
  const all = takeDose(it, l.doses);
  say(g, TEXT.items.log.poured, 'plain');
  emit('items.pour', g, { room: currentRoom(g), x: g.x, y: g.y, liquid: all }, ev);
  after(g, e, ev);
});
defineRun('valve', (g, e, o, ev) => {
  const it = g.items[e.item];
  const l = it && liquidIn(it);
  if (!l?.doses) return;
  const all = takeDose(it, l.doses);
  say(g, TEXT.items.log.valve, 'plain');
  emit('items.gas', g, { room: currentRoom(g), x: g.x, y: g.y, gas: all }, ev);
  after(g, e, ev);
});
defineRun('punch', (g, e, o, ev) => {
  const it = g.items[e.item];
  if (!it) return;
  it.holes = true;
  if (it.liquid?.doses) {
    emit('items.pour', g, { room: currentRoom(g), x: g.x, y: g.y, liquid: takeDose(it, it.liquid.doses) }, ev);
  }
  after(g, e, ev);
});
// A wine bottle broken on purpose: what it held spills, and it is a broken bottle, a weapon.
defineRun('breakBottle', (g, e, o, ev) => {
  const it = g.items[e.item];
  if (!it) return;
  const l = liquidIn(it);
  if (l?.doses) emit('items.pour', g, { room: currentRoom(g), x: g.x, y: g.y, liquid: takeDose(it, l.doses) }, ev);
  it.key = 'brokenBottle';
  delete it.liquid;
  delete it.ruin;
  say(g, TEXT.items.log.bottleBreaks, 'plain');
  after(g, e, ev);
});

// Pour onto which weapon: a coat for its next 3 blows that land, drying in 100 turns (rule 27).
definePage('coatWhich', {
  options: (g, e) => weaponsToCoat(g).map((w) => ({ label: nameOf(w), kind: 'item', run: 'coat', arg: g.items.indexOf(w) })),
});
defineRun('coatWhich', (g, e, o, ev) => {
  openEvent(g, { id: 'coatWhich', vessel: e.item, title: nameOf(g.items[e.item]), passages: paragraphs([TEXT.items.which.coat]) }, ev);
  g.event.parentEvent = e;
});
defineRun('coat', (g, e, o, ev) => {
  const it = g.items[e.vessel];
  const w = g.items[o.arg];
  const dose = it && w && takeDose(it);
  if (!dose) return;
  const C = CONFIG.items.coat;
  w.coat = { what: dose.what, color: dose.color ?? null, blows: C.blows, until: g.turn + C.turns };
  say(g, TEXT.items.log.coated(nameOf(w)), 'plain');
  g.event = e.parentEvent ?? null;
  endTurn(g, ev);
  if (g.event) refreshItem(g, g.event);
});
// Pour into which vessel.
definePage('pourIntoWhich', {
  options: (g, e) => vesselsWithRoom(g, g.items[e.vessel]).map((v) => ({ label: nameOf(v), kind: 'item', run: 'pourInto', arg: g.items.indexOf(v) })),
});
defineRun('pourIntoWhich', (g, e, o, ev) => {
  openEvent(g, { id: 'pourIntoWhich', vessel: e.item, title: nameOf(g.items[e.item]), passages: paragraphs([TEXT.items.which.pourInto]) }, ev);
  g.event.parentEvent = e;
});
defineRun('pourInto', (g, e, o, ev) => {
  const from = g.items[e.vessel];
  const to = g.items[o.arg];
  const l = from && liquidIn(from);
  if (!l?.doses || !to) return;
  const n = fillVessel(g, to, l, l.doses, ev);
  takeDose(from, n);
  g.event = e.parentEvent ?? null;
  endTurn(g, ev);
  if (g.event) refreshItem(g, g.event);
});

// A coat dries off unused: the wet goes after its turns (each turn you act).
export function coatOf(g, w) {
  if (!w?.coat) return null;
  if (w.coat.until <= g.turn || w.coat.blows <= 0) {
    delete w.coat;
    return null;
  }
  return w.coat;
}
// A coated weapon's blow that landed: the struck gets the liquid as a splash would (matter's), and
// one of the coat's blows is spent.
export function coatLands(g, w, room, animal, ev) {
  const c = coatOf(g, w);
  if (!c) return;
  c.blows -= 1;
  emit('items.splash', g, { room, x: animal?.x, y: animal?.y, animal, liquid: { what: c.what, color: c.color, doses: 1 }, coat: true }, ev);
  if (c.blows <= 0) delete w.coat;
}
