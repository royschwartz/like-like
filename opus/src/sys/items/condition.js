// Condition (December 4): "when you click on an item you'll see the details about and then what
// kind of condition it's in. good, fair, poor, broken/ruined", "items become broken, clothes get
// ruined". A thing's `ruin` is how many steps it has worn: none good, one fair, two poor, and at
// three (LAST) it is broken, or ruined if it is clothing, a bag or a book (its row's `ends`), where
// it stays (December 2: nothing is ever gone). What has a condition is what wears (its row's
// `wears`): weapons, armour, clothing, packs and bags, books, ropes, ladders, some tools (part 07
// rule 19). Glass is whole or broken, at once. Broken and ruined are said wherever the thing is
// named with how it is (its brackets, the ground's readout); good, fair and poor only on its page.
//
// What wears a thing (rule 20) is said where it happens: a blow of yours that lands (weapons.js),
// a throw (throw.js), a blow on you (wearWorn), a jump (the `fell` hook, body's), a climb
// (rope.js), the work of a tool (tools.js). A magic weapon broken loses its power for good and is
// the ordinary weapon it looks like (rule 84).

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { float, pick } from '../../rng.js';
import { KINDS } from '../../core/hooks.js';
import { rngOf } from '../../core/state.js';
import { say, canSay, makeRoom } from '../../core/log.js';
import { resettle } from './carry.js';

const rowOf = (key) => KINDS.items[key] ?? null;
const CONDITION = ['good', 'fair', 'poor'];
export const LAST = CONDITION.length;
export const hasCondition = (key) => !!rowOf(key)?.wears;
export const gone = (it) => (it?.ruin ?? 0) >= LAST;
export const endsRuined = (key) => rowOf(key)?.ends === 'ruined';
export const goneWord = (it) => (endsRuined(it.key) ? TEXT.items.condition.ruined : TEXT.items.condition.broken);
export const conditionOf = (it) => (gone(it) ? goneWord(it) : TEXT.items.condition[CONDITION[it.ruin ?? 0]]);
// broken or ruined, of a thing that is (glass broken too); else null
export const brokenWord = (it) => ((hasCondition(it.key) || rowOf(it.key)?.glass) && gone(it) ? goneWord(it) : null);

// The log's line for a thing that has just worn a step: the condition it is in now, or that it
// is broken (ruined, of clothing). `over`: said in place of what the action said before it where
// the two do not fit (a throw: "you throw the wooden spear" and its wear ran to three rows at 31
// letters a row, the polish of the log).
export function sayWorn(g, it, over = false) {
  const name = TEXT.items.thing[it.key];
  const line = gone(it) ? TEXT.items.log.breaks(name, goneWord(it)) : TEXT.items.log.wears(name, conditionOf(it));
  if (over) makeRoom(g, line);
  say(g, line, 'plain');
}

// A thing worn `steps` steps (never past broken). A magic weapon that breaks is the ordinary
// weapon of its kind from now on, its power gone (rule 84); glass breaks at once. Returns whether
// it changed. `quiet`: nothing said here.
export function wearStep(g, it, steps = 1, quiet = true) {
  const was = it.ruin ?? 0;
  if (was >= LAST || steps <= 0) return false;
  it.ruin = rowOf(it.key)?.glass && !hasCondition(it.key) ? LAST : Math.min(LAST, was + steps);
  if (!quiet) {
    // a step is said where there is room; a thing broken always, over what came after the action's
    // first line (two lines an action)
    const line = gone(it) ? TEXT.items.log.breaks(TEXT.items.thing[it.key], goneWord(it)) : TEXT.items.log.wears(TEXT.items.thing[it.key], conditionOf(it));
    if (gone(it)) makeRoom(g, line, true);
    if (canSay(g, line)) say(g, line, 'plain');
  }
  if (gone(it)) powerGone(g, it);
  return true;
}

// A magic weapon broken: the ordinary weapon it looks like, broken, its power gone for good.
export function powerGone(g, it) {
  const m = rowOf(it.key)?.magic;
  if (!m) return;
  it.was = it.key;
  it.key = m.ordinary;
  if (g && canSay(g, TEXT.items.log.powerGone)) say(g, TEXT.items.log.powerGone, 'plain');
}

// What you wear wears too (December 4: "clothes get ruined"). With the chance p, one thing you
// have on (on one of `where`, if given) wears a step. It is said only when that ruins it, and
// only if the action has room for the line: the rest you find on its page. Ruined, it gives
// nothing, and what was in its pockets goes elsewhere or down at your feet. Its own chances
// ('wear'), so they change no other luck. Claude's rule.
export function wearWorn(g, p, where = null) {
  const on = g.items.filter((it) => it.at === 'worn' && !gone(it) && hasCondition(it.key) && (!where || where.includes(rowOf(it.key)?.on ?? it.key)));
  if (!on.length) return;
  const rng = rngOf(g, 'wear');
  if (float(rng) >= p) return;
  const it = pick(rng, on);
  it.ruin = (it.ruin ?? 0) + 1;
  if (!gone(it)) return;
  const line = TEXT.items.log.breaks(TEXT.items.thing[it.key], goneWord(it));
  if (canSay(g, line)) say(g, line, 'plain');
  // a pack ruined holds nothing: what was in it goes elsewhere or down at your feet (rule 11)
  resettle(g);
}

// How many steps a thrown thing wears, "according to some calculus" (December 2), Claude's: only
// what its row says a throw wears, by its kind ("throwing a weapon can break it depending on the
// kind of weapon", December 1), more likely down a hole ("throwing down a hole can break it even
// more"), and a hard landing, a share of those, two steps. From the 'fate' stream. Glass thrown
// always breaks (rule 21).
export function wearing(g, key, down) {
  if (rowOf(key)?.glass) return LAST;
  const { downHole, hard } = CONFIG.items.wears;
  const p = Math.min(1, (rowOf(key)?.thrown ?? 0) * (down ? downHole : 1));
  if (!p) return 0;
  const r = float(rngOf(g, 'fate'));
  return r < p * hard ? 2 : r < p ? 1 : 0;
}
