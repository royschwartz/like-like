// Love (part 08 L): one number, whole points, 0 and up, no top; you wake with 10. In: a kill by
// your doing, by the animal's size (small 1, medium 2, the golden toad; large 4: L2). Out: every
// waking after a death, 1 (and 1 more for each grave thing that ails you, none yet: M2). At 0 you
// live, empty; the next death is the last (L8, N1). Magic and the lords take theirs through
// loseLove. Claude's, provisional.

import { CONFIG } from '../../config.js';
import { KINDS, on } from '../../core/hooks.js';
import { defineLine } from './effects.js';

// Love comes in. Returns what came in.
export function gainLove(g, n, why = null, ev = []) {
  const k = Math.max(0, Math.floor(n));
  g.love += k;
  return k;
}

// Love goes out, never below 0. Returns what went.
export function loseLove(g, n, why = null, ev = []) {
  const had = g.love;
  g.love = Math.max(0, had - Math.max(0, Math.floor(n)));
  return had - g.love;
}

// The price of your next waking (M2): 1, and 1 for each grave thing (none can be had yet).
export const wakingPrice = (g) => CONFIG.body.wake.price;

// A kill by your doing (your blow, a thing you threw): love by its size. An animal killed by
// anything else gives none (L2).
on('kill', (g, victim, by, ev) => {
  if (by !== 'g' && by !== g) return;
  const size = KINDS.creatures[victim.kind]?.size;
  gainLove(g, CONFIG.body.love.kill[size] ?? 0, 'kill', ev);
});

// The love line (5.4): adds, takes, sets.
defineLine('love', {
  apply: (g, who, effect, n, { ev }) => {
    if (who !== g) return false;
    if (effect.does === 'adds') return gainLove(g, n, effect.source, ev) > 0;
    if (effect.does === 'takes') return loseLove(g, n, effect.source, ev) > 0;
    g.love = Math.max(0, Math.floor(n));
    return true;
  },
});
