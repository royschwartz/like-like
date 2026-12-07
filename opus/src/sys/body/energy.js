// Stamina (part 08 B1 to B5, B11): energy, 0 to 8, every body's breath. Everything you do but keep
// still spends it (Roy, December 6: "everything costs stamina"): a step on open ground 1 in 20, up
// a level 1, a blow 1, a throw 1, a push or a pull 2 (the built "with effort"), a climb up a rope
// 2, down it 1, a dig 1. Only keeping still gives it back: 1 every 3 turns with nothing hostile in
// sight, 1 every 12 with something, twice as long hungry; a bed refills it. Winded at 2 or less,
// spent at 0, each said once as it comes. Spent: a step takes two turns, no effort, a blow costs
// nothing, lands half as often and does 1. An animal is the same: its blow costs it 1, and it gets
// 1 back every 3 turns it does not strike (B11, join ruling 17). Claude's, provisional.

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { KINDS, first, on } from '../../core/hooks.js';
import { say, canSay } from '../../core/log.js';
import { currentRoom } from '../../core/world.js';
import { terrainGrid } from '../../grid.js';
import { animalsOf, hostileIn } from '../animals/api.js';
import { held, sizeOf } from '../items/api.js';
import { defineLine, endDoses } from './effects.js';
import { energyOf, topEnergy, isSpent, isHungry } from './sheet.js';
import { hurtsOf } from './injuries.js';
import { isCold } from './skin.js';
import { dancing } from './sickness.js';
import { bleedingNow } from './blood.js';

export { energyOf };

// Spend n of a body's energy (never below 0). Returns how much it had to give. For you it marks
// the action as not still, and work makes you hungry (D9).
export function spend(g, who, n, why = null) {
  const had = energyOf(g, who);
  who.energy = Math.max(0, had - n);
  if (who === g) {
    if (!g.body) return had - who.energy;
    g.body.still = false;
    const W = CONFIG.body.work;
    g.body.worked += had - who.energy;
    while (g.body.worked >= W.per) {
      g.body.worked -= W.per;
      g.body.belly = Math.max(0, g.body.belly - W.meals);
    }
  } else {
    (who.body ??= {}).actedAt = g.turn;
  }
  return had - who.energy;
}

// An effort by name (CONFIG.body.effort): spent, unless you are spent already.
export function exert(g, who, what) {
  return spend(g, who, CONFIG.body.effort[what] ?? 0, what);
}

// One turn of breath for a body (B3): still, it comes back, faster with nothing hostile in sight,
// slower hungry; not still, the count starts again. Energy held above the top since a waking never
// comes back once spent (M3). Returns its energy.
export function breathe(g, who, still, hostile) {
  const E = CONFIG.body.energy;
  const rec = who === g ? g.body : (who.body ??= {});
  const top = topEnergy(g, who);
  if (!still || energyOf(g, who) >= top) {
    rec.breath = 0;
    return energyOf(g, who);
  }
  if (dancing(g, who)) {
    rec.breath = 0;
    return energyOf(g, who);
  }
  let every = who === g ? (hostile ? E.watched : E.still) : E.animal;
  // halved, each: hungry, cold, a chest injury plain or worse (B3)
  if (who === g && isHungry(g)) every *= 2;
  if (isCold(g, who)) every *= 2;
  const chest = hurtsOf(g, who).breath;
  if (chest) every /= chest;
  rec.breath = (rec.breath ?? 0) + 1 / every;
  if (rec.breath >= 1 - 1e-9) {
    rec.breath = 0;
    who.energy = Math.min(top, energyOf(g, who) + 1);
  }
  return energyOf(g, who);
}

// A hard step (B2): through water, mud, sand or scree, up a slope (a terrain row's `hard`, or the
// environment's answer to 'body.hardStep'); burdened (the items' answer to 'burdened'); or with
// something large in your hands.
function hardStep(g, room, x, y) {
  if (room && x != null) {
    const t = room.t[terrainGrid(room.t).idx(x, y)];
    if (KINDS.terrain[t]?.hard) return true;
    if (first('body.hardStep', g, room, x, y)) return true;
  }
  if (first('burdened', g)) return true;
  const h = held(g);
  return !!h && ['large', 'extra large'].includes(sizeOf(h.key));
}

// Every step you take: not still, and 1 energy every 20 steps, or every 5 hard ones (B2).
function stepped(g, room = null, x = null, y = null) {
  if (!g.body) return;
  g.body.still = false;
  if (hardStep(g, room, x, y)) {
    if (++g.body.hard >= CONFIG.body.steps.hard) {
      g.body.hard = 0;
      spend(g, g, 1, 'step');
    }
    return;
  }
  if (++g.body.steps >= CONFIG.body.effort.step) {
    g.body.steps = 0;
    spend(g, g, 1, 'step');
  }
}
on('stepped', (g, room, x, y) => stepped(g, room, x, y));
// a room entered fleeing (you left one where something hostile had noticed you) costs 1 more, 2
// bleeding (B2)
on('enterRoom', (g) => {
  stepped(g, currentRoom(g), g.x, g.y);
  if (g.body?.fleeing) spend(g, g, bleedingNow(g, g) ? CONFIG.body.blood.flight : CONFIG.body.steps.flight, 'flight');
});

