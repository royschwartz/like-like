// What makes an act likelier to slip, and what steadies it (part 02 rules 18 to 21): the doubts
// (dim, unready, stirred or confused, winded, weak or failing, hurried, will under 10, what ails
// the school's seat), less the steadiers (care, will over 10, likes, the head's first grade for
// divination), give a word from sure to grave and a chance to slip. Likes are things of the act's
// colour there as it is done; an offering is one such thing you carry, given up to pay 1 love.

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { COLOURS, KINDS } from '../../core/hooks.js';
import { currentRoom } from '../../core/world.js';
import { itemRow, atOf, held, magicOf } from '../items/api.js';
import { statOf, isAfraid, isEnraged, isWinded, weaknessOf, hasCondition, residueOf, gradeOf } from '../body/api.js';
import { senseColor } from '../environment/api.js';
import { taintOf } from '../life/api.js';
import { kindOf as creatureRow } from '../animals/api.js';
import { actRow, knownOf, unreadyOf } from './know.js';
import { SCHOOLS } from './acts.js';

const M = () => CONFIG.magic;

// Each seat's words by grade (part 08's table 3.6), as the body's conditions have them.
const SEAT_WORDS = {
  tartar: ['impure', 'polluted', 'toxic', 'putrid'],
  gall: ['unsatisfied', 'depressed', 'bitter', 'unloved'],
  vapour: ['visionary', 'lunatic', 'demented', 'fool'],
};
const condWord = (key) => TEXT.body.condition?.[key] ?? key;

// The colour of a thing you carry or see, if it is one of the eleven: what a vessel holds, a magic
// weapon's, a book's cover, a material's or a small live thing's own.
export function colourOfThing(it) {
  if (!it) return null;
  const row = itemRow(it.key) ?? {};
  const small = row.alive ? Object.values(KINDS.small ?? {}).find((s) => s.item === it.key)?.color : null;
  const c = (it.liquid?.doses ? it.liquid.color : null) ?? magicOf(it)?.color ?? row.book?.color ?? it.color ?? row.color ?? small ?? row.glyph?.color ?? null;
  return COLOURS.includes(c) ? c : null;
}
// A living thing's colour: its kind's, and a taint it carries (part 05).
export function colourOfBody(g, rec) {
  if (!rec) return [];
  const out = [];
  if (rec.lord) out.push(KINDS.lords?.[rec.kind]?.color ?? null);
  else {
    out.push(creatureRow(rec)?.color ?? null);
    out.push(taintOf(g, rec)?.color ?? rec.body?.taint?.color ?? null);
  }
  return out.filter((c) => COLOURS.includes(c));
}

// The likes of an act of `color` now: the room's projected colour, the target's, what is in your
// hands or on your head, a face of that colour on your body (rule 19). Each a word.
export function likesOf(g, color, target = null) {
  if (!color) return [];
  const out = [];
  if (senseColor(currentRoom(g)) === color) out.push('room');
  if (target?.body && colourOfBody(g, target.body).includes(color)) out.push('target');
  if (target?.thing && colourOfThing(target.thing) === color) out.push('target');
  if (colourOfThing(held(g)) === color) out.push('hand');
  if (g.items.some((it) => atOf(it) === 'worn' && itemRow(it.key)?.on === 'head' && colourOfThing(it) === color)) out.push('head');
  const conds = g.body?.conditions ?? {};
  if (Object.keys(conds).some((k) => KINDS.conditions[k]?.family === 'face' && KINDS.conditions[k].color === color && hasCondition(g, g, k))) out.push('body');
  return out;
}

// What you carry that could be given up to an act of this colour (rule 20): a plant, a stone, a
// dose of essence or potion, a small living thing. Indices into g.items.
export function offeringsFor(g, color) {
  if (!color) return [];
  return g.items.map((it, k) => [it, k]).filter(([it]) => {
    const row = itemRow(it.key) ?? {};
    const fit = row.kind === 'material' || row.alive || (it.liquid?.doses > 0);
    return fit && atOf(it) !== 'worn' && colourOfThing(it) === color;
  }).map(([, k]) => k);
}

// The colour an act is done in: its own, or for the open essence what is in your hands.
export function colourOf(g, act) {
  const row = actRow(act);
  if (row?.thingColor) return colourOfThing(held(g)) ?? row.color;
  return row?.color ?? null;
}

// The doubts and steadiers on an act now, as done (`how`: 'hurried' | 'care' | null) at a target,
// with an offering or not: { doubts: [{ word, n }], steadies: [{ word, n }], left, word, chance }.
export function riskOf(g, act, { how = null, target = null } = {}) {
  const row = actRow(act);
  const W = TEXT.magic.word;
  const doubts = [];
  const steadies = [];
  const add = (list, word, n) => n > 0 && list.push({ word, n });
  if (knownOf(g, act) !== 'clear') add(doubts, W.dim, 1);
  add(doubts, W.unready, unreadyOf(g, act));
  if (g.body) {
    if (isAfraid(g) || isEnraged(g)) add(doubts, W.stirred, 1);
    else if (hasCondition(g, g, 'confused')) add(doubts, W.confused, 1);
    if (isWinded(g, g)) add(doubts, W.winded, 1);
    const weak = weaknessOf(g, g);
    const B = CONFIG.body.weakness;
    if (weak >= B.failing) add(doubts, W.failing, 2);
    else if (weak >= B.weak) add(doubts, W.weak, 1);
  }
  if (how === 'hurried') add(doubts, W.hurried, 1);
  const will = g.body ? statOf(g, g, 'will') : g.will;
  const { even, per } = M().will;
  if (will < even) add(doubts, W.will, Math.floor((even - will) / per));
  // what ails the school's seat: a doubt a grade from plain up (rule 18)
  const seat = SCHOOLS[row.school].seat;
  const grade = g.body ? gradeOf(residueOf(g, seat)) : 0;
  if (grade >= 2) add(doubts, condWord(SEAT_WORDS[seat][grade - 1]), grade - 1);
  // steadiers
  if (how === 'care') add(steadies, W.care, 1);
  if (will > even) add(steadies, W.will, Math.floor((will - even) / per));
  const likes = likesOf(g, colourOf(g, act), target);
  add(steadies, W.likes, Math.min(M().likesAtMost, likes.length));
  if (row.school === 'divination' && grade === 1) add(steadies, condWord('visionary'), 1);
  const sum = (list) => list.reduce((n, d) => n + d.n, 0);
  const left = Math.max(0, sum(doubts) - sum(steadies));
  const k = Math.min(M().risk.words.length - 1, left);
  return { doubts, steadies, left, word: M().risk.words[k], chance: M().risk.chance[k] };
}
