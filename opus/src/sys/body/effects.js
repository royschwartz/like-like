// One form for every effect (spec 00-frame 5.4, ARCHITECTURE.md 2.14): a bite, a potion, a room's
// air, a spell, a meal and a wound are all written the same way, so they can be combined and
// compared: who it lands on · which line · what it does · how much · how long.
//
//   { line, does, much, long, kind, place, color, source, hold }
//   line:   a stat 'strength' | 'speed' | 'perception' | 'will'; 'topHp'; 'weakness' (points of
//           it, B6); a store 'hp' | 'love' | 'energy' | 'belly' | 'mood' | 'rest'; 'taint' (a
//           weight of `color` into the residues, I2); or a condition key (KINDS.conditions)
//   does:   'adds' | 'takes' | 'sets' | 'lifts'
//   much:   a number, or 'slight' | 'plain' | 'heavy' | 'grave' (read per line by part 08 A10)
//   long:   'once' (default) | { dose: turns } | 'healed' | 'good'
//   kind:   'blunt' | 'sharp' | 'burning' (harm)
//   source: a second dose from one source renews its time and does not add (A10)
//   hold:   a weight 1..20: a bad thing that is not a blow takes hold only against will (A9)
//
// apply(g, who, effect, { ev, by }) => { took }: the one place a line's meaning lives. who is you
// (g) or an animal record. A line is defined with defineLine(line, spec) from the file that owns
// it: the stats here, hp in combat.js, energy in energy.js, the belly and taint in belly.js, love
// in love.js, the mood in mood.js, rest in sleep.js. A line a later part needs (an injury's place,
// part 04's faces) is added the same way from its own file.
//
//   spec: { level: true, base(g, who) }   a line read through statOf: its base, then every dose
//                                         and every live modifier on it (adds, takes; sets last)
//         { apply(g, who, effect, n, { ev, by }) => took }   a store, changed at once
//         { held: true }                  a store whose doses hold it while they last (the mood)
//         { lift(g, who, effect) => took }   what `does: 'lifts'` does to it (a sickness cured)
//
// "While there" effects (armour, a room's air) are not applied: defineModifier((g, who) =>
// [effect]) gives them, read live by statOf. Claude's, provisional.

import { CONFIG } from '../../config.js';
import { KINDS } from '../../core/hooks.js';
import { rngOf } from '../../core/state.js';
import { float } from '../../rng.js';
import { maxHpOf, rowOf } from '../animals/api.js';

// The lines live on a hoisted function, so a system may define its own while this file is still
// waiting on its imports (the animals' natures define theirs at load, and the import graph reaches
// them through animals/api.js before this file has run: the wave B creatures merge).
function lineTable() {
  return (lineTable.all ??= {});
}
export const LINES = lineTable();
export function defineLine(line, spec) {
  const lines = lineTable();
  if (Object.prototype.hasOwnProperty.call(lines, line)) throw new Error(`line "${line}" is defined twice`);
  lines[line] = spec;
}

export const MODIFIERS = [];
export function defineModifier(fn) {
  if (typeof fn !== 'function') throw new Error('a modifier needs a function');
  MODIFIERS.push(fn);
}

// How much an effect is: its number, or its size read on its line's scale (A10).
const SCALE = { mood: 'mood', taint: 'weight', energy: 'effort' };
export function amountOf(effect) {
  if (typeof effect.much === 'number') return effect.much;
  return CONFIG.body.sizes[SCALE[effect.line] ?? 'amount'][effect.much] ?? 0;
}

// A body's own record of doses and conditions (an animal's `body`, your g.body).
const recordOf = (g, who) => (who === g ? g.body : (who.body ??= {}));
export const dosesOf = (g, who) => recordOf(g, who)?.doses ?? [];
const live = (g, d) => d.until == null || d.until > g.turn;

// Every effect on a line of a body now: its doses still running and what modifiers say.
function effectsOn(g, who, line) {
  const doses = dosesOf(g, who).filter((d) => d.line === line && live(g, d));
  const there = MODIFIERS.flatMap((fn) => fn(g, who) ?? []).filter((e) => e?.line === line);
  return [...doses, ...there];
}

