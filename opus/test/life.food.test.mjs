// Food (part 05 section K, table 3.6; part 07 table K; part 08 D5 to D7): what there is to eat, how
// much each is worth, what it leaves in you, how it keeps, and eating what you carry.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, act, view, currentRoom } from '../src/game.js';
import { TEXT } from '../src/text.js';
import { CONFIG } from '../src/config.js';
import { KINDS } from '../src/core/hooks.js';
import { foodOf, stateOf, spoilWord, mealsIn, readyMealsOn, isFood } from '../src/sys/life/api.js';
import { LEVELS } from '../src/levels/index.js';

const READY = ['canOfBeans', 'canOfFish', 'crackers', 'chocolate', 'jarOfHoney', 'driedMeat', 'soda', 'bread', 'cheese', 'sandwich', 'leftovers', 'milk'];
const FOUND = ['meat', 'egg', 'honey', 'fish', 'eel', 'pulp'];

const wait = (g, n = 1) => {
  for (let k = 0; k < n; k++) act(g, { type: 'wait' });
};
const labels = (g) => view(g).event?.options.map((o) => o.label) ?? [];
// The page of the thing you carry at index i.
function page(g, i) {
  act(g, { type: 'menu', id: 'inv' });
  act(g, { type: 'choose', index: i });
  assert.equal(view(g).event.id, 'item');
}
function choose(g, label) {
  const k = labels(g).indexOf(label);
  assert.ok(k >= 0, `${label} in ${labels(g)}`);
  return act(g, { type: 'choose', index: k });
}
const fresh = () => {
  const g = newGame({ seed: 5 });
  g.body.belly = 0;
  return g;
};

test('every food has its row: a kind, a size, a sign, its meals, its name and what it is', () => {
  for (const key of [...READY, ...FOUND]) {
    const row = KINDS.items[key];
    assert.equal(row.kind, 'food', key);
    assert.ok(row.food.meals > 0, key);
    assert.ok(row.glyph.char === '%', key);
    assert.equal(typeof TEXT.items.thing[key], 'string', key);
    assert.equal(typeof TEXT.items.slot[key], 'string', key);
  }
  // part 07 table K, with how many of each lie in a dungeon: 14 meals that keep, 6 that spoil slowly,
  // 4 that spoil fast, in 31 objects
  const IN_A_DUNGEON = { canOfBeans: 3, canOfFish: 2, crackers: 3, chocolate: 4, jarOfHoney: 2, driedMeat: 3, soda: 4, bread: 2, cheese: 2, sandwich: 3, leftovers: 2, milk: 1 };
  const meals = { keeps: 0, slow: 0, fast: 0 };
  for (const [key, n] of Object.entries(IN_A_DUNGEON)) {
    const f = foodOf(key);
    meals[f.keeps === 'slow' ? 'slow' : f.keeps ? 'fast' : 'keeps'] += n * f.meals;
  }
  assert.deepEqual(meals, { keeps: 14, slow: 6, fast: 4 });
  assert.equal(Object.values(IN_A_DUNGEON).reduce((a, b) => a + b), 31);
  // the built worms are food too: a quarter of a meal, slight, deep green
  assert.deepEqual(foodOf('worms'), { meals: 0.25, keeps: null, color: 'deep-green', weight: 'slight' });
  assert.ok(isFood({ key: 'worms' }) && !isFood({ key: 'dagger' }));
});

test('eating what you carry: its page says eat; five turns a meal; it fills the belly, and leaves the least of anything', () => {
  const g = fresh();
  g.items.push({ key: 'canOfFish', at: 'hand', inHand: true });
  const before = { ...g.body.residue };
  page(g, 0);
  assert.ok(labels(g).includes(TEXT.menu.eat));
  const turn = g.turn;
  choose(g, TEXT.menu.eat);
  assert.equal(view(g).event, null, 'back on the map');
  assert.equal(g.turn, turn + CONFIG.life.eat.meal);
  assert.ok(Math.abs(g.body.belly - 1) < 0.01, `a meal: ${g.body.belly}`);
  assert.equal(g.items.length, 0, 'eaten up');
  assert.equal(g.log.at(-1).text, TEXT.life.log.eatFood(TEXT.items.thing.canOfFish));
  // ready-made food: half a slight weight, a third to each seat, as white is (join ruling 12)
  const r = g.body.residue;
  assert.ok(r.vapour > before.vapour && r.tartar > before.tartar && r.gall > before.gall);
  assert.ok(r.vapour + r.tartar + r.gall - before.vapour - before.tartar - before.gall <= CONFIG.life.readyTaint.weight + 1e-9);
});