// Each action starts still; a step, a blow or an effort makes it not. Whether something hostile
// is after you in the room you are in, for a flight.
on('beforeAct', (g) => {
  if (g.body) {
    g.body.still = true;
    g.body.fleeing = hostileIn(g, currentRoom(g));
  }
  return null;
}, { id: 'breath' });

// Spent, a step takes two turns (B5).
on('stepTurns', (g) => (g.body && isSpent(g, g) ? 2 : 1));

// Between levels: up a stair a level costs 1, down one is a step; a climb up a rope 2, down it 1; a
// fall down a hole is a step (B2, the join's ruling 16).
on('leaveLevel', (g, level) => {
  if (g.body) g.body.leftDepth = level.depth;
});
on('enterLevel', (g, level, how) => {
  // beginning a game and waking after a death take no breath
  if (!g.body || how === 'start' || how === 'wake') return;
  const up = g.body.leftDepth != null && level.depth < g.body.leftDepth;
  if (how === 'rope') spend(g, g, climbCost(g), 'climbUp');
  else if (how === 'ropeDown') exert(g, g, 'climbDown');
  else if (how === 'stairs' && up) exert(g, g, 'up');
  else stepped(g);
});

// An effort you cannot make now (B5): a climb up a rope needs the energy it costs, as a push or a
// pull does. The answer is the line to say, or null.
// A heavy arm or leg injury makes a climb up a heavy effort, twice what it costs (F5's "no
// climbing a rope", read as a climb that costs all a hurt body has, so it is never stuck below).
const climbCost = (g) => CONFIG.body.effort.climbUp * (hurtsOf(g, g).noClimb ? 2 : 1);
on('refuse', (g, what) => {
  if (what !== 'climbUp' || !g.body) return null;
  if (energyOf(g, g) < CONFIG.body.effort.climbUp) return TEXT.body.log.tooSpent;
  if (energyOf(g, g) < climbCost(g)) return TEXT.body.log.tooHurt;
  return null;
});

// Winded and spent, each said as it comes (B4, O7), when the action has room for it; and not
// again until you have got your breath back above it.
const RANK = { winded: 1, spent: 2 };
on('turn.after', (g, ev, t) => {
  if (t.died || !g.body) return;
  const now = isSpent(g, g) ? 'spent' : energyOf(g, g) <= CONFIG.body.energy.winded ? 'winded' : null;
  const told = g.body.told;
  if ((RANK[now] ?? 0) <= (RANK[told.breath] ?? 0)) {
    told.breath = now;
    return;
  }
  const line = TEXT.body.log[now];
  if (!canSay(g, line)) return;
  say(g, line, 'bad');
  told.breath = now;
}, { order: 10 });

// The animals of your level get their breath back while they do not strike (B11), all of it asleep;
// none above the top their hunger leaves them. Their doses run out.
on('turn.animals', (g) => {
  for (const a of animalsOf(g.level)) {
    a.body ??= {};
    endDoses(g, a);
    const top = topEnergy(g, a);
    if (a.asleep) {
      a.energy = top;
      a.body.breath = 0;
      continue;
    }
    if (energyOf(g, a) > top) a.energy = top;
    breathe(g, a, a.body.actedAt !== g.turn, false);
  }
}, { order: 10 });

// A spent body takes two turns to a step (B5); a lamed one two, or three with a heavy leg injury
// (F5, F11): true on the turns it must stand.
export function lags(g, who) {
  const rec = who === g ? g.body : (who.body ??= {});
  const slow = Math.max(isSpent(g, who) ? 2 : 1, hurtsOf(g, who).step ?? 1);
  if (slow <= 1) {
    rec.lag = false;
    rec.lagged = 0;
    return false;
  }
  rec.lagged = ((rec.lagged ?? 0) + 1) % slow;
  rec.lag = rec.lagged !== 0;
  return rec.lag;
}

// The energy line (5.4): adds up to the top, takes as spending, sets.
defineLine('energy', {
  apply: (g, who, effect, n) => {
    if (effect.does === 'takes') return spend(g, who, n, effect.source) > 0;
    const top = topEnergy(g, who);
    if (effect.does === 'adds') who.energy = Math.min(top, energyOf(g, who) + n);
    else if (effect.does === 'sets') who.energy = Math.max(0, Math.min(top, n));
    return true;
  },
});
