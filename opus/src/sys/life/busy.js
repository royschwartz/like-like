// Work that takes several turns (digging, searching, eating, cutting meat, cooking): the turns pass
// one by one and stop as soon as something awake is in sight, so nothing can strike you while you
// work: it has to come into sight first (built for digging).

import { say, canSay } from '../../core/log.js';
import { endTurn } from '../../core/turn.js';
import { awakeInSight } from '../../core/sight.js';

// n turns of work. Returns true if every turn passed quietly; `stopped` is said if there is room
// for it. With something awake in sight already, nothing is done and no turn passes.
export function quietTurns(g, n, stopped, ev) {
  if (awakeInSight(g)) {
    say(g, stopped, 'plain');
    return false;
  }
  g.busy = true;
  let quiet = true;
  try {
    for (let k = 0; k < n && quiet; k++) {
      const t = endTurn(g, ev);
      if (t.died) quiet = false;
      else if (t.hit || awakeInSight(g)) {
        if (canSay(g, stopped)) say(g, stopped, 'plain');
        quiet = false;
      }
    }
  } finally {
    g.busy = false;
  }
  return quiet;
}