test('a can of beans needs a blade, unless it has a tab; bread is two sittings, and its page says what is left', () => {
  const g = fresh();
  g.items.push({ key: 'canOfBeans', at: 'hand', inHand: true });
  page(g, 0);
  assert.ok(view(g).event.lines.some((l) => l.text.includes(TEXT.life.sealed)), 'sealed');
  const turn = g.turn;
  choose(g, TEXT.menu.eat);
  assert.equal(g.turn, turn, 'no turn');
  assert.equal(g.log.at(-1).text, TEXT.life.log.needBlade);
  assert.equal(g.items.length, 1);
  g.items[0].tab = true;
  page(g, 0);
  choose(g, TEXT.menu.eat);
  assert.equal(g.items.length, 0, 'a can with a tab opens');

  const h = fresh();
  h.items.push({ key: 'bread', at: 'hand', inHand: true });
  page(h, 0);
  choose(h, TEXT.menu.eat);
  assert.equal(h.items.length, 1, 'a sitting is a meal');
  assert.equal(mealsIn(h.items[0]), 1);
  page(h, 0);
  assert.ok(view(h).event.lines.some((l) => l.text.includes(TEXT.life.left.half)), 'half-gone');
  // with the belly full there is no room: nothing, and no turn
  h.body.belly = CONFIG.body.belly.holds;
  const turn2 = h.turn;
  choose(h, TEXT.menu.eat);
  assert.equal(h.turn, turn2);
  assert.equal(h.log.at(-1).text, TEXT.body.log.full);
  h.body.belly = 0;
  page(h, 0);
  choose(h, TEXT.menu.eat);
  assert.equal(h.items.length, 0, 'the second sitting');
});

test('what spoils: fresh, then stale, then spoiled; spoiled food fills half; a running refrigerator keeps it, and draws a charge a day', () => {
  const g = fresh();
  const S = CONFIG.life.spoil.fast;
  g.items.push({ key: 'sandwich', at: 'hand', inHand: true });
  const it = g.items[0];
  assert.equal(stateOf(it), 'fresh');
  // carried, it ages with you (kept fed, so you do not starve meanwhile)
  for (let k = 0; k < S.stale; k++) {
    g.body.belly = 1;
    wait(g);
  }
  assert.equal(stateOf(it), 'stale');
  page(g, 0);
  assert.ok(view(g).event.lines.some((l) => l.text.startsWith(TEXT.life.state.stale)), 'its page says so');
  act(g, { type: 'back' });
  act(g, { type: 'back' });
  it.age = S.rotten;
  assert.equal(stateOf(it), 'spoiled');
  assert.equal(spoilWord(it), TEXT.life.state.spoiled);
  g.body.belly = 0;
  page(g, 0);
  choose(g, TEXT.menu.eat);
  assert.ok(Math.abs(g.body.belly - foodOf('sandwich').meals * CONFIG.life.rotten.meals) < 0.02, `half: ${g.body.belly}`);
  // the kitchen's refrigerator, on a battery of 5: cold, nothing in it ages
  const kitchen = g.level.places[7];
  const [i, fridge] = Object.entries(kitchen.fx).find(([, fx]) => fx.kind === 'refrigerator');
  fridge.items.push({ key: 'milk' }, { key: 'cheese' });
  const charges = fridge.battery.charges;
  assert.ok(charges >= 4, 'a battery of 5, a charge a day of the level\'s own turns');
  const t0 = g.level.sys.life.time;
  for (let k = 0; k < CONFIG.life.day + 1; k++) {
    g.body.belly = 1;
    wait(g);
  }
  assert.equal(fridge.items[0].age ?? 0, 0, 'kept cold');
  assert.equal(fridge.battery.charges, charges - (Math.floor(g.level.sys.life.time / CONFIG.life.day) - Math.floor(t0 / CONFIG.life.day)));
  // on a level you are not on, it draws nothing (rule 47)
  const before = fridge.battery.charges;
  g.level = g.levels[0];
  g.depth = 0;
  g.room = 4;
  [g.x, g.y] = [2, 4];
  for (let k = 0; k < CONFIG.life.day + 1; k++) {
    g.body.belly = 1;
    wait(g);
  }
  assert.equal(fridge.battery.charges, before, 'frozen with its level');
  g.level = g.levels[1];
  g.depth = 1;
  // battery out: it is a box, and what is in it ages as in the open
  fridge.battery = null;
  wait(g, 10);
  assert.ok(fridge.items[0].age >= 10);
  assert.ok(Number(i) >= 0);
});

