// The three residues (part 08 I, 3.6, 3.7): whatever you eat leaves something behind, in three
// hidden counts, one in each seat: tartar in the belly (sickness), gall in the heart (melancholy),
// vapour in the head (madness). Each count's grade shows as one word, from The Way of Tarot: at 4,
// 8, 12 and 16, impure, polluted, toxic, putrid; unsatisfied, depressed, bitter, unloved;
// visionary, lunatic, demented, fool. A fifth of all a seat takes stays for good (I9: "everything
// you eat makes you sick in the end", Roy, December 6). What each word does:
//
//   impure      rest gives hp half as fast
//   polluted    rest gives no hp; a step of vigour back only for every two meals; will 2 lower
//               against poison and sickness
//   toxic       the top of hp 2 lower; a surfeit 1 time in 3 after any tainted meal
//   putrid      1 hp every 200 turns; grave: 1 more to the price of waking
//   unsatisfied a gain of 4 love or more comes in 1 short
//   depressed   a gain of 2 or more comes in 1 short; a sleep takes 150 turns; the mood settles
//               half as fast
//   bitter      every gain comes in 1 short
//   unloved     every gain is halved; a love goes every 300 turns; grave
//   visionary, lunatic, demented, fool: madness (madness.js)
//
// An animal keeps one taint (part 05): plain or heavy, it shows as its seat's word (I8). Claude's
// numbers on part 08's rules, provisional.

import { CONFIG } from '../../config.js';
import { shares, SEAT_NAMES, defineLine, statOf, defineModifier } from './effects.js';
import { rowOf } from '../animals/api.js';

// Each seat's four words, by grade.
export const SEAT_WORDS = {
  tartar: ['impure', 'polluted', 'toxic', 'putrid'],
  gall: ['unsatisfied', 'depressed', 'bitter', 'unloved'],
  vapour: ['visionary', 'lunatic', 'demented', 'fool'],
};
// The colour each seat's words are drawn in (O9): red the belly, deep green the heart, deep blue
// the head.
export const SEAT_COLOR = { tartar: 'red', gall: 'deep-green', vapour: 'deep-blue' };

// A count's grade: 0 none, 1 slight .. 4 grave (I5).
export function gradeOf(count) {
  const G = CONFIG.body.grades;
  let n = 0;
  for (const at of G) if (count >= at - 1e-9) n++;
  return n;
}

// A seat's word for a count, or null.
export const seatWord = (seat, count) => SEAT_WORDS[seat][gradeOf(count) - 1] ?? null;

// Your residue counts, with the floor indifference holds the gall at (J7).
export function residueOf(g, seat) {
  const r = g.body?.residue;
  if (!r) return 0;
  const n = r[seat] ?? 0;
  return seat === 'gall' && hasTrauma(g, 'indifferent') ? Math.max(n, CONFIG.body.residues.indifferent) : n;
}
const hasTrauma = (g, key) => g.body?.traumas?.some((t) => t.key === key);

// Your seats' words now, belly, heart, head.
export function residueWords(g) {
  if (!g.body) return [];
  return SEAT_NAMES.map((s) => seatWord(s, residueOf(g, s))).filter(Boolean);
}
export const hasWord = (g, word) => residueWords(g).includes(word);
// At or past a grade of a seat: 'polluted' or worse is at('tartar', 2).
export const atGrade = (g, seat, n) => gradeOf(residueOf(g, seat)) >= n;

// An animal's taint, plain or heavy, as its seat's word (I8): the fuller seat its colour loads.
export function animalTaintWord(who) {
  const t = who?.body?.taint;
  if (!t?.color || !(t.weight >= CONFIG.body.sizes.weight.plain)) return null;
  const s = shares(t.color, t.weight);
  const seat = Object.entries(s).sort((a, b) => b[1] - a[1])[0]?.[0];
  if (!seat) return null;
  return SEAT_WORDS[seat][t.weight >= CONFIG.body.sizes.weight.heavy ? 2 : 1];
}

// ---- what the words do ------------------------------------------------------------------------------

// Rest's share of hp (3.6): impure half, polluted none.
export function restShare(g) {
  if (atGrade(g, 'tartar', 2)) return 0;
  if (atGrade(g, 'tartar', 1)) return 0.5;
  return 1;
}

// Toxic: the top of hp 2 lower (A5). Read live through statOf.
defineModifier((g, who) => (who === g && g.body && atGrade(g, 'tartar', 3) ? [{ line: 'topHp', does: 'takes', much: CONFIG.body.residues.toxicTop, source: 'toxic' }] : []));

// The heart's tax on love coming in (L4, 3.6): unsatisfied a gain of 4 or more 1 short; depressed
// a gain of 2 or more 1 short; bitter every gain 1 short; unloved every gain halved.
export function heartsTax(g, n) {
  const grade = gradeOf(residueOf(g, 'gall'));
  if (grade >= 4) return Math.floor(n / 2);
  if (grade >= 3) return Math.max(0, n - 1);
  if (grade >= 2) return n >= 2 ? n - 1 : n;
  if (grade >= 1) return n >= 4 ? n - 1 : n;
  return n;
}

// Weight into a seat that is not a taint (I7): a lord's taking and mourning load the gall, a
// crisis and sleeplessness the vapour. The floor rises with it, as with any weight (I9).
export function load(g, seat, n) {
  const r = g.body?.residue;
  if (!r || !(n > 0)) return;
  r[seat] += n;
  r.taken[seat] += n;
}
// Weight off a seat, never below its floor (vomiting, a bane).
export function unload(g, seat, n) {
  const r = g.body?.residue;
  if (!r || !(n > 0)) return;
  r[seat] = Math.max(r.taken[seat] * CONFIG.body.residue.floor, r[seat] - n);
}

// The residue lines (5.4), one a seat, for other parts to load or ease directly: adds is weight
// in (its floor rises), takes is weight off to its floor (a bane).
for (const seat of SEAT_NAMES) {
  defineLine(seat, {
    apply: (g, who, effect, n) => {
      if (who !== g) return false;
      if (effect.does === 'adds') load(g, seat, n);
      else if (effect.does === 'takes') unload(g, seat, n);
      else return false;
      return true;
    },
  });
}

// ---- in measure or in excess (I6), for part 04 ---------------------------------------------------------

// Is a dose of a colour in measure for a body (its good face), or in excess (its bad face)? The
// dose counts its own weight first; the threshold is the grade ladder by size (small 4, medium 8,
// large 12, a lord 16: yours is 8), up 1 for every two points of will over 10 and down 1 for every
// two under; where a colour's weight is shared between two seats, the fuller seat decides.
export function inMeasure(g, who, color, weight = 0) {
  const lord = !!who?.lord || (g.lords ?? []).includes(who);
  const BY = { tiny: 4, small: 4, medium: 8, large: 12 };
  let threshold = who === g ? 8 : lord ? 16 : BY[rowOf(who)?.size] ?? 8;
  threshold += Math.trunc((statOf(g, who, 'will') - 10) / 2);
  const add = shares(color, weight, who === g ? g.body?.residue : undefined);
  let fuller = 0;
  for (const [seat, w] of Object.entries(add)) {
    let have = 0;
    if (who === g) have = residueOf(g, seat);
    else {
      const t = who?.body?.taint;
      if (t && shares(t.color, t.weight)[seat]) have = t.weight;
    }
    fuller = Math.max(fuller, have + w);
  }
  return fuller < threshold;
}
