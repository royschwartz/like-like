// Luck (part 02 rule 22): a store from 0 to 3, each point lasting until it is spent or ~300 turns.
// When harm comes to you by chance, one point is spent and the harm does not happen; the game
// spends it on the first such harm that comes. Three harms are reached from here:
//
//   - the slip of an act of your own (cast.js asks spendLuck before a slip lands);
//   - the hurt of a fall: part 04's light lands you unhurt (the body's fall reads it), so a point of
//     luck lays it on you as you fall and takes it off after;
//   - a blow that lands on you: what the animals' and the lords' turns took off you, that did not
//     kill or fell you, is given back (your hp, a new injury or one it worsened, a stun), a point
//     spent; one that would kill or fell you the body's harm asks of `magic.spare` before it lands
//     (the wave B merge), and it is turned whole.
//
// Nothing else: never a lord's taking of love, hunger, sickness, or what is not chance.

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { on } from '../../core/hooks.js';
import { say, canSay } from '../../core/log.js';
import { apply, injuriesOf, mendInjury, mendGrade, GRADES, hasCondition, isHelpless } from '../body/api.js';
import { ms } from './state.js';

const L = () => CONFIG.magic.luck;

// Your points of luck now (those run out go).
export function luckOf(g) {
  const s = ms(g);
  s.luck = s.luck.filter((until) => until > g.turn);
  return s.luck.length;
}
export function addLuck(g, n = 1) {
  const s = ms(g);
  luckOf(g);
  for (let k = 0; k < n && s.luck.length < L().most; k++) s.luck.push(g.turn + L().lasts);
}
// Spend the point that runs out first. Returns whether there was one.
export function spendLuck(g) {
  if (!luckOf(g)) return false;
  const s = ms(g);
  s.luck.sort((a, b) => a - b).shift();
  return true;
}
const sayLuck = (g) => {
  if (canSay(g, TEXT.magic.log.luck)) say(g, TEXT.magic.log.luck, 'good');
};

// ---- a fall --------------------------------------------------------------------------------------

on('fell', (g) => {
  if (!g.body || !luckOf(g) || g.body.conditions?.light) return null;
  apply(g, g, { line: 'light', does: 'adds', long: { dose: 1 }, source: 'magic.luck' });
  ms(g).fallLuck = true;
  return null;
}, { order: -10 });
on('fell', (g) => {
  const s = ms(g);
  if (!s.fallLuck) return null;
  s.fallLuck = false;
  apply(g, g, { line: 'light', does: 'lifts' });
  spendLuck(g);
  return TEXT.magic.log.luck;
}, { order: 50 });

// ---- a blow --------------------------------------------------------------------------------------

const RANK = (grade) => GRADES.indexOf(grade);
on('turn.animals', (g) => {
  const s = ms(g);
  s.before = g.body && luckOf(g) ? { hp: g.hp, injuries: Object.fromEntries(Object.entries(injuriesOf(g, g)).map(([p, inj]) => [p, inj.grade])), stunned: hasCondition(g, g, 'stunned') } : null;
}, { order: -1000 });
on('turn.lords', (g, ev, t) => {
  const s = ms(g);
  const b = s.before;
  s.before = null;
  if (!b || t.died || g.hp <= 0 || !(g.hp < b.hp) || isHelpless(g, g) && !hasCondition(g, g, 'stunned')) return;
  if (!spendLuck(g)) return;
  apply(g, g, { line: 'hp', does: 'adds', much: b.hp - g.hp });
  for (const [place, inj] of Object.entries(injuriesOf(g, g))) {
    const was = b.injuries[place];
    if (!was) mendInjury(g, g, place);
    else for (let k = RANK(inj.grade); k > RANK(was); k--) mendGrade(g, g, place);
  }
  if (!b.stunned && hasCondition(g, g, 'stunned')) apply(g, g, { line: 'stunned', does: 'lifts' });
  sayLuck(g);
}, { order: 1000 });

// A blow by chance that would kill or fell you (the body's harm asks; the wave B merge): turned
// whole, a point spent.
on('magic.spare', (g) => {
  if (!g.body || !spendLuck(g)) return null;
  sayLuck(g);
  return true;
});

// The word lucky on the attributes page, counted as the log counts (rule 32.4).
export function luckWord(g) {
  const n = luckOf(g);
  if (!n) return null;
  return n > 1 ? `${TEXT.magic.attr.lucky} ×${n}` : TEXT.magic.attr.lucky;
}