test('soda takes fifty turns off the count of waking; a jar of honey is honey, slight light yellow', () => {
  const g = fresh();
  g.items.push({ key: 'soda', at: 'hand', inHand: true });
  g.wokeAt = g.turn - 200; // long awake
  const woke = g.wokeAt;
  page(g, 0);
  choose(g, TEXT.menu.eat);
  assert.equal(g.wokeAt, woke + 50);
  assert.deepEqual([foodOf('jarOfHoney').color, foodOf('jarOfHoney').weight, foodOf('jarOfHoney').meals], ['light-yellow', 'slight', 2]);
});

test('something awake coming into sight stops you eating, and nothing is eaten', () => {
  const g = fresh();
  g.items.push({ key: 'crackers', at: 'hand', inHand: true });
  // the toad, awake and against you, in the room
  const toad = g.level.places[5].animals[0];
  g.level.places[5].animals = [];
  currentRoom(g).animals.push(toad);
  Object.assign(toad, { room: currentRoom(g).id, x: 1, y: 1, asleep: false, calm: false, sawAt: g.turn });
  page(g, 0);
  const turn = g.turn;
  choose(g, TEXT.menu.eat);
  assert.equal(g.turn, turn, 'not begun');
  assert.equal(g.items.length, 1);
  assert.equal(g.body.belly, 0);
});

test('the ready-made meals on a level are counted (part 05 rule 53)', () => {
  const g = newGame({ seed: 1 });
  const level = g.levels[1];
  const base = readyMealsOn(level);
  const kitchen = level.places[7];
  const chest = Object.values(kitchen.fx).find((fx) => fx.kind === 'chest');
  chest.items.push({ key: 'canOfBeans' }, { key: 'bread', left: 1 });
  kitchen.loose.push({ key: 'chocolate', x: 2, y: 2 });
  assert.equal(readyMealsOn(level) - base, 1 + 1 + 0.25);
  // the bands, as the join has them: 11, 11, 2 and none
  const bands = CONFIG.life.readyMade;
  assert.deepEqual([bands.upper.meals, bands.middle.meals, bands.deep.meals, bands.domain.meals], [11, 11, 2, 0]);
});

// For the level agents: once a band's levels hold ready-made food, the band holds what part 05 rule
// 53 deals it, and each level at least its least. A band with none placed yet is not judged.
// (Level 4's agent: a level whose file places nothing yet is not judged, so a band filled by two
// level agents in parallel is judged level by level as each is filled; and the food lying in a
// sack, a box or a cooler on the ground counts, as readyMealsOn does not count it yet: level 4's
// three meals are in a sack on the salt. NOTES.md, Level 4.)
const filled = (d) => Object.values(LEVELS[d].rooms).some((r) => (r.put ?? []).some((p) => p.thing || p.animal || p.stock || p.small));
function mealsOn(level) {
  let n = 0;
  const count = (it) => {
    if (foodOf(it.key)?.ready) n += mealsIn(it);
    (it.inside ?? []).forEach(count);
  };
  for (const room of level.rooms) {
    (room.loose ?? []).forEach(count);
    for (const fx of Object.values(room.fx ?? {})) (fx.items ?? []).forEach(count);
  }
  return n;
}
test('the food clock: ready-made food by band, as the levels place it', () => {
  const g = newGame({ seed: 1 });
  for (const [band, B] of Object.entries(CONFIG.life.readyMade)) {
    const levels = B.levels.filter(filled);
    const meals = levels.map((d) => mealsOn(g.levels[d]));
    const total = meals.reduce((a, b) => a + b, 0);
    if (!total) continue;
    assert.ok(total <= B.meals + 1e-9, `${band}: ${total} meals, at most ${B.meals}`);
    meals.forEach((n, k) => assert.ok(n >= B.least - 1e-9, `level ${levels[k]}: ${n} meals, at least ${B.least}`));
  }
});
