// Two lines an action (decision 83; core/log.js): a result of this part's is said over what came by
// itself during the action, keeping the action's first line (as a dig's find is).

import { on } from '../../core/hooks.js';
import { say, canSay, makeRoom } from '../../core/log.js';

export function tell(g, line, kind = 'plain') {
  if (!canSay(g, line)) makeRoom(g, line, true);
  if (canSay(g, line)) say(g, line, kind);
}
export const maybe = (g, line, kind = 'plain') => canSay(g, line) && say(g, line, kind);

// A line that can wait: said after the action, after every other system's own lines, if it fits
// (a face as it takes you; something learned). One of each an action.
export function later(g, line, kind = 'plain') {
  g.sys ??= {};
  const M = (g.sys.matter ??= { known: { colours: {}, things: {} }, latest: [], pending: [] });
  M.later ??= [];
  if (!M.later.some((l) => l.line === line)) M.later.push({ line, kind });
}
on('afterAct', (g) => {
  const L = g.sys?.matter?.later;
  if (!L?.length) return;
  for (const { line, kind } of L) if (canSay(g, line)) say(g, line, kind);
  g.sys.matter.later = [];
}, { order: 50 });
