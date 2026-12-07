// The three speeds (part 05 rule 3): a turn, a beat of 10 turns, a day of 250, on the level you are
// on only, by its own count of turns (rule 47: every other level is frozen as you left it). What
// you carry ages with you wherever you are.
//
// A turn usually moves the count by one; a sleep in a bed moves it a hundred at once (part 08 K4),
// and the clocks here count those turns too, so meat in your pocket turns while you sleep. Each
// turn the work of the whole system runs once, in a fixed order, from one handler on the animals'
// phase before they act (as the built regrowth did): the level's own time (`level.sys.life.time`)
// moves on by the turns since it last ran, and the jobs registered here run with that many turns;
// those that run on the beat or the day run when the level's time crosses one.

import { CONFIG } from '../../config.js';
import { on } from '../../core/hooks.js';

// The jobs, in order: { name, fn(g, level, turns, ev), every: 'turn' | 'beat' | 'day', order }.
const JOBS = [];
export function job(name, fn, { every = 'turn', order = 0 } = {}) {
  if (JOBS.some((j) => j.name === name)) throw new Error(`life job "${name}" is defined twice`);
  JOBS.push({ name, fn, every, order, n: JOBS.length });
  JOBS.sort((a, b) => a.order - b.order || a.n - b.n);
}

// A level's own record, made the first time it is asked for.
export const lifeOf = (level) => (level.sys.life ??= { time: 0, at: null, health: null });
// How many turns the level has lived while you were on it.
export const timeOf = (level) => lifeOf(level).time;

// The turns since the clocks last ran on the level you are on: 1 for a turn, more after a sleep;
// none for the turn you arrive (you came by a way, and nothing acted).
function turnsNow(g) {
  const L = lifeOf(g.level);
  const now = g.turn + 1; // the turn under way: g.turn moves after the animals act
  const turns = L.at == null ? 1 : Math.max(0, now - L.at);
  L.at = now;
  return turns;
}

// Crossing a beat or a day: whether the time from `before` to `after` passes a multiple of n.
const crosses = (before, after, n) => Math.floor(after / n) > Math.floor(before / n);

on('turn.animals', (g, ev) => {
  const level = g.level;
  const turns = turnsNow(g);
  const L = lifeOf(level);
  const before = L.time;
  L.time += turns;
  const beat = crosses(before, L.time, CONFIG.life.beat);
  const day = crosses(before, L.time, CONFIG.life.day);
  for (const j of JOBS) {
    if (j.every === 'turn' || (j.every === 'beat' && beat) || (j.every === 'day' && day)) j.fn(g, level, turns, ev);
  }
}, { order: -10 });

// Arriving on a level by any means: its clocks start again from now (the time you were away is
// not counted: it was frozen), the turn under way counted as one.
on('enterLevel', (g, level) => {
  lifeOf(level).at = g.turn;
});
on('newGame', (g) => {
  g.sys.life ??= { knows: {}, told: {}, tookWay: null };
});
