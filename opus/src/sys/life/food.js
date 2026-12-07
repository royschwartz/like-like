// Food (part 05 section K, table 3.6; part 07 table K; part 08 D5 to D7): what there is to eat, how
// much each is worth, what it leaves in you, and how it keeps.
//
// Four kinds of food (part 05 rule 52). Ready-made food (cans, crackers, bread, cheese, milk...)
// leaves the least of anything (join ruling 12: half a slight weight, spread over the three seats as
// white is) and runs out: there are 24 meals of it in a whole dungeon. Slight food (worms, fish,
// honey, eggs, the fresh meat of an animal that ate only slight food) carries its colour at slight.
// Tainted food (plants and what ate them) carries more. Spoiling food is meat gone stale and rotten,
// and ready-made food past its time.
//
// Every food is a row of KINDS.items with kind 'food' (life's rows, ARCHITECTURE.md 6.2 rule 1), and
// what it is as food is its `food`: { meals, color, weight, keeps, ready, opens, sittings }. A thing
// another system makes may be food the same way: a row with a `food` (matter's plants, a fungus, an
// insect), and it can be eaten. The built worms' row is the items system's; its food is here.
//
// Keeping (rule 56): a food's `age` runs on the level you are on (and with you, wherever you are),
// by where it is: a running refrigerator, ice and honey stop it; salt and smoke make it a quarter as
// fast, cooking half; flies in its room twice as fast, for meat. Its state by its age: fresh, stale,
// then rotten (meat) or spoiled (the rest). Meat past rotten is gone: worms come of it (table 3.5,
// no. 1). A refrigerator with charge draws a charge a day of its level's own turns (rule 54).

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { terrainGrid } from '../../grid.js';
import { KINDS, defineKinds } from '../../core/hooks.js';
import { say, canSay } from '../../core/log.js';
import { currentRoom, grassOf } from '../../core/world.js';
import { looseIn, batteryOf, drawCharge, nameOf, itemRow as rowOf, addStateWords, addGroundWord } from '../items/api.js';
import { job } from './clock.js';
import { stockAt, addHelpings } from './stocks.js';

// ---- the rows ------------------------------------------------------------------------------------

// Part 07's table K: all `%` in chalk. keeps: null (for good), 'slow', 'fast', 'milk'. A can of beans
// opens with a blade unless it has a tab (`tab: true` on the thing: one in two, part 07).
const READY = { kind: 'food', generic: true, glyph: { char: '%', ink: 'chalk' } };
const ready = (meals, keeps = null, more = {}) => ({ meals, keeps, ready: true, ...more });
// Part 05's food from the dungeon (table 3.6): meat by its animal, eggs, honey, fish, pulp. On the
// ground in an ink, never a colour of the eleven (part 07 rule 4; the colour is the food's taint).
const FOUND = { kind: 'food', generic: true };

