// Stocks (part 05 rule 1; ARCHITECTURE.md 3.3): small things and growth kept as counts that belong
// to a room's ground, the way the built worms were a number under the purplish grass. A stock is
// { kind, on, now, holds, every, since }: what lives there, the ground it lives under (a terrain
// key or a list of them: 'grass' is any grass), how many helpings there are now, how many its
// ground holds as a rule, and how many turns one takes to come back; `taint` ({ color, weight })
// where something poured on its ground or into its water marked it. Small things are hidden: a
// stock is never drawn (part 05 rule 85).
//
// Coming back (rules 16 and 17): while its level is healthy (health.js), a stock gains a helping
// every so many turns up to what its ground holds, and one taken to nothing comes back from nothing
// after its kind's `empty` turns (a day as a rule; the worms after 60, as built). On a barren level
// nothing comes back. Spreading (rule 18): once a day on a healthy level, a crawling stock at half
// what it holds or more may put a helping into a room next door that has its ground and none of it.
// Seeding (part 04 rule 29): a helping let loose on ground fit for its kind goes back into a stock
// there, founding one; on other ground it is soon gone.
//
// Each kind's numbers are CONFIG.life.stocks; defineStock adds what the numbers can't say: the item
// a helping is when taken (a KINDS.items key; the worms are 'worms'), and how it is found (a search,
// searches.js). Matter (wave B) owns what each small thing does; this is the counting.

import { CONFIG } from '../../config.js';
import { terrainGrid } from '../../grid.js';
import { NEIGHBOURS } from '../../path.js';
import { chance } from '../../rng.js';
import { KINDS, definePlacer, on } from '../../core/hooks.js';
import { rngOf } from '../../core/state.js';
import { setTerrain, grassOf, DIRS } from '../../core/world.js';
import { looseIn } from '../items/api.js';
import { job } from './clock.js';
import { isHealthy } from './health.js';
import { soaking } from './arise.js';

// ---- the kinds -----------------------------------------------------------------------------------

// What the numbers can't say, by kind: { item }: the item a helping is when it is taken (a KINDS.items
// key; default the kind's own key). The small things' rows are matter's (wave B), all but the worms
// (items) and the fish and eels (food, life's): until a kind's row is made, a helping of it can't be
// taken, and no search offers it (searches.js).
export const STOCKS = {};
export function defineStock(kind, spec = {}) {
  if (STOCKS[kind]) throw new Error(`stock "${kind}" is defined twice`);
  STOCKS[kind] = { item: kind, ...spec };
}
// A kind's numbers: its row in CONFIG.life.stocks, or the rule for one left out.
export const ruleOf = (kind) => CONFIG.life.stocks[kind] ?? CONFIG.life.stockRule;
// The item a helping of a kind is, or null.
export const itemOf = (kind) => STOCKS[kind]?.item ?? kind;

defineStock('eels', { item: 'eel' });

// ---- where a stock lives -------------------------------------------------------------------------

const asList = (on) => (on == null ? [] : Array.isArray(on) ? on : [on]);

// What square i of a room counts as, for what lives under it: its terrain; any grass is 'grass'
// and the purplish 'purple' too; a fixture's own kind (a bed, a closet, the hive); what it stands
// on; 'carcass' or 'bones' where a corpse lies; 'fire' while it burns; 'under' the square a moved
// thing stood on.
export function groundsAt(room, i) {
  const t = room.t[i];
  const out = new Set([t]);
  if (t === 'grass' && grassOf(room, i) === 'purple') out.add('purple');
  const fx = room.fx?.[i];
  if (fx) {
    out.add(fx.kind);
    if (fx.under) out.add(fx.under);
  }
  if (room.sys?.life?.under?.includes(i)) out.add('under');
  if (room.fire?.[i]) out.add('fire');
  const { size } = terrainGrid(room.t);
  const [x, y] = [i % size, Math.floor(i / size)];
  for (const c of room.corpses ?? []) if (c.x === x && c.y === y) out.add(c.bones ? 'bones' : 'carcass');
  return out;
}

