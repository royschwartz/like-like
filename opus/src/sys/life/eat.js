// Eating (part 05 rules 52 and 55; part 08 D4 to D7). A food you carry has `> eat` on its page; a
// carcass is eaten from its menu (corpses.js). Eating takes time: a meal of carried food 5 turns, a
// smaller food its share (a turn or two a helping), a meal at a carcass 10; something awake coming
// into sight stops you, and nothing is eaten. A sitting is a meal at most (bread is two), and only
// what the belly has room for: the rest stays in the thing. What it is worth goes to the body
// (body.eat): its meals and its taint. Eating relieves hunger and nothing else (Roy, December 6).
//
// How far gone it is (part 08 D7): stale, a surfeit one time in three, unless it is cooked, which
// eats as fresh; rotten or spoiled, half its meals, always a surfeit, its taint doubled, and the flux
// one time in four. The surfeit and the flux are the body's lines; until the body makes them they do
// nothing. Soda takes fifty turns off the count of waking (part 07).
//
// On a piece of meat's page, besides: `> cook` beside a fire (3 turns: a stale piece eats as fresh,
// and it keeps twice as long), and `> keep in honey` while you carry honey (it keeps for good).

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { terrainGrid } from '../../grid.js';
import { NEIGHBOURS } from '../../path.js';
import { float } from '../../rng.js';
import { addChoices, defineRun, on } from '../../core/hooks.js';
import { rngOf } from '../../core/state.js';
import { say, makeRoom } from '../../core/log.js';
import { currentRoom } from '../../core/world.js';
import { prose } from '../../core/pages.js';
import { nameOf, removeItem } from '../items/api.js';
import { eat as bodyEat, hasRoom, apply } from '../body/api.js';
import { foodOf, isFood, stateOf, mealsIn, taintOfFood } from './food.js';
import { quietTurns } from './busy.js';

const E = () => CONFIG.life.eat;

// Is this one of the blades (part 07: a can with no tab needs one; meat is cut with one)?
export const isBlade = (key) => CONFIG.life.blades.includes(key);
export const carriesBlade = (g) => g.items.some((it) => isBlade(it.key));

// The room left in the belly, in meals.
const roomInBelly = (g) => Math.max(0, CONFIG.body.belly.holds - (g.body?.belly ?? 0));

// What a food in its state is worth now: how many of its meals fill you, and how heavy its taint.
function worth(state) {
  const R = CONFIG.life.rotten;
  if (state === 'rotten' || state === 'spoiled') return { fill: R.meals, taint: R.taint };
  return { fill: 1, taint: 1 };
}

// Eat `portion` meals of a food: { taint: { color, weight }, state, cooked, also, source }. What
// stale and rotten bring comes with it (D7). Returns the share of the portion eaten (0: no room).
export function consume(g, portion, food, ev) {
  const { fill, taint } = worth(food.state);
  const w = CONFIG.body.sizes.weight;
  const weight = typeof food.taint?.weight === 'number' ? food.taint.weight : w[food.taint?.weight] ?? w.slight;
  const meals = bodyEat(g, { meals: portion * fill, color: food.taint?.color ?? null, weight: weight * taint, source: food.source }, ev);
  if (!meals) return 0;
  const rng = rngOf(g, 'life.eat');
  const stale = food.state === 'stale' && !food.cooked;
  const rotten = food.state === 'rotten' || food.state === 'spoiled';
  if ((stale && float(rng) < CONFIG.life.stale.surfeit) || rotten) {
    apply(g, g, { line: 'surfeit', does: 'sets', long: { dose: CONFIG.life.surfeitFor }, source: 'life.food' }, { ev });
  }
  if (rotten && float(rng) < CONFIG.life.rotten.flux) {
    apply(g, g, { line: 'flux', does: 'sets', long: { dose: CONFIG.life.fluxFor }, source: 'life.food' }, { ev });
  }
  if (food.also) apply(g, g, food.also, { ev });
  return meals / fill;
}

// How long eating `portion` meals takes, at `perMeal` turns a meal; at least a turn.
export const eatingTurns = (portion, perMeal) => Math.max(1, Math.round(portion * perMeal));

// ---- what you carry ----------------------------------------------------------------------------

// Can this food be eaten now (a can with no tab wants a blade), and is there room for it?
const opensNow = (g, it) => foodOf(it.key)?.opens !== 'blade' || it.tab || it.opened || carriesBlade(g);