defineKinds('items', [
  { key: 'canOfBeans', ...READY, size: 'small', food: ready(1, null, { opens: 'blade' }), variety: { tab: [true, false] } },
  { key: 'canOfFish', ...READY, size: 'small', food: ready(1) },
  { key: 'crackers', ...READY, size: 'small', soaks: true, food: ready(0.5) },
  { key: 'chocolate', ...READY, size: 'tiny', food: ready(0.25) },
  // a jar of honey is honey (join ruling 12): slight, light yellow; 2 meals as 8 helpings
  { key: 'jarOfHoney', ...READY, size: 'small', glass: true, food: { meals: 2, keeps: null, color: 'light-yellow', weight: 'slight', dealt: true } },
  { key: 'driedMeat', ...READY, size: 'small', soaks: true, food: ready(0.5) },
  // soda takes 50 turns off the count of waking (part 07 table K): the rest line, part 08
  { key: 'soda', ...READY, size: 'small', food: ready(0.25, null, { also: { line: 'rest', does: 'takes', much: 50 } }) },
  { key: 'bread', ...READY, size: 'medium', holster: false, soaks: true, food: ready(2, 'slow') },
  { key: 'cheese', ...READY, size: 'small', food: ready(1, 'slow') },
  { key: 'sandwich', ...READY, size: 'small', soaks: true, food: ready(0.5, 'fast') },
  { key: 'leftovers', ...READY, size: 'small', food: ready(1, 'fast') },
  { key: 'milk', ...READY, size: 'small', food: ready(0.5, 'milk') },
  // a piece of meat cut from a carcass: a meal, in its animal's taint (`of`, `taint` on the thing)
  { key: 'meat', ...FOUND, size: 'small', glyph: { char: '%', ink: 'blood-ink' }, food: { meals: 1, keeps: 'meat', meat: true } },
  { key: 'egg', ...FOUND, size: 'tiny', glyph: { char: '%', ink: 'chalk' }, food: { meals: 0.25, keeps: 'egg', weight: 'slight' } },
  { key: 'honey', ...FOUND, size: 'small', glyph: { char: '%', ink: 'chalk' }, food: { meals: 0.25, keeps: null, color: 'light-yellow', weight: 'slight' } },
  { key: 'fish', ...FOUND, size: 'small', glyph: { char: '%', ink: 'chalk' }, food: { meals: 0.5, keeps: 'meat', color: 'light-blue', weight: 'slight' } },
  { key: 'eel', ...FOUND, size: 'small', glyph: { char: '%', ink: 'chalk' }, food: { meals: 1, keeps: 'meat', color: 'light-blue', weight: 'slight' } },
  // what a squeeze leaves (part 04 rule 12): black and slight, three quarters of what went in
  { key: 'pulp', ...FOUND, size: 'small', glyph: { char: '%', ink: 'chalk' }, food: { meals: 0.25, keeps: 'fast', color: 'black', weight: 'slight' } },
]);

// Their words are the items system's, where every item's name and description are read
// (TEXT.items.thing and slot); they are written in text/life.js and given over here.
for (const [part, words] of Object.entries(TEXT.life.food)) {
  for (const [key, text] of Object.entries(words)) {
    if (TEXT.items[part][key] != null && TEXT.items[part][key] !== text) throw new Error(`items.${part}.${key} is worded twice`);
    TEXT.items[part][key] = text;
  }
}

// Food of rows that are not life's own: the built worms (a quarter of a meal, slight, deep green;
// part 04 3.1).
const FOOD = {
  worms: { meals: 0.25, keeps: null, color: 'deep-green', weight: 'slight' },
};

// What a thing is as food, or null: its row's `food`, or the table above.
export const foodOf = (key) => KINDS.items[key]?.food ?? FOOD[key] ?? null;
export const isFood = (it) => !!foodOf(it?.key);

// ---- how far gone it is ------------------------------------------------------------------------

// Its keeping as a rule: the turns to stale, rotten and (meat) gone; null: it keeps for good.
const spoilOf = (it) => {
  const f = foodOf(it?.key);
  return f?.keeps ? CONFIG.life.spoil[f.keeps] ?? null : null;
};

// 'fresh', 'stale', 'rotten' or 'spoiled', or 'gone' for meat past rotten; null for what keeps.
export function stateOf(it) {
  const s = spoilOf(it);
  if (!s) return null;
  const age = it.age ?? 0;
  if (s.gone != null && age >= s.gone) return 'gone';
  if (age >= s.rotten) return foodOf(it.key).meat || foodOf(it.key).keeps === 'meat' ? 'rotten' : 'spoiled';
  if (age >= s.stale) return 'stale';
  return 'fresh';
}
// The word for it where its name is said with how it is: rotten or spoiled, else null (rule 55:
// "rotten" in its brackets and before its name on the ground, as broken is).
export const spoilWord = (it) => {
  const s = stateOf(it);
  return s === 'rotten' || s === 'spoiled' ? TEXT.life.state[s] : null;
};
// In its brackets in the inventory (the items' registry of state words).
addStateWords((it) => (isFood(it) ? spoilWord(it) : null));
// And before its name on the ground, as broken is.
addGroundWord((it) => (isFood(it) ? spoilWord(it) : null));

// A soaking spoils what soaks (bread, crackers, dried meat, a sandwich: part 07 rule 21) one stage
// nearer spoiled; what keeps for good is not touched. Moved here from the items' food (wave A merge).
export function soakFood(it) {
  const s = spoilOf(it);
  if (!s || !rowOf(it.key)?.soaks) return;
  const st = stateOf(it);
  it.age = Math.max(it.age ?? 0, st === 'fresh' ? s.stale : s.rotten);
}

