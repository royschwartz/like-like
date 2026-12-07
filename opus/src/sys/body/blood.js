// Bleeding and festering (part 08 F6, F7, 3.3), for every body, a turn at a time. A sharp injury,
// plain or worse, bleeds until it is bandaged (or a magic weapon's blood makes any wound bleed a
// while). Each 40 turns of bleeding cost a step of blood: one step of pale (1 weakness and 1
// strength a step, cold at the third). A plain cut stops by itself after two steps; a heavy one does
// not: at the third step still bleeding the body faints, helpless 50 turns, and dies if it still
// bleeds when it would come to. While it bleeds, rest gives no hp and flight costs double. A step of
// pale comes back every 300 turns while fed; a sleep in a bed or a treatment lifts one.
//
// An open injury (sharp or burning, plain or worse) not washed nor cleanly bandaged festers one
// time in four for each 150 turns it goes so, and the wound-fever comes with it; wetted in foul
// water, or in a room of flies, one time in two. A festering injury mends at half speed; washing it
// ends the festering. Claude's numbers, part 08's rules, provisional.

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { float } from '../../rng.js';
import { on } from '../../core/hooks.js';
import { defineModifier } from './effects.js';
import { rngOf } from '../../core/state.js';
import { say, canSay } from '../../core/log.js';
import { animalsOf } from '../animals/api.js';
import { lieDown } from './knock.js';
import { injuriesOf, bleeds, isOpen } from './injuries.js';
import { catchSickness } from './sickness.js';
import { has, lift } from './skin.js';

const BL = () => CONFIG.body.blood;
const recOf = (g, who) => (who === g ? g.body : (who.body ??= {}));

// Does a body bleed now: an injury that bleeds, or a magic weapon's blood on it.
export const bleedingNow = (g, who) => Object.values(injuriesOf(g, who)).some(bleeds) || has(g, who, 'bleeding');

// Pale takes 1 strength a step (3.3).
defineModifier((g, who) => {
  const pale = who === g ? g.body?.pale : who?.body?.pale;
  return pale > 0 ? [{ line: 'strength', does: 'takes', much: Math.min(BL().most, pale), source: 'pale' }] : [];
});

// Stop all bleeding (a treatment; waking after a death: M3). The injuries and the blood lost stay.
export function stanch(g, who) {
  for (const inj of Object.values(injuriesOf(g, who))) if (bleeds(inj)) inj.stanched = true;
  lift(g, who, 'bleeding');
}

// A step of pale lifted (a sleep in a bed, a treatment).
export function lessPale(g, who) {
  const rec = recOf(g, who);
  if (rec.pale > 0) rec.pale--;
}

// One turn of a body's blood. Returns 'faint' when the body faints now.
export function bloodTurn(g, who, ev = []) {
  const rec = recOf(g, who);
  const B = BL();
  rec.pale ??= 0;
  if (bleedingNow(g, who)) {
    rec.paleFor = 0;
    rec.bleedFor = (rec.bleedFor ?? 0) + 1;
    if (rec.bleedFor >= B.every) {
      rec.bleedFor = 0;
      rec.pale = Math.min(B.most, rec.pale + 1);
      for (const inj of Object.values(injuriesOf(g, who))) {
        if (!bleeds(inj)) continue;
        inj.bled = (inj.bled ?? 0) + 1;
        if (inj.grade === 'plain' && inj.bled >= B.plainStops) inj.stanched = true;
      }
      if (who === g && canSay(g, TEXT.body.log.comes(TEXT.body.condition.pale))) say(g, TEXT.body.log.comes(TEXT.body.condition.pale), 'bad');
      if (rec.pale >= B.faint && bleedingNow(g, who)) return 'faint';
    }
  } else {
    rec.bleedFor = 0;
    const vigour = who === g ? rec.vigour ?? 0 : who.vigour ?? 0;
    const fed = who === g ? rec.belly > 0 : vigour > -2;
    if (rec.pale > 0 && fed && ++rec.paleFor >= B.mends) {
      rec.paleFor = 0;
      rec.pale--;
    }
  }
  return null;
}

// One turn of festering: each open injury counts toward its roll.
export function festerTurn(g, who, ev = []) {
  const F = CONFIG.body.fester;
  for (const [place, inj] of Object.entries(injuriesOf(g, who))) {
    if (inj.festers || !isOpen(inj)) continue;
    inj.openFor = (inj.openFor ?? 0) + 1;
    if (inj.openFor % F.every === 0 && float(rngOf(g, 'body.fester')) < F.chance) festers(g, who, place, inj, ev);
  }
}
function festers(g, who, place, inj, ev) {
  inj.festers = true;
  catchSickness(g, who, 'woundFever', { place }, ev);
}

// A risk to every open wound at once (part 01's foul water, part 05's room of flies): `p` each.
// Returns how many festered.
export function festerRisk(g, who, p = CONFIG.body.fester.foul, ev = []) {
  let n = 0;
  for (const [place, inj] of Object.entries(injuriesOf(g, who))) {
    if (inj.festers || !isOpen(inj)) continue;
    if (float(rngOf(g, 'body.fester')) < p) {
      festers(g, who, place, inj, ev);
      n++;
    }
  }
  return n;
}

// The animals of your level bleed and fester too; one that faints still bleeding lies helpless,
// and dies when it would come to if it still bleeds (knock.js), by the hand that cut it.
on('turn.animals', (g, ev) => {
  for (const a of animalsOf(g.level)) {
    if (a.body?.out) continue;
    if (bloodTurn(g, a, ev) === 'faint') lieDown(g, a, 'fainted', BL().faintTurns);
    festerTurn(g, a, ev);
  }
}, { order: 14 });

// Who cut it: the hand behind its bleeding injury, for the love its death gives.
export const cutBy = (g, who) => Object.values(injuriesOf(g, who)).find(bleeds)?.by ?? 'world';
