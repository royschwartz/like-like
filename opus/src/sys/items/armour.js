// What you wear against harm (part 07 rules 29 to 32, 80). Cover is armour's rule: each piece
// turns aside its `cover` in a hundred of the blows that would land on you, all you wear added up,
// never more than 60; a sword in the hand turns 5 more. A turned blow does nothing, and may wear the
// piece that turned it (one time in five; mail and plate one in ten). The blow itself is the
// creatures' (wave B) and the lords': they ask `turnBlow(g, ev)` before a blow lands on you. Part
// 08 reads the same number as a level line, `cover` (a modifier here: it counts once body defines
// the line).
//
// Loud things (boots, a mail shirt, a breastplate, a steel shield) add 5 in a hundred each to a
// sleeper's waking, a turn you move in its room: `loudness(g)` for the creatures. The other guards
// (rule 30, the table under rule 80) are what wearing gives: covered feet are never cut (built:
// body reads `feet`), covered legs are not scratched by thorns, a mask takes half of a dose of gas
// or all of it while a gas mask's filter lasts, a coat or a blanket keeps off cold, a raincoat the
// wet, a hard hat what falls, work gloves what is picked up, a life vest the cost of a stroke:
// `guards(g)` for environment and body.

import { CONFIG } from '../../config.js';
import { float, pick } from '../../rng.js';
import { rngOf } from '../../core/state.js';
import { on } from '../../core/hooks.js';
import { defineModifier } from '../body/api.js';
import { atOf, held, rowOf, worn } from './carry.js';
import { gone, wearStep } from './condition.js';

// What you have on that has a cover, not broken.
const covering = (g) => g.items.filter((it) => atOf(it) === 'worn' && !gone(it) && rowOf(it.key)?.cover);

// Your cover now: what you wear, and a sword's in your hands; never more than the most.
export function coverOf(g) {
  const h = held(g);
  const inHand = h && !gone(h) ? rowOf(h.key)?.handCover ?? 0 : 0;
  return Math.min(CONFIG.items.cover.most, covering(g).reduce((n, it) => n + rowOf(it.key).cover, 0) + inHand);
}
// part 08's line, once it is defined there (given once the body has loaded: the systems' imports go
// round through body, so not while this file loads)
let given = false;
on('newGame', () => {
  if (given) return;
  given = true;
  defineModifier((g, who) => (who === g && g.items ? [{ line: 'cover', does: 'adds', much: coverOf(g) }] : []));
}, { order: -95 });

// Is a blow that would land on you turned aside? Its own chances ('items.cover'). Turned, the piece
// that turned it (as likely as its cover is large) may wear a step. For the creatures and the lords.
export function turnBlow(g, ev = []) {
  const cover = coverOf(g);
  if (!cover) return false;
  const rng = rngOf(g, 'items.cover');
  if (float(rng) * 100 >= cover) return false;
  const pieces = covering(g);
  if (pieces.length) {
    const weighted = pieces.flatMap((it) => Array(Math.max(1, Math.round(rowOf(it.key).cover / 5))).fill(it));
    const it = pick(rng, weighted);
    if (float(rng) < (rowOf(it.key).turnWear ?? CONFIG.items.cover.turnWear)) wearStep(g, it, 1, false);
  }
  ev.push({ type: 'turned' });
  return true;
}

// How much louder you are to a sleeper in the room, a turn you move: 5 in a hundred a loud thing.
export const loudness = (g) => g.items.filter((it) => atOf(it) === 'worn' && !gone(it) && rowOf(it.key)?.loud).length * CONFIG.items.loud;

// What what you wear guards you against: { feet, legs, cold, wet, gas (0, 0.5 or 1), hands, falls,
// swim, shallows }. A gas mask whose filter is used up takes half.
export function guards(g) {
  const out = { feet: false, legs: false, cold: false, wet: false, gas: 0, hands: false, falls: false, swim: false, shallows: false };
  for (const w of worn(g)) {
    for (const k of ['feet', 'legs', 'cold', 'wet', 'hands', 'falls', 'swim', 'shallows']) if (w[k]) out[k] = true;
    if (w.gas) {
      const mask = g.items.find((it) => it.key === w.key && atOf(it) === 'worn');
      const spent = mask && rowOf(mask.key).filter && (mask.filter ?? rowOf(mask.key).filter) <= 0;
      out.gas = Math.max(out.gas, spent ? 0.5 : w.gas);
    }
  }
  return out;
}

// A turn in gas wears a gas mask's filter (environment calls it, each turn you breathe gas).
export function breatheGas(g) {
  const mask = g.items.find((it) => it.key === 'gasMask' && atOf(it) === 'worn' && !gone(it));
  if (mask) mask.filter = Math.max(0, (mask.filter ?? rowOf('gasMask').filter) - 1);
  return guards(g).gas;
}
