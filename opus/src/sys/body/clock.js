// Your body's clock (part 08 P), once a turn after the world moves:
//
//   1. the clocks: the belly and its vigour, the residues settling to their floors, doses running
//      out, injuries mending (only while fed; twice in a bed; half festering), energy held over its
//      top since a waking draining, and energy above a top that weakness has lowered taken off;
//   2. what is due this turn: bleeding and pale, festering, the head's sleepless vapour, putrid's
//      hp, unloved's love (skin.js and sickness.js do burning, poison and the sicknesses);
//   3. breath back if the action was still, and hp back from rest (1 for every 10 quiet turns:
//      still, with nothing hostile in sight; not starved, bleeding, queasy, polluted or with a heavy
//      belly; impure, half as fast);
//   4. a faint, sleep taking hold where you stand, or exhaustion, when weakness has left no top and
//      no breath (B8): each lies you down after the action (death.js).
//
// The clocks count the turns since they last ran, so a sleep's hundred turns burn a third of a
// meal. Lying helpless, breath and rest wait for you to get up; blood and the clocks run on.

import { CONFIG } from '../../config.js';
import { on } from '../../core/hooks.js';
import { awakeInSight } from '../../core/sight.js';
import { apply, endDoses, settleResidues, takesHold } from './effects.js';
import { burn } from './belly.js';
import { breathe } from './energy.js';
import { energyOf, topEnergy, topHp, isExhausted, awake } from './sheet.js';
import { mendInjuries, sayHealed, hurtsOf } from './injuries.js';
import { bloodTurn, festerTurn, bleedingNow } from './blood.js';
import { restShare, residueWords, load } from './residues.js';
import { restBarred } from './sickness.js';
import { put, has } from './skin.js';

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

// Hp back from rest: quiet turns, and nothing that bars it (D3, F6, F5, 3.5, 3.6); impure, half as
// fast.
function rest(g, quiet) {
  const b = g.body;
  const barred = b.vigour <= -2 || bleedingNow(g, g) || restBarred(g) || hurtsOf(g, g).rest === 0 || has(g, g, 'repressed');
  const share = restShare(g);
  if (!quiet || barred || !share || g.hp >= topHp(g, g)) {
    b.rest = 0;
    return;
  }
  b.rest += share;
  if (b.rest >= CONFIG.body.rest.every - 1e-9) {
    b.rest = 0;
    g.hp = Math.min(topHp(g, g), g.hp + 1);
  }
}

// Injuries mend by the turns since they last did: twice as fast with part 04's healing.
function mend(g, ev) {
  const b = g.body;
  const turns = Math.max(0, g.turn - (b.healAt ?? g.turn));
  b.healAt = g.turn;
  if (!turns) return;
  sayHealed(g, mendInjuries(g, g, turns, has(g, g, 'healing') ? 2 : 1, ev));
}

// What comes due with the turns (2): the sleepless head's vapour, putrid's hp, unloved's love.
function due(g, ev) {
  const W = CONFIG.body.waking;
  const R = CONFIG.body.residues;
  const a = awake(g);
  if (a >= W.sleepless && (a - W.sleepless) % W.vapourEvery === W.vapourEvery - 1) load(g, 'vapour', 1);
  const words = residueWords(g);
  if (words.includes('putrid') && g.turn % R.putrid === 0) apply(g, g, { line: 'hp', does: 'takes', much: 1 }, { ev, by: 'world' });
  if (words.includes('unloved') && g.turn % R.unloved === 0 && g.love > 0) g.love--;
}

// Sleepless, every 50 turns sleep takes hold against your will, weight 10 and 1 more for each 100
// turns past it (K1): you fall asleep where you stand.
function sleepTakes(g) {
  const W = CONFIG.body.waking;
  const a = awake(g);
  if (a < W.sleepless || (a - W.sleepless) % W.every !== W.every - 1) return false;
  return takesHold(g, g, W.weight + Math.floor((a - W.sleepless) / W.per));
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
  mend(g, ev);
  overTop(g, turns);
  // blood runs on while you lie; a faint comes only to one standing
  const blood = bloodTurn(g, g, ev);
  festerTurn(g, g, ev);
  due(g, ev);
  // lying in a collapse or helpless, breath and rest wait for you to get up
  if (b.collapsed || b.out) return;
  const hostile = awakeInSight(g);
  if (!b.held) breathe(g, g, b.still, hostile);
  rest(g, b.still && !hostile);
  if (blood === 'faint') {
    b.out = { why: 'fainted', due: true, turns: CONFIG.body.blood.faintTurns };
    put(g, g, 'fainted', null);
    g.going = null;
    return;
  }
  if (sleepTakes(g)) {
    b.out = { why: 'asleep', due: true, turns: CONFIG.body.waking.collapse };
    put(g, g, 'asleep', null);
    g.going = null;
    return;
  }
  // no top and no breath: you collapse, after this action (death.js)
  if (isExhausted(g, g) && energyOf(g, g) <= 0) {
    b.collapsed = { due: true };
    g.going = null;
  }
}, { order: 20 });
