// What other systems may call of the daily life system (ARCHITECTURE.md 6.2). Add to it only at
// its end.
//
// The day:     lives, stirs, calmDown, liveOn: an animal's day (the creatures' brains call them)
//              defineFood(key, spec), FOODS, foodFor(key): what animals eat, by key; a stock's kind
//                is a food of its own
//              taintAnimal(g, a, taint), taintOf(g, a): the one slot of taint an animal carries
// The clock:   job(name, fn, { every, order }): work on the level you are on, each turn, beat or day
//              timeOf(level): the turns a level has lived while you were on it
// Health:      healthOf(g, level) 'healthy' | 'barren', isHealthy, lifeOn(level), judgeHealth
//              hooks: `life.barren` (g, level) => true where a living lord sleeps (lords answer);
//              `life.health` (g, level, now, was, ev) when it turns
// Stocks:      stockAt(room, kind), takeHelping(g, room, kind), addHelpings(room, kind, n, fields),
//              stocksUnder(room, i), livesAt, fitFor, groundsAt, defineStock, STOCKS, itemOf
// Food:        foodOf(key), isFood(it), stateOf(it), spoilWord(it), mealsIn(it), taintOfFood(it),
//              readyMealsOn(level), running(room, i) (a refrigerator with charge), foodName,
//              saltFood(it) (a handful of salt on a piece of meat: items' or matter's salt calls it)
// Eating:      consume(g, portion, food, ev), eatItem(g, i, ev), isBlade(key), carriesBlade(g),
//              fireBeside(g)
// Corpses:     corpseAt(room, x, y), carcassState(c), addCarcass(g, room, c)
// Searching:   SEARCHES, searchToLearn(g); hook `life.found` (g, kind, room, i, ev) as a thing is found
// Arising:     arise(g, room, what, n): 'gnats' when water goes (environment), 'scorpions' under a
//              stone on king herb (matter), or any stock kind
// Habitats:    habitatOf(g, room), spoiledFor(g, room, a), fitHome(g, room, a); hooks
//              `life.disrupted` (g, room, cause, ev) as a room comes to a state, `life.spoiled`
//              (g, a, room, cause, ev) => true to take an animal's flight over, `life.left` (g, a,
//              from, to, ev) when one leaves its level by the stairs
// Tracks:      tracksAt(pass), freshestTrack(g, level, room, who), leaveTrack(g, level, pass, who, bloody)
// Fixtures:    smoky(g, room): smoke keeps the fliers off
// Merge:       soakFood(it) (part 07 rule 21; was the items' food.js)

export { corpseAt, carcassState, addCarcass } from './corpses.js';
export { wormsIn } from './worms.js';
export { lives, stirs, calmDown, liveOn, defineFood, FOODS, foodFor, taintAnimal, taintOf } from './day.js';
export { stockAt, takeHelping, addHelpings, stocksUnder, livesAt, fitFor, groundsAt, defineStock, STOCKS, itemOf } from './stocks.js';
export { job, timeOf } from './clock.js';
export { healthOf, isHealthy, lifeOn, judgeHealth } from './health.js';
export { foodOf, isFood, stateOf, spoilWord, mealsIn, taintOfFood, readyMealsOn, running, foodName, saltFood } from './food.js';
export { consume, eatItem, isBlade, carriesBlade, fireBeside } from './eat.js';
export { SEARCHES, searchToLearn } from './searches.js';
export { arise } from './arise.js';
export { habitatOf, spoiledFor, fitHome } from './habitat.js';
export { tracksAt, freshestTrack, leaveTrack } from './tracks.js';
export { smoky } from './hive.js';
// Wave A merge: a soaking spoils food that soaks a stage nearer spoiled (part 07 rule 21).
export { soakFood } from './food.js';
// Work of several turns that stops when something awake comes into sight (the creatures' butchering:
// the wave B creatures merge).
export { quietTurns } from './busy.js';
