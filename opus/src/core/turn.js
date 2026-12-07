// The order of a turn (ARCHITECTURE.md 2.4). Whatever took the turn calls endTurn.

import { emit } from './hooks.js';
import { see } from './sight.js';

// The turn under way, while endTurn runs: what checkDeath marks.
let current = null;

// After your action: the animals act, then the lords, then the turn goes up and the world on
// your level moves, then your own clocks, then sight. A discovery (`report`) is said if you
// survived, and then what comes by itself. Returns the turn: { clock, beat, half, day, died, hit }
// (hit: something struck you).
export function endTurn(g, ev, report = null, idle = true) {
  const t = { clock: 0, beat: false, half: false, day: false, died: false, hit: false, idle };
  const outer = current;
  current = t;
  try {
    emit('turn.animals', g, ev, t);
    emit('turn.lords', g, ev, t);
    g.turn++;
    g.level.clock = (g.level.clock ?? 0) + 1;
    const clock = g.level.clock;
    Object.assign(t, { clock, beat: clock % 10 === 0, half: clock % 5 === 0, day: clock % 250 === 0 });
    emit('turn.world', g, ev, t);
    emit('turn.you', g, ev, t);
    see(g);
    if (!t.died) report?.();
    emit('turn.after', g, ev, t);
  } finally {
    current = outer;
  }
  return t;
}

// You may have taken your last hp: if so, and not already this turn, you die (the `died` hooks:
// body wakes you in your bed). Returns whether you are dead this turn.
export function checkDeath(g, ev) {
  if (g.hp > 0) return current?.died ?? false;
  if (current?.died) return true;
  if (current) current.died = true;
  emit('died', g, ev);
  return true;
}
