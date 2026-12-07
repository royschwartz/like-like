// Wounds and injuries (part 08 F, A7, G1; ARCHITECTURE.md 3.6). A wound is hp lost, and mends
// with rest; an injury is what a wound leaves in a place, and it stays through sleep and death
// (December 1: "afflictions carry on past death"). Five places (head, chest, belly, arm, leg), one
// injury to each, in four grades (slight, plain, heavy, grave), of three kinds (blunt, sharp,
// burning). A new one on a place that has one mounts (F3): worse, it takes the old one's place;
// lighter, the old one's time begins again; the same, it goes up a grade. Left alone it lasts its
// grade's time (150, 300, 1500 turns, built; grave for good), only while the body is fed, twice as
// fast asleep in a bed, half as fast while it festers. Each counts weakness (B6) and weakens what
// its place does (F5). A sharp one, plain or worse and not bandaged, bleeds (F6); an open one may
// fester (F7); a broken limb not set mends crooked (F8).
//
// The built afflictions are injuries now (F4: "the three built names stay"): a fall's sprain of
// the leg keeps the name "sprain", a fall's break "broken bone", and bare feet on dirt make the
// slight sharp injury of the leg named "bleeding feet" (December 3). Every body has them: you in
// g.body.injuries, an animal in its record's body.injuries. Claude's rules on part 08's tables,
// provisional.

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { float } from '../../rng.js';
import { terrainGrid } from '../../grid.js';
import { on, first } from '../../core/hooks.js';
import { defineModifier } from './effects.js';
import { rngOf } from '../../core/state.js';
import { say, canSay } from '../../core/log.js';
import { wearWorn, worn, held } from '../items/api.js';
import { rowOf, animalsOf } from '../animals/api.js';

export const GRADES = ['slight', 'plain', 'heavy', 'grave'];
export const PLACES = ['head', 'chest', 'belly', 'arm', 'leg'];
const rank = (grade) => GRADES.indexOf(grade);
const I = () => CONFIG.body.injury;

// A body's own record (yours is g.body), and its injuries by place.
const recOf = (g, who) => (who === g ? g.body : (who.body ??= {}));
export const injuriesOf = (g, who) => {
  const rec = recOf(g, who);
  return (rec.injuries ??= {});
};
// Places that have mended crooked, for good (F8): { arm: true }.
export const crookedOf = (g, who) => recOf(g, who).crooked ?? {};

// How long an injury of a grade lasts left alone: its turns, or Infinity for good.
const lasts = (grade) => I().lasts[grade] ?? Infinity;

// ---- making them ----------------------------------------------------------------------------------

// An injury lands on a place of a body (F3). `name` keeps a built name while the injury is as it
// came ('sprain', 'broken', 'feet'). Returns the injury on that place now.
export function injure(g, who, { place, kind = 'blunt', grade = 'slight', name = null, by = null }, ev = []) {
  if (!PLACES.includes(place) || !GRADES.includes(grade)) return null;
  const all = injuriesOf(g, who);
  const old = all[place];
  let inj;
  if (!old || rank(grade) > rank(old.grade)) {
    inj = { kind, grade, since: g.turn, left: lasts(grade), tended: {}, bled: 0, name, by: by === g ? 'g' : by };
  } else if (rank(grade) < rank(old.grade)) {
    old.left = lasts(old.grade);
    return old;
  } else {
    // the same grade again: one grade up, its time begun again (two sprains of a leg are a break)
    const up = GRADES[Math.min(GRADES.length - 1, rank(grade) + 1)];
    inj = { kind: rank(up) > rank(grade) ? kind : old.kind, grade: up, since: g.turn, left: lasts(up), tended: {}, bled: 0, name: up === grade ? old.name : null, by: by === g ? 'g' : by ?? old.by };
  }
  all[place] = inj;
  if (who === g) ev.push({ type: 'injury', place, grade: inj.grade, kind: inj.kind });
  return inj;
}

// Where a blow lands (E5): its own place if it names one; low (a fall, anything small) on a leg 70
// in a hundred, else an arm; otherwise by the table.
export function placeOf(g, who, blow = {}) {
  if (PLACES.includes(blow.place)) return blow.place;
  const rng = rngOf(g, 'body.place');
  if (blow.low) return float(rng) < I().low ? 'leg' : 'arm';
  const table = Object.entries(I().places);
  let r = float(rng) * table.reduce((n, [, w]) => n + w, 0);
  for (const [place, w] of table) if ((r -= w) < 0) return place;
  return table[0][0];
}

