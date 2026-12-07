// Turns that pass while you read or do an act (rules 4, 12, 17): you stay where you are and do
// nothing else. A blow that lands on you, or becoming afraid, breaks an act off (rule 17); reading
// also stops as something awake comes into sight (as the dig and the meal do, life's quietTurns),
// and when what it needs goes (the light).

import { endTurn } from '../../core/turn.js';
import { awakeInSight } from '../../core/sight.js';
import { isAfraid } from '../body/api.js';

// n turns of work, keep(g) asked after each but the last. Returns { done, broken, died }: the turns
// that passed, whether it was broken off before its end.
export function workTurns(g, n, ev, { keep = null, quiet = false } = {}) {
  const afraidBefore = g.body ? isAfraid(g) : false;
  let done = 0;
  g.busy = true;
  try {
    while (done < n) {
      const t = endTurn(g, ev);
      done++;
      if (t.died) return { done, broken: true, died: true };
      if (done >= n) break;
      if (t.hit || (quiet && awakeInSight(g))) return { done, broken: true };
      if (g.body && !afraidBefore && isAfraid(g)) return { done, broken: true };
      if (keep && !keep(g)) return { done, broken: true };
    }
  } finally {
    g.busy = false;
  }
  return { done, broken: false };
}
