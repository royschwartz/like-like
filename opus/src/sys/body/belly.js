// Hunger (part 08 D1 to D5, A4): the belly holds 2 meals and burns 1 every 300 turns, asleep or
// awake, and more for work (energy.js). You wake in the chamber with 1. Under a half you are
// hungry: your breath comes back half as fast, the mood stands a little higher, and the log says
// so as it comes. Empty, you are starving: each 250 turns empty a step of vigour goes (weakened,
// starved, wasted, then a fourth with no word), each step 2 points of weakness, so that about a
// thousand turns from an empty belly you are exhausted (death.js). Eating relieves hunger and
// nothing else (Roy, December 6): it fills the belly and each whole meal lifts a step of vigour;
// it gives no hp. Claude's numbers, part 08's rules, provisional.

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { on } from '../../core/hooks.js';
import { say, canSay } from '../../core/log.js';
import { apply, defineLine } from './effects.js';
import { hungerWord, vigourWord } from './sheet.js';

// Turns pass: the belly burns, and an empty one takes vigour a day at a time. Called by the body's
// clock with the turns since it last ran (a sleep's hundred turns at once, too).
export function burn(g, turns) {
  const B = CONFIG.body.belly;
  const b = g.body;
  const before = b.belly;
  b.belly = Math.max(0, b.belly - turns / B.burns);
  if (b.belly > 0) {
    b.emptyFor = 0;
    return;
  }
  // the turns it has been empty: all of them, or those after it ran out
  b.emptyFor += before > 0 ? turns - before * B.burns : turns;
  while (b.emptyFor >= B.day && b.vigour > B.lowest) {
    b.emptyFor -= B.day;
    b.vigour--;
  }
}

// Eat: { meals, color, weight, source }. As much as the belly has room for, never past 2 meals.
// Each whole meal lifts a step of lost vigour (D4); what it carries lands as a taint (I2). Returns
// the meals eaten (0: no room).
export function eat(g, food, ev = []) {
  const B = CONFIG.body.belly;
  const b = g.body;
  if (!hasRoom(g)) return 0;
  const meals = Math.max(0, Math.min(food?.meals ?? 0, B.holds - b.belly));
  if (meals <= 0) return 0;
  b.belly += meals;
  b.emptyFor = 0;
  b.fed += meals;
  while (b.fed >= 1 - 1e-9 && b.vigour < 0) {
    b.fed -= 1;
    b.vigour++;
  }
  if (b.vigour >= 0) b.fed = 0;
  if (food.color && food.weight) {
    const w = typeof food.weight === 'number' ? food.weight : CONFIG.body.sizes.weight[food.weight] ?? 0;
    apply(g, g, { line: 'taint', does: 'adds', much: w * meals, color: food.color, source: food.source ?? null }, { ev });
  }
  return meals;
}

// Can you eat now? There is room in the belly for a helping, a quarter of a meal (part 05).
export const hasRoom = (g) => g.body.belly <= CONFIG.body.belly.holds - CONFIG.body.belly.helping + 1e-9;

// What has come is said as it comes, when the action has room for it (O6): hungry, starving, and
// each step of vigour that goes. Said again only after it has gone and come back.
on('turn.after', (g, ev, t) => {
  if (t.died || !g.body) return;
  const told = g.body.told;
  const hunger = hungerWord(g);
  const lines = [];
  if (hunger !== 'starving') told.starving = false;
  if (!hunger) told.hungry = false;
  if (hunger === 'starving' && !told.starving) lines.push(['starving', TEXT.body.log.starving]);
  else if (hunger === 'hungry' && !told.hungry) lines.push(['hungry', TEXT.body.log.hungry]);
  if (g.body.vigour > told.vigour) told.vigour = g.body.vigour;
  if (g.body.vigour < told.vigour && vigourWord(g)) lines.push(['vigour', TEXT.body.log.weaker(TEXT.body.condition[vigourWord(g)])]);
  for (const [what, line] of lines) {
    if (!canSay(g, line)) continue;
    say(g, line, 'bad');
    if (what === 'vigour') told.vigour = g.body.vigour;
    else {
      told[what] = true;
      if (what === 'starving') told.hungry = true;
    }
  }
}, { order: 20 });

// The belly line (5.4): adds as eating does (no taint), takes, sets.
defineLine('belly', {
  apply: (g, who, effect, n, { ev }) => {
    if (who !== g) return false;
    if (effect.does === 'adds') return eat(g, { meals: n }, ev) > 0;
    const B = CONFIG.body.belly;
    if (effect.does === 'takes') g.body.belly = Math.max(0, g.body.belly - n);
    else if (effect.does === 'sets') g.body.belly = Math.max(0, Math.min(B.holds, n));
    return true;
  },
});