// The size of a wound (F2): for you by its harm in hp; for another body by the part of its
// ordinary hp it took.
export function woundSize(g, who, n) {
  if (n <= 0) return null;
  if (who === g) {
    const Y = I().you;
    return n >= Y.grave ? 'grave' : n >= Y.heavy ? 'heavy' : n >= Y.plain ? 'plain' : 'slight';
  }
  const T = I().them;
  const share = n / Math.max(1, ordinaryHp(who));
  return share >= T.grave ? 'grave' : share >= T.heavy ? 'heavy' : share >= T.plain ? 'plain' : 'slight';
}
const ordinaryHp = (who) => who.lord ? who.hp : rowOf(who)?.hp ?? who.hp ?? 1;

// What a wound leaves (F2): by its size, one roll; the blow that kills or knocks out always leaves
// one, plain at least. Returns the grade, or null.
export function leftBy(g, size, killing = false) {
  let grade = null;
  if (size) {
    const r = float(rngOf(g, 'body.wound'));
    for (const [upTo, gr] of I().leaves[size]) if (r < upTo) {
      grade = gr;
      break;
    }
  }
  if (killing && (!grade || rank(grade) < rank('plain'))) grade = 'plain';
  return grade;
}

// ---- words ----------------------------------------------------------------------------------------

// Its word (F4): the kind and the grade, then the place; a limb's plain blunt one is sprained; a
// grave one the place's own word; a built name while it is as it came.
export function injuryWord(place, inj) {
  const W = TEXT.body.injury;
  if (inj.name && TEXT.body.affliction[inj.name]) return TEXT.body.affliction[inj.name];
  if (inj.grade === 'grave') return W.grave[place];
  const kind = W.word[inj.kind] ?? W.word.blunt;
  const word = inj.kind === 'blunt' && inj.grade === 'plain' && (place === 'arm' || place === 'leg') ? W.sprained : kind[inj.grade];
  return W.named(word, W.place[place]);
}

// What its brackets say: how it has been tended, and festering (O4).
export function injuryHow(inj) {
  const T = TEXT.body.injury.tended;
  const list = ['bandaged', 'set', 'washed'].filter((k) => inj.tended?.[k]).map((k) => T[k]);
  if (inj.festers) list.push(TEXT.body.injury.festering);
  return list;
}

// Every injury of a body, gravest first, then by place: [{ place, inj }].
export function injuryList(g, who) {
  return Object.entries(injuriesOf(g, who))
    .map(([place, inj]) => ({ place, inj }))
    .sort((a, b) => rank(b.inj.grade) - rank(a.inj.grade) || PLACES.indexOf(a.place) - PLACES.indexOf(b.place));
}

// ---- what they do -----------------------------------------------------------------------------------

// Is it tended (G2): any of the three acts done to it.
export const isTended = (inj) => !!(inj.tended?.bandaged || inj.tended?.set || inj.tended?.washed);

// Its points of weakness (A7, B6): slight 0, plain 1, heavy 2, grave 1; tended, a point less. A
// pill lifts it for its time.
export function injuryWeakness(g, inj) {
  if (eased(g, inj)) return 0;
  const w = I().weakness[inj.grade] ?? 0;
  return inj.grade !== 'grave' && isTended(inj) ? Math.max(0, w - I().tended) : w;
}
const eased = (g, inj) => inj.eased != null && inj.eased > g.turn;

// The sum of a body's injuries' weakness.
export const injuriesWeakness = (g, who) => Object.values(injuriesOf(g, who)).reduce((n, inj) => n + injuryWeakness(g, inj), 0);

// What a body's injuries do to it now (F5), merged: { perception, will, strength, swing, breath,
// air, blow, meal, rest, holds, halve, noLarge, noClimb, noJump, step, limp, badJump, frights }.
// A crooked place is a slight injury of it for good (F8). A pill lifts the slowing; so does a staff
// in your hand (part 07).
export function hurtsOf(g, who) {
  const out = {};
  const add = (place, grade, inj) => {
    const h = I().hurts[place]?.[grade] ?? {};
    for (const [k, v] of Object.entries(h)) {
      if ((k === 'step' || k === 'limp') && ((inj && eased(g, inj)) || (who === g && staffInHand(g)))) continue;
      if (typeof v === 'boolean') out[k] = out[k] || v;
      else if (k === 'breath' || k === 'meal' || k === 'holds' || k === 'rest') out[k] = Math.min(out[k] ?? Infinity, v);
      else if (k === 'step' || k === 'air' || k === 'blow' || k === 'frights') out[k] = Math.max(out[k] ?? 0, v);
      else if (k === 'limp') out[k] = Math.min(out[k] ?? Infinity, v);
      else out[k] = (out[k] ?? 0) + v;
    }
  };
  for (const [place, inj] of Object.entries(injuriesOf(g, who))) add(place, inj.grade, inj);
  for (const place of Object.keys(crookedOf(g, who))) if (!injuriesOf(g, who)[place]) add(place, 'slight', null);
  return out;
}
const staffInHand = (g) => held(g)?.key === 'staff';

