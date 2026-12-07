// Your body's clock (part 08 P), once a turn after the world moves: the belly and its vigour, the
// residues settling, doses running out; energy held over its top since a waking draining, and
// energy above a top that weakness has lowered taken off; breath back if the action was still;
// hp back from rest (1 for every 10 quiet turns: still, with nothing hostile in sight, and not
// starved: A3, D3); and exhaustion, when weakness has left no top and no breath (B8). The clocks
// count the turns since they last ran, so a sleep's hundred turns burn a third of a meal.

import { CONFIG } from '../../config.js';
import { on } from '../../core/hooks.js';
import { awakeInSight } from '../../core/sight.js';
import { endDoses, settleResidues } from './effects.js';
import { burn } from './belly.js';
import { breathe } from './energy.js';
import { energyOf, topEnergy, topHp, isExhausted } from './sheet.js';

// Energy over the top: held since a waking, it drains 1 every 50 turns (M3); else, weakness has
// lowered the top, and it is taken off.
function overTop(g, turns) {
  const b = g.body;
  const top = topEnergy(g, g);
  if (energyOf(g, g) <= top) {
    b.held = false;
    b.heldFor = 0;
    return;
  }
  if (!b.held) {
    g.energy = top;
    return;
  }
  b.heldFor += turns;
  while (b.heldFor >= CONFIG.body.energy.held && g.energy > top) {
    b.heldFor -= CONFIG.body.energy.held;
    g.energy--;
  }
}

// Hp back from rest: quiet turns, not starved or worse (D3).
function rest(g, quiet) {
  const b = g.body;
  if (!quiet || b.vigour <= -2 || g.hp >= topHp(g, g)) {
    b.rest = 0;
    return;
  }
  if (++b.rest >= CONFIG.body.rest.every) {
    b.rest = 0;
    g.hp = Math.min(topHp(g, g), g.hp + 1);
  }
}

on('turn.you', (g, ev, t) => {
  const b = g.body;
  if (!b || t.died) return;
  const turns = Math.max(0, g.turn - b.at);
  b.at = g.turn;
  if (turns) {
    burn(g, turns);
    settleResidues(g, turns);
  }
  endDoses(g, g);
  overTop(g, turns);
  // lying in a collapse, breath and rest wait for you to get up
  if (b.collapsed) return;
  const hostile = awakeInSight(g);
  if (!b.held) breathe(g, g, b.still, hostile);
  rest(g, b.still && !hostile);
  // no top and no breath: you collapse, after this action (death.js)
  if (isExhausted(g, g) && energyOf(g, g) <= 0) {
    b.collapsed = { due: true };
    g.going = null;
  }
}, { order: 20 });
