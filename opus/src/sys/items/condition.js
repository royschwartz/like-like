// Condition (December 4): "when you click on an item you'll see the details about and then what
// kind of condition it's in. good, fair, poor, broken/ruined", "items become broken, clothes get
// ruined". A thing's `ruin` is how many steps it has worn: none good, one fair, two poor, and at
// three (LAST) it is broken, or ruined if it is clothing, where it stays (December 2: nothing is
// ever gone). What has a condition is what wears (its row's `wears`): weapons and clothing.
// Broken and ruined are said wherever the thing is named with how it is (its brackets, the
// ground's readout); good, fair and poor only on its page.

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { float, pick } from '../../rng.js';
import { rngOf } from '../../core/state.js';
import { say, canSay } from '../../core/log.js';
import { rowOf, isClothing, atOf, onOf, resettle } from './carry.js';

const CONDITION = ['good', 'fair', 'poor'];
export const LAST = CONDITION.length;
export const hasCondition = (key) => !!rowOf(key)?.wears;
export const gone = (it) => (it?.ruin ?? 0) >= LAST;
export const goneWord = (it) => (isClothing(it.key) ? TEXT.items.condition.ruined : TEXT.items.condition.broken);
export const conditionOf = (it) => (gone(it) ? goneWord(it) : TEXT.items.condition[CONDITION[it.ruin ?? 0]]);
// broken or ruined, of a thing that is; else null
export const brokenWord = (it) => (hasCondition(it.key) && gone(it) ? goneWord(it) : null);

// The log's line for a thing that has just worn a step: the condition it is in now, or that it
// is broken (ruined, of clothing).
export function sayWorn(g, it) {
  const name = TEXT.items.thing[it.key];
  say(g, gone(it) ? TEXT.items.log.breaks(name, goneWord(it)) : TEXT.items.log.wears(name, conditionOf(it)), 'plain');
}

// What you wear wears too (December 4: "clothes get ruined"). With the chance p, one thing you
// have on (on one of `where`, if given) wears a step. It is said only when that ruins it, and
// only if the action has room for the line: the rest you find on its page. Ruined, it gives
// nothing, and what was in its pockets goes elsewhere or down at your feet. Its own chances
// ('wear'), so they change no other luck. Claude's rule.
export function wearWorn(g, p, where = null) {
  const on = g.items.filter((it) => atOf(it) === 'worn' && !gone(it) && (!where || where.includes(onOf(it.key))));
  if (!on.length) return;
  const rng = rngOf(g, 'wear');
  if (float(rng) >= p) return;
  const it = pick(rng, on);
  it.ruin = (it.ruin ?? 0) + 1;
  if (!gone(it)) return;
  const line = TEXT.items.log.breaks(TEXT.items.thing[it.key], goneWord(it));
  if (canSay(g, line)) say(g, line, 'plain');
  resettle(g);
}

// How many steps a thrown thing wears, "according to some calculus" (December 2), Claude's: only
// what its row says a throw wears, by its kind ("throwing a weapon can break it depending on the
// kind of weapon", December 1), more likely down a hole ("throwing down a hole can break it even
// more"), and a hard landing, a share of those, two steps. From the 'fate' stream.
export function wearing(g, key, down) {
  const { downHole, hard } = CONFIG.items.wears;
  const p = Math.min(1, (rowOf(key)?.thrown ?? 0) * (down ? downHole : 1));
  if (!p) return 0;
  const r = float(rngOf(g, 'fate'));
  return r < p * hard ? 2 : r < p ? 1 : 0;
}