// The stats they take (F5), read live through statOf: perception, will and strength, and a heavy
// arm's strength halved (built: the broken bone).
defineModifier((g, who) => {
  if (who !== g && !who?.body?.injuries && !who?.body?.crooked) return [];
  if (who === g && !g.body) return [];
  const h = hurtsOf(g, who);
  const out = [];
  for (const line of ['perception', 'will', 'strength']) if (h[line]) out.push({ line, does: 'takes', much: h[line], source: 'injury' });
  if (h.halve) {
    const base = who === g ? g.str : who.body?.stats?.strength ?? rowOf(who)?.stats?.strength ?? 10;
    out.push({ line: 'strength', does: 'takes', much: Math.floor(base / 2), source: 'injury.halve' });
  }
  return out;
});

// Does a body bleed now (F6): an unbandaged sharp injury, plain or worse, not stanched.
export const bleeds = (inj) => inj.kind === 'sharp' && rank(inj.grade) >= rank('plain') && !inj.tended?.bandaged && !inj.stanched;
export const isBleeding = (g, who) => Object.values(injuriesOf(g, who)).some(bleeds);

// An open injury (F7): sharp or burning, plain or worse, that may fester: not washed, and not
// bandaged with something clean.
export const isOpen = (inj) => (inj.kind === 'sharp' || inj.kind === 'burning') && rank(inj.grade) >= rank('plain') && !inj.tended?.washed && !inj.tended?.clean;

// ---- time -----------------------------------------------------------------------------------------

// Turns pass for a body's injuries: `rate` times as fast (2 in a bed, part 04's healing). They mend
// only while it is fed: not starved or worse (G1, D3), nor while what it took stops all mending
// (dry, sick, repressed: part 04's faces). Festering, half as fast. What has mended goes: a
// broken limb that was never set leaves its place crooked for good (F8).
export function mendInjuries(g, who, turns, rate = 1, ev = []) {
  const all = injuriesOf(g, who);
  if (!turns || !Object.keys(all).length) return [];
  if (!mends(g, who)) return [];
  const gone = [];
  for (const [place, inj] of Object.entries(all)) {
    if (inj.grade === 'grave') continue;
    // a broken arm or leg not set within its time will mend crooked
    if (brokenLimb(place, inj) && !inj.tended.set && g.turn - inj.since >= I().crooked) inj.crooked = true;
    inj.left -= turns * rate * (inj.festers ? 0.5 : 1);
    if (inj.left > 0) continue;
    delete all[place];
    if (inj.crooked) (recOf(g, who).crooked ??= {})[place] = true;
    gone.push({ place, inj });
  }
  return gone;
}
const brokenLimb = (place, inj) => (place === 'arm' || place === 'leg') && inj.kind === 'blunt' && inj.grade === 'heavy';
function mends(g, who) {
  const rec = recOf(g, who);
  const vigour = who === g ? g.body.vigour : who.vigour ?? 0;
  if (vigour <= -2) return false;
  const c = rec.conditions ?? {};
  return !c.dry && !c.sick && !c.repressed;
}

// Mend an injury at once (a treatment, ditimo): gone, with its festering; never a grave one.
export function mendInjury(g, who, place) {
  const all = injuriesOf(g, who);
  const inj = all[place];
  if (!inj || inj.grade === 'grave') return false;
  delete all[place];
  return true;
}

// Mend an injury by one grade (part 04's slough): never a grave one; slight, it is gone.
export function mendGrade(g, who, place) {
  const all = injuriesOf(g, who);
  const inj = all[place];
  if (!inj || inj.grade === 'grave') return false;
  if (inj.grade === 'slight') {
    delete all[place];
    return true;
  }
  const down = GRADES[rank(inj.grade) - 1];
  all[place] = { ...inj, grade: down, left: Math.min(inj.left, lasts(down)), name: null };
  return true;
}