// How many meals are left in it: its own count (eaten in sittings), or its kind's whole.
export const mealsIn = (it) => it.left ?? it.meals ?? foodOf(it.key)?.meals ?? 0;

// What it leaves in you, as the body's eat takes it: { color, weight }. Ready-made food the least
// (join ruling 12); a piece of meat or a fish its animal's taint; anything else its own.
export function taintOfFood(it) {
  const f = foodOf(it.key) ?? {};
  if (it.taint?.color) return { color: it.taint.color, weight: it.taint.weight ?? 'slight' };
  if (f.ready) return { ...CONFIG.life.readyTaint };
  return { color: f.color ?? null, weight: f.weight ?? 'slight' };
}

// ---- how fast it ages, where it is -------------------------------------------------------------

const K = () => CONFIG.life.keep;
// What is done to the thing itself: honey stops it; salt, smoke and cooking slow it.
function ownRate(it) {
  if (it.honeyed) return K().honey;
  let r = 1;
  if (it.salted) r *= K().salt;
  if (it.smoked) r *= K().smoke;
  if (it.cooked) r *= K().cooked;
  return r;
}
// Flies in a room: meat there turns twice as fast (rule 55).
export const fliesIn = (room) => (stockAt(room, 'flies')?.now ?? 0) > 0;
const meaty = (it) => foodOf(it.key)?.keeps === 'meat';

// Is the refrigerator on square i running: a battery in it with charge?
export const running = (room, i) => (batteryOf(room, i)?.charges ?? 0) > 0;

// One thing's age moves on by `turns` at `rate`. A carried piece of meat that turns is said, once
// each at stale and at rotten (part 05 3.9).
function age(it, turns, rate) {
  if (!spoilOf(it) || !(rate > 0)) return;
  it.age = (it.age ?? 0) + turns * rate * ownRate(it);
}

// Meat gone past rotten: worms come of it, a helping for each meal that was left (table 3.5, no. 1),
// founding a stock on ground fit for them; else nothing.
const ROT_GROUND = ['floor', 'grass', 'mud', 'ash'];
function rotAway(room, it) {
  const { size } = terrainGrid(room.t);
  const n = Math.max(1, Math.round(mealsIn(it) * 4));
  const ground = it.x != null ? room.t[it.y * size + it.x] : null;
  if (ground && !ROT_GROUND.includes(ground)) return;
  const had = stockAt(room, 'worms');
  addHelpings(room, 'worms', n, had ? {} : { on: ROT_GROUND, taint: it.taint });
}

// Smoking (rule 56): meat a hundred turns within two squares of a fire is smoked, and keeps four
// times as long from then on.
function smoke(it, room, x, y, turns) {
  if (!meaty(it) || it.smoked) return;
  const { size } = terrainGrid(room.t);
  const near = Object.entries(room.fire ?? {}).some(([i, n]) => n > 0 && Math.max(Math.abs((i % size) - x), Math.abs(Math.floor(i / size) - y)) <= 2);
  it.smoking = near ? (it.smoking ?? 0) + turns : 0;
  if (it.smoking >= CONFIG.life.smokeTurns) it.smoked = true;
}
// Worm ground: purplish grass in a room that keeps worms.
const wormGround = (room, i) => room.t[i] === 'grass' && grassOf(room, i) === 'purple' && !!stockAt(room, 'worms');

// Salt on a piece of meat (part 07's handful, part 04's salt; matter or items call it): it keeps four
// times as long. Returns whether it took.
export function saltFood(it) {
  if (!meaty(it) || it.salted) return false;
  it.salted = true;
  return true;
}