// Does a stock live under square i? Its own ground, or its kind's; a stock kept on one square (a
// hornets' nest, a web across a corner: the creatures' small things, `x`, `y` and `reach`, since the
// wave B creatures merge) lives within `reach` of that square and nowhere else.
export function livesAt(room, s, i) {
  if (s.x != null) {
    const { size } = terrainGrid(room.t);
    return Math.max(Math.abs(s.x - (i % size)), Math.abs(s.y - Math.floor(i / size))) <= (s.reach ?? 0);
  }
  const on = asList(s.on ?? ruleOf(s.kind).on);
  if (!on.length) return true;
  const here = groundsAt(room, i);
  return on.some((g) => here.has(g));
}

// The squares of a room a stock lives under.
export const squaresOf = (room, s) => room.t.map((t, i) => i).filter((i) => livesAt(room, s, i));

// Is a room fit for a kind's stock: has it ground the kind lives under (`on`, or its kind's)?
export const fitFor = (room, kind, on = null) => room.t.some((t, i) => livesAt(room, { kind, on }, i));

// ---- reading and taking --------------------------------------------------------------------------

// The stock of a kind in a room, or null.
export const stockAt = (room, kind) => room?.stocks?.find((s) => s.kind === kind) ?? null;

// The stocks under square i of a room that have something now, or all of them (`any`).
export const stocksUnder = (room, i, any = false) => (room?.stocks ?? []).filter((s) => (any || s.now > 0) && livesAt(room, s, i));

// One helping taken from the room's stock of `kind`: true if there was one.
export function takeHelping(g, room, kind) {
  const s = stockAt(room, kind);
  if (!s || s.now <= 0) return false;
  s.now--;
  s.since = 0;
  return true;
}

// Helpings put into a room's stock of a kind, founding it if there is none: a seeding, an arising,
// a helping let loose (part 04 rule 29, part 05 rule 65). `holds` and the rest are the kind's as a
// rule unless said. Returns the stock.
export function addHelpings(room, kind, n = 1, fields = {}) {
  let s = stockAt(room, kind);
  if (!s) {
    const rule = ruleOf(kind);
    s = { kind, on: fields.on ?? rule.on, now: 0, holds: fields.holds ?? rule.holds, every: fields.every ?? rule.every, since: 0 };
    if (fields.taint) s.taint = fields.taint;
    (room.stocks ??= []).push(s);
  }
  s.now = Math.min(Math.max(s.holds, s.now), s.now + n);
  return s;
}

// ---- coming back -------------------------------------------------------------------------------

// A stock comes back one helping at a time, up to what its ground holds; full, its count waits.
// From nothing it waits its kind's `empty` turns first. A healthy level only.
function regrow(s, turns) {
  if (s.now >= s.holds) {
    s.since = 0;
    return;
  }
  s.since += turns;
  for (;;) {
    const every = s.now > 0 ? s.every : ruleOf(s.kind).empty ?? CONFIG.life.day;
    if (s.since < every || s.now >= s.holds) break;
    s.since -= every;
    s.now++;
  }
  if (s.now >= s.holds) s.since = 0;
}

// Grass that was eaten comes back, very slowly, a square at a time and only beside grass that is
// left ("grass which doesn't grow back, or grows back very slowly", December 3); eaten to its last
// square, it comes back from the edge of the bare patch, far more slowly still (part 05 rule 17),
// and only on a healthy level. With `back` 0, none ever does; with `fromNothing` 0, none comes
// back to a room with no grass left.
const isGrass = (room, i) => room.t[i] === 'grass';
function beside(room, i, test) {
  const { size } = terrainGrid(room.t);
  return NEIGHBOURS.some(([dx, dy]) => {
    const [x, y] = [(i % size) + dx, Math.floor(i / size) + dy];
    return x >= 0 && y >= 0 && x < size && y < size && test(y * size + x);
  });
}
function regrass(room, turns) {
  const { back, fromNothing } = CONFIG.life.grass;
  if (!room.eaten?.length || !(back > 0)) return;
  room.grassSince = (room.grassSince ?? 0) + turns;
  const some = room.t.some((t, i) => isGrass(room, i));
  const every = some ? back : fromNothing;
  if (!(every > 0) || room.grassSince < every) return;
  room.grassSince = 0;
  // beside grass that is left; with none, the edge of the bare patch: beside ground that was never
  // eaten, or anywhere it was
  const near = room.eaten.findIndex((i) => room.t[i] === 'floor' && beside(room, i, (j) => isGrass(room, j)));
  const edge = some ? -1 : room.eaten.findIndex((i) => room.t[i] === 'floor' && beside(room, i, (j) => !room.eaten.includes(j) && room.t[j] !== 'grass'));
  const k = near >= 0 ? near : edge >= 0 ? edge : some ? -1 : room.eaten.findIndex((i) => room.t[i] === 'floor');
  if (k >= 0) setTerrain(room, room.eaten.splice(k, 1)[0], 'grass');
}