// A level line's value: its base, then adds and takes, then sets (the last one).
export function statOf(g, who, line) {
  const L = LINES[line];
  if (!L?.level) return undefined;
  let v = L.base(g, who);
  let set = null;
  for (const e of effectsOn(g, who, line)) {
    const n = amountOf(e);
    if (e.does === 'adds') v += n;
    else if (e.does === 'takes') v -= n;
    else if (e.does === 'sets') set = n;
  }
  if (set != null) v = set;
  return L.clamp ? L.clamp(v) : v;
}

// The mood's doses: what they add to how things stand, and the least they hold it at (J3).
export function moodHeld(g, who) {
  let adds = 0;
  let floor = 0;
  for (const e of effectsOn(g, who, 'mood')) {
    if (e.does === 'adds') adds += amountOf(e);
    else if (e.does === 'sets') floor = Math.max(floor, amountOf(e));
  }
  return { adds, floor };
}

// Doses that have run out go (each body's clock calls it).
export function endDoses(g, who) {
  const rec = recordOf(g, who);
  if (rec?.doses?.length) rec.doses = rec.doses.filter((d) => live(g, d));
  if (rec?.conditions) for (const [k, c] of Object.entries(rec.conditions)) if (c.until != null && c.until <= g.turn) delete rec.conditions[k];
}

// A dose: held for its time, then gone. A second from the same source on the same line renews its
// time and does not add (A10); from another source it adds.
function addDose(g, who, effect) {
  const rec = recordOf(g, who);
  rec.doses ??= [];
  const long = effect.long;
  const until = typeof long === 'object' && long?.dose != null ? g.turn + long.dose : null;
  const had = effect.source != null && rec.doses.find((d) => d.line === effect.line && d.source === effect.source);
  if (had) had.until = until == null || had.until == null ? null : Math.max(had.until, until);
  else rec.doses.push({ ...effect, until });
}

// Does a bad thing take hold of a body (A9)? Half the time at a weight equal to its will, more or
// less by the points between; its will counts lower for each step of vigour below nothing.
export function takesHold(g, who, weight) {
  const H = CONFIG.body.hold;
  const vigour = who === g ? g.body.vigour : who.vigour ?? 0;
  const will = statOf(g, who, 'will') - H.vigour * Math.max(0, -vigour);
  const p = Math.max(H.least, Math.min(H.most, H.even + H.per * (weight - will)));
  return float(rngOf(g, 'body.hold')) < p;
}

// Lift: a line's own lifting where it has one (a sickness cured); a condition goes; a level line's
// doses (from that source, if one is named) go.
function lift(g, who, effect) {
  const own = LINES[effect.line]?.lift;
  if (own) return own(g, who, effect) !== false;
  const rec = recordOf(g, who);
  if (KINDS.conditions[effect.line]) {
    const had = !!rec.conditions?.[effect.line];
    if (had) delete rec.conditions[effect.line];
    return had;
  }
  const n = rec.doses?.length ?? 0;
  if (n) rec.doses = rec.doses.filter((d) => !(d.line === effect.line && (effect.source == null || d.source === effect.source)));
  return (rec.doses?.length ?? 0) < n;
}

// Lines that are another part of the body's own records (wave A merge: the sicknesses, so that
// another system's `apply(g, who, { line: 'ague' })` gives the sickness its course): fn(g, who,
// effect, ev) => took. Filled by sickness.js.
const ROUTES = {};
export function defineRoute(line, fn) {
  ROUTES[line] = fn;
}

// An effect lands. Returns { took }: whether it took hold and changed anything.
export function apply(g, who, effect, { ev = [], by = null } = {}) {
  if (!effect || !who) return { took: false };
  if (ROUTES[effect.line]) return { took: !!ROUTES[effect.line](g, who, effect, ev) };
  const L = LINES[effect.line] ?? (KINDS.conditions[effect.line] ? LINES.condition : null);
  if (!L) return { took: false };
  if (effect.hold != null && !takesHold(g, who, effect.hold)) return { took: false };
  if (effect.does === 'lifts') return { took: lift(g, who, effect) };
  const long = effect.long ?? 'once';
  const dose = typeof long === 'object' || long === 'healed' || long === 'good';
  // a level line is only ever read through its doses: once, for good or until healed, its dose
  // has no end
  if (L.level) {
    addDose(g, who, { ...effect, long: typeof long === 'object' ? long : null });
    return { took: true };
  }
  if (L.held && dose) {
    addDose(g, who, effect);
    return { took: true };
  }
  return { took: L.apply(g, who, effect, amountOf(effect), { ev, by }) !== false };
}

