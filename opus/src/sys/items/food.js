// Ready-made food as things (part 07 rule 58 and table K; part 05's clocks; join ruling 12): plain
// packaged and cooked food, in meals. Eaten from its page, through body's `eat`, a meal at a time,
// as much as the belly has room for; what is left reads half-gone after. A can with no tab is
// opened with a blade in 3 turns (one in two has a tab; a can of fish its own key). Soda takes 50
// turns off the count of waking (part 08). Every food leaves something in you (Roy: "everything you
// eat makes you sick in the end"): ready-made food the least of anything, half a slight weight of
// white a meal (join ruling 12), more stale and more again spoiled.
//
// Spoiling (part 05's): bread and cheese stay good 900 turns, then stale to 1,800, then spoiled;
// the fast kinds 300 and 600; milk 150 and 300. Food ages while you carry it, and where it lies on
// the level you are on, never in a running refrigerator (machines.js `isCold`), half as fast in a
// cooler. What a frozen level holds does not age (levels freeze while you are away).

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { defineRun, on } from '../../core/hooks.js';
import { say } from '../../core/log.js';
import { endTurn } from '../../core/turn.js';
import { eat, hasRoom, apply } from '../body/api.js';
import { nameOf, rowOf, removeItem } from './carry.js';
import { gone } from './condition.js';
import { refreshItem } from './pages.js';
import { addItemChoices, addStateWords, addBurnWord } from './registry.js';
import { bladeCarried } from './rope.js';
import { isCold } from './machines.js';

const F = () => CONFIG.items.food;
const foodRow = (key) => rowOf(key)?.food ?? null;
export const isFood = (key) => !!foodRow(key);
// The meals left in a thing of food.
export const mealsLeft = (it) => it.meals ?? foodRow(it.key)?.meals ?? 0;

// How it keeps now: 'good', 'stale' or 'spoiled'.
export function stageOf(it) {
  const f = foodRow(it.key);
  const spoils = f && F().spoils[f.keeps];
  if (!spoils) return 'good';
  const age = it.age ?? 0;
  return age < spoils[0] ? 'good' : age < spoils[1] ? 'stale' : 'spoiled';
}
addStateWords((it) => (isFood(it.key) && stageOf(it) !== 'good' ? TEXT.items.state[stageOf(it)] : null));
// Food half eaten reads half-gone after what it is (rule 6, his words for the torch).
addBurnWord((it) => (isFood(it.key) && mealsLeft(it) > 0 && mealsLeft(it) < foodRow(it.key).meals ? TEXT.items.burn.half : null));

// A can that needs opening before it is eaten: one with no tab, not yet open.
const needsOpening = (it) => foodRow(it.key)?.can === 'tab' && it.tab === false && !it.opened;

addItemChoices(30, (g, e, it) => {
  if (!isFood(it.key) || gone(it)) return [];
  const I = TEXT.items.item;
  if (needsOpening(it)) return bladeCarried(g) ? [{ label: I.open, kind: 'action', run: 'openCan' }] : [];
  return hasRoom(g) ? [{ label: I.eat, kind: 'action', run: 'eatIt' }] : [];
});
defineRun('openCan', (g, e, o, ev) => {
  const it = g.items[e.item];
  if (!it || !needsOpening(it) || !bladeCarried(g)) return;
  it.opened = true;
  say(g, TEXT.items.log.opened(nameOf(it)), 'plain');
  for (let k = 0; k < F().canTurns; k++) if (endTurn(g, ev).died) return;
  refreshItem(g, e);
});
defineRun('eatIt', (g, e, o, ev) => {
  const it = g.items[e.item];
  if (!it || !isFood(it.key)) return;
  const f = foodRow(it.key);
  const left = mealsLeft(it);
  const meals = Math.min(left, 1);
  const eaten = eat(g, { meals, color: f.color ?? 'white', weight: F().taint[stageOf(it)] * meals, source: it.key }, ev);
  if (!eaten) return;
  say(g, TEXT.items.log.eats(nameOf(it)), 'plain');
  if (f.rest) apply(g, g, { line: 'rest', does: 'takes', much: f.rest, source: it.key }, { ev });
  it.meals = Math.max(0, left - eaten);
  if (it.meals <= 1e-9) {
    removeItem(g, it);
    g.event = e.parentEvent ?? null;
  }
  endTurn(g, ev);
  if (g.event === e) refreshItem(g, e);
});

// ---- aging ---------------------------------------------------------------------------------------

const perishable = (it) => !!F().spoils[foodRow(it?.key)?.keeps];
// Carried, food ages a turn; in a cooler, half.
on('turn.you', (g) => {
  for (const it of g.items) {
    if (perishable(it)) it.age = (it.age ?? 0) + 1;
    for (const t of it.inside ?? []) if (perishable(t)) t.age = (t.age ?? 0) + (rowOf(it.key)?.holds?.cool ? 0.5 : 1);
  }
});
// Lying, or in a chest or a stopped refrigerator, on the level you are on.
on('turn.world', (g) => {
  for (const room of g.level.rooms) {
    for (const it of room.loose ?? []) if (perishable(it)) it.age = (it.age ?? 0) + 1;
    for (const [i, fx] of Object.entries(room.fx ?? {})) {
      if (!fx.items?.length || isCold(room, Number(i))) continue;
      for (const it of fx.items) if (perishable(it)) it.age = (it.age ?? 0) + 1;
    }
  }
});

// A soaking spoils what soaks one stage nearer spoiled (bread, a sandwich: rule 21).
export function soakFood(it) {
  const f = foodRow(it?.key);
  const spoils = f && F().spoils[f.keeps];
  if (!spoils || !rowOf(it.key)?.soaks) return;
  const stage = stageOf(it);
  it.age = stage === 'good' ? spoils[0] : spoils[1];
}
