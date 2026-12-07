// A level's health (part 05 rule 86): the animals keep their level alive. A level's life is the
// points of the full animals living on it now (small 1, medium 2, large 4: the points of a room's
// residents, and the love the body gives for killing each); its whole is its life as it was made.
// It is healthy while half its whole or more lives on it and no living lord sleeps on it, and
// barren otherwise. Only a healthy level grows anything back (stocks, grass, plants: rules 16, 17,
// 34); arising does not wait on health (rule 21).
//
// Life falls when an animal dies or leaves the level, and rises only when one comes to it from
// another level, never above its whole (rule 86). Love against life (rule 87): a kill by your doing
// gives its love (the body's) and takes its points from its level for good.
//
// The lords say whether one sleeps on a level: the `life.barren` hook, `(g, level) => true` for a
// level a living lord sleeps on (wave B lords answers it; nothing does yet). Whenever health turns,
// `life.health` is emitted: `(g, level, now, was, ev)`, now and was 'healthy' or 'barren'.

import { CONFIG } from '../../config.js';
import { ask, emit, on } from '../../core/hooks.js';
import { animalsOf, pointsOf } from '../animals/api.js';
import { job, lifeOf } from './clock.js';

// The points of the animals on a level now, never more than its whole.
export function lifeOn(level) {
  const now = animalsOf(level).reduce((n, a) => n + pointsOf(a), 0);
  return Math.min(now, level.whole ?? now);
}

// Does a living lord sleep on this level (the lords answer)?
export const lordSleepsOn = (g, level) => ask('life.barren', g, level).some(Boolean);

// 'healthy' or 'barren', as the level stands now.
export function healthOf(g, level) {
  if (!level) return 'healthy';
  if (lordSleepsOn(g, level)) return 'barren';
  const whole = level.whole ?? 0;
  return lifeOn(level) >= whole * CONFIG.life.healthy ? 'healthy' : 'barren';
}
export const isHealthy = (g, level) => healthOf(g, level) === 'healthy';

// A level's whole: the points of the animals it is made with (rule 67, step 12).
on('levelBuilt', (g, level) => {
  level.whole = animalsOf(level).reduce((n, a) => n + pointsOf(a), 0);
  lifeOf(level).health = 'healthy';
});

// Health read again: when an animal dies, and on each beat (an animal may have left or come).
export function judgeHealth(g, level, ev = []) {
  const L = lifeOf(level);
  const now = healthOf(g, level);
  const was = L.health ?? 'healthy';
  L.health = now;
  if (now !== was) emit('life.health', g, level, now, was, ev);
  return now;
}
on('kill', (g, victim, by, ev) => {
  const level = g.levels?.[victim.room?.depth ?? g.depth] ?? g.level;
  judgeHealth(g, level, ev);
});
job('health', (g, level, turns, ev) => judgeHealth(g, level, ev), { every: 'beat', order: -100 });