// ---- the built causes ---------------------------------------------------------------------------------

// Down a hole, not by a rope (F9, built): what is on your legs and feet may wear, and you may break
// a bone (1 in 10) or else sprain (3 in 10), a leg 70 in a hundred, else an arm; with something
// already wrong in a leg, both chances double; lame, a jump never lands well. What you wear may
// soften it (nothing does now: the sneakers guard your feet). Part 04's light lands you unhurt.
// The line it says is its answer: the way down says it, after what you land in if both fit.
on('fell', (g, ev) => {
  const f = CONFIG.body.fall;
  wearWorn(g, CONFIG.items.wears.landing, ['legs', 'feet']);
  if (g.body?.conditions?.light) return null;
  // what you land in (the environment's landingOf through the `landing` hook): deep water none,
  // soft ground half, hard ground half again
  const land = first('landing', g) ?? 1;
  if (land <= 0) return null;
  const soft = worn(g).reduce((m, w) => m * (w.falls ?? 1), 1) * land;
  const leg = injuriesOf(g, g).leg || crookedOf(g, g).leg ? f.wrongLeg : 1;
  const r = float(rngOf(g, 'fate'));
  let id = r < f.broken * soft * leg ? 'broken' : r < (f.broken + f.sprain) * soft * leg ? 'sprain' : null;
  if (!id && hurtsOf(g, g).badJump) id = 'sprain';
  if (!id) return null;
  const place = float(rngOf(g, 'body.place')) < f.leg ? 'leg' : 'arm';
  const grade = id === 'broken' ? 'heavy' : 'plain';
  const name = id === 'broken' || place === 'leg' ? id : null;
  const inj = injure(g, g, { place, kind: 'blunt', grade, name }, ev);
  if (inj.name === id) return id === 'broken' ? TEXT.body.affliction.gotBroken : TEXT.body.affliction.gotSprain;
  return TEXT.body.injury.comes(injuryWord(place, inj));
});

// With nothing on your feet, a step onto bare ground may cut them (December 3: "your feet will
// just start to bleed and stuff without them", the sneakers): a slight sharp injury of the leg,
// "bleeding feet". Never on grass, nor on the top room's tiles. Its own chances ('feet').
on('stepped', (g, room, x, y, ev) => {
  const c = room.t[terrainGrid(room.t).idx(x, y)];
  if (c !== 'floor' || room.style === 'tiled') return;
  if (worn(g).some((w) => w.feet)) return;
  if (float(rngOf(g, 'feet')) >= CONFIG.body.feet.cut) return;
  const had = injuriesOf(g, g).leg;
  const inj = injure(g, g, { place: 'leg', kind: 'sharp', grade: 'slight', name: 'feet' }, ev);
  if (!had && inj?.name === 'feet') say(g, TEXT.body.affliction.gotFeet, 'bad');
}, { order: 20 });

// A step's turns (F5): a plain leg 2, a heavy one 3; a slight, grave or crooked leg one step in
// three 2 (counted, so it is the same every time).
on('stepTurns', (g) => {
  if (!g.body) return 1;
  const h = hurtsOf(g, g);
  if (h.step) return h.step;
  if (h.limp) {
    g.body.limp = ((g.body.limp ?? 0) + 1) % h.limp;
    return g.body.limp === 0 ? 2 : 1;
  }
  return 1;
});

// The built afflictions by their ids, as injuries (for whoever called afflict): a sprain of the
// leg, a broken bone of the leg, bleeding feet.
export function afflict(g, id, ev = []) {
  const spec = { sprain: { grade: 'plain', kind: 'blunt' }, broken: { grade: 'heavy', kind: 'blunt' }, feet: { grade: 'slight', kind: 'sharp' } }[id];
  if (!spec) return null;
  return injure(g, g, { place: 'leg', ...spec, name: id }, ev);
}

// What has healed is said, where the action has room for it (decision 83).
export function sayHealed(g, gone) {
  const A = TEXT.body.affliction;
  for (const { place, inj } of gone) {
    const line = inj.name === 'feet' ? A.healsFeet : A.heals(injuryWord(place, inj));
    if (canSay(g, line)) say(g, line, 'good');
  }
}

// The animals of your level mend a turn at a time, as you do (F11).
on('turn.animals', (g, ev) => {
  for (const a of animalsOf(g.level)) if (a.body?.injuries) mendInjuries(g, a, 1, 1, ev);
}, { order: 11 });