export function eatItem(g, i, ev) {
  const it = g.items[i];
  if (!it || !isFood(it)) return;
  g.event = null;
  if (!opensNow(g, it)) return say(g, TEXT.life.log.needBlade, 'plain');
  if (!hasRoom(g)) return say(g, TEXT.body.log.full, 'plain');
  const f = foodOf(it.key);
  const state = stateOf(it);
  const { fill } = worth(state);
  const portion = Math.min(mealsIn(it), E().sitting, roomInBelly(g) / fill);
  if (!(portion > 0)) return say(g, TEXT.body.log.full, 'plain');
  if (!quietTurns(g, eatingTurns(portion, E().meal), TEXT.life.log.eatStopped, ev)) return;
  // the turns may have taken it from you (it crawled off, it rotted to worms)
  if (g.items[i] !== it || !isFood(it)) return;
  const eaten = consume(g, portion, { taint: taintOfFood(it), state: stateOf(it), cooked: it.cooked, also: f.also, source: `food:${it.key}` }, ev);
  if (!eaten) return say(g, TEXT.body.log.full, 'plain');
  it.opened = true;
  const left = mealsIn(it) - eaten;
  if (left <= 1e-9) removeItem(g, it);
  else it.left = left;
  const line = TEXT.life.log.eatFood(nameOf(it));
  makeRoom(g, line);
  say(g, line, 'good');
  ev.push({ type: 'eat', x: g.x, y: g.y });
}
defineRun('life.eat', (g, e, o, ev) => eatItem(g, e.item, ev));

// ---- a piece of meat: cooking it, keeping it in honey ------------------------------------------

const meatLike = (it) => foodOf(it?.key)?.keeps === 'meat';

// A fire beside you or under you: a square burning (part 01's fire), live embers, burning water, a
// hearth.
const FIRES = new Set(['embers', 'burningWater', 'hearth']);
export function fireBeside(g) {
  const room = currentRoom(g);
  const { size, idx } = terrainGrid(room.t);
  return [[0, 0], ...NEIGHBOURS].some(([dx, dy]) => {
    const [x, y] = [g.x + dx, g.y + dy];
    if (x < 0 || y < 0 || x >= size || y >= size) return false;
    const i = idx(x, y);
    return !!room.fire?.[i] || FIRES.has(room.t[i]);
  });
}

// Honey you carry: a helping of it, or a jar not empty.
const honeyCarried = (g) => g.items.find((it) => it.key === 'honey' || (it.key === 'jarOfHoney' && mealsIn(it) > 0)) ?? null;

defineRun('life.cook', (g, e, o, ev) => {
  const it = g.items[e.item];
  if (!meatLike(it) || it.cooked || !fireBeside(g)) return;
  g.event = null;
  if (!quietTurns(g, CONFIG.life.cook, TEXT.life.log.eatStopped, ev)) return;
  if (!g.items.includes(it)) return;
  it.cooked = true;
  makeRoom(g, TEXT.life.log.cook);
  say(g, TEXT.life.log.cook, 'plain');
});

defineRun('life.keepInHoney', (g, e) => {
  const it = g.items[e.item];
  const honey = honeyCarried(g);
  if (!meatLike(it) || it.honeyed || !honey) return;
  // a helping of honey to a piece (part 05 rule 56)
  const left = mealsIn(honey) - 0.25;
  if (left <= 1e-9) removeItem(g, honey);
  else honey.left = left;
  it.honeyed = true;
  e.item = g.items.indexOf(it);
  say(g, TEXT.life.log.keptInHoney, 'plain');
});

// The choices on a food's page, after the items system's own, before the way back.
addChoices('item', (g, e) => {
  const it = g.items[e.item];
  if (!isFood(it)) return [];
  const C = TEXT.life.choice;
  const list = [{ label: TEXT.menu.eat, kind: 'action', run: 'life.eat' }];
  if (meatLike(it) && !it.cooked && fireBeside(g)) list.push({ label: C.cook, kind: 'action', run: 'life.cook' });
  if (meatLike(it) && !it.honeyed && honeyCarried(g)) list.push({ label: C.keepInHoney, kind: 'action', run: 'life.keepInHoney' });
  return list;
}, { order: -10 });

// ---- a food's page says how it is -------------------------------------------------------------

// What a food's page says under what it is: how far gone it is (fresh, stale, rotten, spoiled), how
// it is kept, and how much is left of it, as fragments (design principle 18). Nothing for a food
// that keeps for good and is whole.
export function foodLines(it) {
  const T = TEXT.life;
  const words = [];
  const state = stateOf(it);
  if (state && state !== 'gone') words.push(T.state[state]);
  for (const k of ['cooked', 'salted', 'smoked', 'honeyed']) if (it[k]) words.push(T.kept[k]);
  if (foodOf(it.key)?.opens === 'blade' && !it.tab && !it.opened) words.push(T.sealed);
  const whole = foodOf(it.key)?.meals ?? 0;
  const left = mealsIn(it);
  if (whole > 0 && left < whole - 1e-9) words.push(left <= whole / 4 + 1e-9 ? T.left.low : T.left.half);
  return words;
}

// After every action: an item page open on a food has its lines (the items system makes the page;
// this keeps what food says on it, put after the rest).
on('afterAct', (g) => {
  const e = g.event;
  if (e?.id !== 'item') return;
  const it = g.items[e.item];
  e.passages = (e.passages ?? []).filter((p) => !p[0]?.food);
  if (!isFood(it)) return;
  const words = foodLines(it);
  if (words.length) e.passages.push([{ ...prose(words.join('. ')), food: true }]);
});