// Every food on the level you are on: on the ground, in its fixtures (a running refrigerator keeps
// it; a closed box ages it as the open does, but nothing gets at it), and what you carry.
job('food', (g, level, turns) => {
  for (const room of level.rooms) {
    const { size } = terrainGrid(room.t);
    const flies = fliesIn(room);
    const loose = looseIn(room);
    for (const it of loose.slice()) {
      if (!spoilOf(it)) continue;
      const i = it.y * size + it.x;
      const ice = room.t[i] === 'ice';
      age(it, turns, ice ? K().ice : flies && meaty(it) ? K().flies : 1);
      smoke(it, room, it.x, it.y, turns);
      if (stateOf(it) === 'gone') {
        loose.splice(loose.indexOf(it), 1);
        rotAway(room, it);
      } else if (meaty(it) && wormGround(room, i)) {
        // meat on worm ground is gone in 20 turns, and the worms gain it, taint and all (rule 56)
        it.onWorms = (it.onWorms ?? 0) + turns;
        if (it.onWorms < CONFIG.life.wormGround) continue;
        loose.splice(loose.indexOf(it), 1);
        const s = stockAt(room, 'worms');
        s.now = Math.min(s.holds, s.now + Math.max(1, Math.round(mealsIn(it) * 4)));
        if (it.taint) s.taint = { ...it.taint };
      }
    }
    for (const [i, fx] of Object.entries(room.fx ?? {})) {
      if (!Array.isArray(fx.items)) continue;
      const cold = fx.kind === 'refrigerator' && running(room, Number(i));
      for (const it of fx.items.slice()) {
        if (!spoilOf(it)) continue;
        age(it, turns, cold ? K().fridge : 1);
        // gone in a box: worms in its place (a refrigerator run down "also holds worms")
        if (stateOf(it) === 'gone') fx.items.splice(fx.items.indexOf(it), 1, { key: 'worms' });
      }
    }
  }
  // what you carry ages with you; what is inside a pack or a bag too, in a cooler half as fast
  const here = currentRoom(g);
  for (const box of g.items) {
    for (const it of box.inside ?? []) if (spoilOf(it)) age(it, turns, rowOf(box.key)?.holds?.cool ? 0.5 : 1);
  }
  for (const it of g.items.slice()) {
    if (!spoilOf(it)) continue;
    const was = stateOf(it);
    age(it, turns, fliesIn(here) && meaty(it) ? K().flies : 1);
    smoke(it, here, g.x, g.y, turns);
    const now = stateOf(it);
    if (now === 'gone') {
      // in your pocket, the worms it became
      Object.assign(it, { key: 'worms' });
      for (const k of ['age', 'left', 'of', 'taint', 'cooked', 'salted', 'smoked', 'honeyed', 'meals']) delete it[k];
      continue;
    }
    if (now !== was && meaty(it) && (now === 'stale' || now === 'rotten') && canSay(g, TEXT.life.log.turned)) say(g, TEXT.life.log.turned, 'bad');
  }
}, { order: 40 });

// A refrigerator with charge draws a charge each day of its level's own turns, only while you are on
// its level (part 05 rule 54; part 07 rule 45): cold costs charge only while you are there.
job('fridges', (g, level) => {
  for (const room of level.rooms) {
    for (const [i, fx] of Object.entries(room.fx ?? {})) {
      if (fx.kind === 'refrigerator' && running(room, Number(i))) drawCharge(g, room, Number(i), CONFIG.life.fridgeDraw);
    }
  }
}, { every: 'day', order: 50 });

// ---- counting it (for the level agents and the food clock's test) -------------------------------

// Every ready-made meal on a level, as made: lying loose and in its fixtures, and in a sack, box or
// cooler among them (part 05 rule 53). The jar of honey is dealt with them (`dealt`): the bands'
// numbers count its meals (spec/opus-levels.md 4.1; the merge of the levels, December 7).
export function readyMealsOn(level) {
  let n = 0;
  const count = (it) => {
    const f = foodOf(it.key);
    if (f?.ready || f?.dealt) n += mealsIn(it);
    (it.inside ?? []).forEach(count);
  };
  for (const room of level.rooms) {
    looseIn(room).forEach(count);
    for (const fx of Object.values(room.fx ?? {})) (fx.items ?? []).forEach(count);
  }
  return n;
}

// The food's name with how it is, for a line: "rotten meat".
export const foodName = (it) => (spoilWord(it) ? TEXT.readout.modified(spoilWord(it), nameOf(it)) : nameOf(it));