// ---- the level lines -------------------------------------------------------------------------------

const STAT = (v) => Math.max(0, Math.min(20, v));
// an animal's own number for a stat, from its kind's row
const rowStat = (who, stat) => who.body?.stats?.[stat] ?? rowOf(who).stats?.[stat] ?? 10;
defineLine('strength', { level: true, clamp: STAT, base: (g, who) => (who === g ? g.str : rowStat(who, 'strength')) });
defineLine('will', { level: true, clamp: STAT, base: (g, who) => (who === g ? g.will : rowStat(who, 'will')) });
defineLine('speed', { level: true, clamp: STAT, base: (g, who) => (who === g ? g.body.stats.speed : rowStat(who, 'speed')) });
defineLine('perception', { level: true, clamp: STAT, base: (g, who) => (who === g ? g.body.stats.perception : rowStat(who, 'perception')) });
// the top of hp (A5): yours, or an animal's as its food has made it
defineLine('topHp', { level: true, clamp: (v) => Math.max(1, v), base: (g, who) => (who === g ? g.maxHp : maxHpOf(who)) });
// points of weakness besides those the sheet works out (a poison's, B6)
defineLine('weakness', { level: true, clamp: (v) => Math.max(0, v), base: () => 0 });

// A condition by its word (KINDS.conditions): held for a dose's time, or until lifted.
defineLine('condition', {
  apply: (g, who, effect) => {
    const rec = recordOf(g, who);
    rec.conditions ??= {};
    const long = effect.long;
    const until = typeof long === 'object' && long?.dose != null ? g.turn + long.dose : null;
    rec.conditions[effect.line] = { since: g.turn, until, ...(effect.source != null && { source: effect.source }) };
    return true;
  },
});

// ---- the residues (I1 to I3, I9) ---------------------------------------------------------------------

// Where a colour's weight goes, by Roy's rule: red the body, green feeling, blue the mind, a colour
// between two both (I2). flesh at half weight; white a third to each; black all onto the fullest.
const SEATS = {
  red: ['tartar'],
  'light-green': ['gall'],
  'deep-green': ['gall'],
  'light-blue': ['vapour'],
  'deep-blue': ['vapour'],
  'light-yellow': ['tartar', 'gall'],
  'deep-yellow': ['tartar', 'gall'],
  violet: ['tartar', 'vapour'],
  flesh: ['tartar'],
  white: ['tartar', 'gall', 'vapour'],
};
export const SEAT_NAMES = ['tartar', 'gall', 'vapour'];
export function shares(color, weight, residue = { tartar: 0, gall: 0, vapour: 0 }) {
  if (color === 'black') {
    const top = SEAT_NAMES.reduce((a, b) => (residue[b] > residue[a] ? b : a), 'tartar');
    return { [top]: weight };
  }
  const seats = SEATS[color];
  if (!seats) return {};
  const w = color === 'flesh' ? weight / 2 : weight;
  const each = w / seats.length;
  return Object.fromEntries(seats.map((s) => [s, each]));
}

// A taint lands: on you, its weight into the seats; on an animal, its one taint (part 05).
defineLine('taint', {
  apply: (g, who, effect, n) => {
    if (n <= 0 || !effect.color) return false;
    if (who !== g) {
      const rec = recordOf(g, who);
      if (!rec.taint || rec.taint.weight <= n) rec.taint = { color: effect.color, weight: n };
      return true;
    }
    const r = g.body.residue;
    for (const [seat, w] of Object.entries(shares(effect.color, n, r))) {
      r[seat] += w;
      r.taken[seat] += w;
    }
    return true;
  },
});

// The residues fall with time toward their floors, a fifth of all each has taken (I3, I9).
export function settleResidues(g, turns, more = 0, only = null) {
  const R = CONFIG.body.residue;
  const r = g.body.residue;
  for (const seat of only ?? SEAT_NAMES) {
    const floor = r.taken[seat] * R.floor;
    r[seat] = Math.max(floor, r[seat] - turns / R.falls - more);
  }
}