// Each turn on the level you are on: every stock and the eaten grass, while the level is healthy
// (before the animals act, as built).
job('regrow', (g, level, turns) => {
  if (!isHealthy(g, level)) return;
  for (const room of level.rooms) {
    for (const s of room.stocks ?? []) regrow(s, turns);
    regrass(room, turns);
  }
}, { order: 10 });

// Spreading (rule 18): once a day, on a healthy level. Only the kinds that spread.
job('spread', (g, level) => {
  if (!isHealthy(g, level)) return;
  const rng = rngOf(g, 'life.spread');
  const { chance: p, atLeast } = CONFIG.life.spread;
  for (const room of level.rooms) {
    for (const s of (room.stocks ?? []).slice()) {
      if (!ruleOf(s.kind).spreads || s.now < s.holds * atLeast) continue;
      const next = DIRS.map((d) => room.nb[d]).filter((n) => n != null).map((n) => level.places[n]).filter((r) => r && !stockAt(r, s.kind) && fitFor(r, s.kind, s.on));
      if (!next.length || !chance(rng, p)) continue;
      addHelpings(next[0], s.kind, 1, { on: s.on });
    }
  }
}, { every: 'day', order: 20 });

// ---- helpings let loose (part 04 rule 29) --------------------------------------------------------

// Small live things lying loose on a square of the level you are on: on ground fit for their kind
// they go back into a stock after a while (the toad may eat worms that lie on its grass before
// then: a feast); on other ground they are soon gone. What a kind is, is read from its item.
const stockKindOf = (key) => Object.keys(CONFIG.life.stocks).find((k) => itemOf(k) === key) ?? null;
job('loose', (g, level, turns) => {
  const { settle, gone } = CONFIG.life.loose;
  for (const room of level.rooms) {
    const loose = looseIn(room);
    for (const it of loose.slice()) {
      // (a live thing dead lies where it is: the small dead things of level 7's dead air)
      if (!KINDS.items[it.key]?.alive || it.dead || soaking(room, it)) continue;
      const kind = stockKindOf(it.key);
      if (!kind) continue;
      it.lying = (it.lying ?? 0) + turns;
      const { size } = terrainGrid(room.t);
      const i = it.y * size + it.x;
      const fit = livesAt(room, stockAt(room, kind) ?? { kind }, i);
      if (it.lying < (fit ? settle : gone)) continue;
      loose.splice(loose.indexOf(it), 1);
      if (fit) addHelpings(room, kind, 1, it.taint ? { taint: it.taint } : {});
    }
  }
}, { order: 30 });

// ---- placing -----------------------------------------------------------------------------------

// { stock: 'worms', on: 'grass', now, holds, every, taint, at: [x, y], reach }: a stock under the
// room's ground of that kind, or on one square and as far round it as `reach` (the small lion in
// its pit: the merge of the levels, December 7). What it leaves out is its kind's as a rule
// (CONFIG.life.stocks).
definePlacer('stock', (level, room, put) => {
  const rule = ruleOf(put.stock);
  const holds = put.holds ?? rule.holds ?? 1;
  const s = {
    kind: put.stock,
    on: put.on ?? rule.on ?? null,
    now: put.now ?? holds,
    holds,
    every: put.every ?? rule.every ?? 60,
    since: 0,
  };
  if (put.taint) s.taint = { ...put.taint };
  if (put.at) Object.assign(s, { x: put.at[0], y: put.at[1], reach: put.reach ?? 0 });
  room.stocks.push(s);
});

// ---- what crawls out of you (the items' `items.crawledOut`; the wave B merge) ----------------------

// A live small thing that crawled out of a pocket or an open pack goes back to its kind's stock in
// the room, hidden, to be found again as stocks are: by searching (part 07 rule 14).
on('items.crawledOut', (g, { room, thing }) => {
  if (!room || !thing || thing.dead || !KINDS.items[thing.key]?.alive) return;
  const kind = Object.keys(STOCKS).find((k) => STOCKS[k].item === thing.key) ?? thing.key;
  addHelpings(room, kind, 1, thing.taint ? { taint: thing.taint } : {});
});
