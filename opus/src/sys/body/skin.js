// The skin, the air and the blood (part 08 C5, B9, H1, 3.3): wet, cold and hot, three plain
// states; burning; choking for want of air; held fast; blind; slowed; poisoned. Each is a
// condition word on the body's record (`conditions[word] = { since, until, ... }`), put there
// through the one form of every effect (apply) or by the calls below, which the environment, the
// animals and part 04's doses make:
//
//   soak(g, who, ev)            in water this turn: wet for 60 turns after (C5)
//   chill(g, who, { ice }, ev)  frost, ice, cold water: cold for 60 turns after
//   warm(g, who)                beside a fire, or under a coat or a blanket: cold ends at once
//   heat(g, who, turns)         beside a great fire: hot while it lasts
//   ignite(g, who, ev)          catching fire: burning until water, wet or smothered
//   breathless(g, who, ev)      a turn with no air (under water, thick gas, dead air): B9
//   hold(g, who, weight, ev)    held fast by a web, a vine, mire, a grip, a trap
//   poison(g, who, size, opts)  venom: slight or plain (H1)
//
// Wet that long, starved, or pale to its third step, a body is cold too; a wet body is never hot
// and never burns. Claude's rules on part 08's numbers, provisional.

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { float, pick } from '../../rng.js';
import { terrainGrid } from '../../grid.js';
import { NEIGHBOURS } from '../../path.js';
import { defineAbility, on } from '../../core/hooks.js';
import { rngOf } from '../../core/state.js';
import { walkable, blockerAt, blockedAt } from '../../core/world.js';
import { say, canSay, makeRoom } from '../../core/log.js';
import { endTurn } from '../../core/turn.js';
import { worn, wearWorn } from '../items/api.js';
import { animalsOf } from '../animals/api.js';
import { apply, statOf, takesHold } from './effects.js';
import { hurtsOf } from './injuries.js';
import { atGrade } from './residues.js';

const recOf = (g, who) => (who === g ? g.body : (who.body ??= {}));
const condsOf = (g, who) => (recOf(g, who).conditions ??= {});
const live = (g, c) => !!c && (c.until == null || c.until > g.turn);

// Does a body have a condition now (stored, and not run out)?
export const has = (g, who, key) => live(g, recOf(g, who)?.conditions?.[key]);

// Put a condition on a body for so many turns (null: until lifted), keeping what else it holds.
export function put(g, who, key, turns = null, more = {}) {
  const c = condsOf(g, who);
  const until = turns == null ? null : g.turn + turns;
  const had = c[key];
  c[key] = { ...(had ?? {}), since: had && live(g, had) ? had.since : g.turn, until: had && live(g, had) && had.until == null ? null : until, ...more };
  return c[key];
}
export const lift = (g, who, key) => {
  const c = recOf(g, who)?.conditions;
  if (c?.[key]) delete c[key];
};

// Something warm worn (a coat, a blanket: part 07's `warm`).
const warmWorn = (g, who) => who === g && worn(g).some((w) => w.warm);

// Cold (C5): from being wet too long, ice, frost; starved or worse; pale to its third step. It
// ends 60 turns after its cause, or at once beside a fire or under something warm.
export function isCold(g, who) {
  const rec = recOf(g, who);
  if (!rec) return false;
  if (has(g, who, 'warmed') || warmWorn(g, who)) return false;
  if (has(g, who, 'cold')) return true;
  const wet = rec.conditions?.wet;
  if (live(g, wet) && g.turn - wet.since >= CONFIG.body.skin.wet) return true;
  const vigour = who === g ? rec.vigour ?? 0 : who.vigour ?? 0;
  if (vigour <= -2) return true;
  if ((rec.pale ?? 0) >= CONFIG.body.blood.cold) return true;
  return has(g, who, 'shaking');
}

// Is a body cold only because it is starved? Then its cold counts no weakness of its own: the
// steps of starving already count it (D3's table).
export function coldFromHunger(g, who) {
  const rec = recOf(g, who);
  if (!rec || has(g, who, 'cold') || has(g, who, 'shaking')) return false;
  const wet = rec.conditions?.wet;
  if (live(g, wet) && g.turn - wet.since >= CONFIG.body.skin.wet) return false;
  if ((rec.pale ?? 0) >= CONFIG.body.blood.cold) return false;
  return true;
}

// Hot (C5): beside a great fire, in a fever, in the sacred fire, from part 04's red. Being wet
// ends it.
export function isHot(g, who) {
  if (has(g, who, 'wet')) return false;
  return has(g, who, 'hot') || has(g, who, 'fevered') || has(g, who, 'burning');
}

// -1 cold, 1 hot, 0 neither: a step of push for part 05's tempers (J10).
export const heatOf = (g, who) => (isHot(g, who) ? 1 : isCold(g, who) ? -1 : 0);

// ---- what the environment and the rest call ------------------------------------------------------

export function soak(g, who, ev = []) {
  const W = CONFIG.body.skin;
  const c = condsOf(g, who);
  // wet from its first turn in the water; it dries `wet` turns after the last
  if (live(g, c.wet)) c.wet.until = g.turn + W.wet;
  else put(g, who, 'wet', W.wet);
  lift(g, who, 'burning');
  lift(g, who, 'hot');
  return true;
}
export function chill(g, who, { ice = false } = {}, ev = []) {
  put(g, who, 'cold', CONFIG.body.skin.cold, ice ? { ice: g.turn } : {});
  return true;
}
export function warm(g, who) {
  lift(g, who, 'cold');
  put(g, who, 'warmed', 1);
  return true;
}
export function heat(g, who, turns = 1) {
  if (has(g, who, 'wet')) return false;
  put(g, who, 'hot', turns);
  return true;
}
export function ignite(g, who, ev = []) {
  if (has(g, who, 'wet')) return false;
  put(g, who, 'burning', null);
  if (who === g) frighten(g, CONFIG.body.mood.noAir, 'fire');
  return true;
}
export function hold(g, who, weight = 10, ev = []) {
  put(g, who, 'held', null, { weight });
  return true;
}

// A fright at once (J2), with where it came from: for the mood and the strain (mind.js reads
// lastFright).
export function frighten(g, n, of = null) {
  if (!g.body) return;
  g.body.frights = (g.body.frights ?? 0) + n;
  if (of) g.body.lastFright = { of, turn: g.turn };
}

// A turn with no air (B9): 1 energy (2 with a heavy chest injury), and with none left 1 hp. Each
// turn a fright. The first line at winded, the second as hp begins to go (O7).
export function breathless(g, who, ev = []) {
  const rec = recOf(g, who);
  put(g, who, 'choking', 1);
  const cost = who === g ? Math.max(1, hurtsAir(g)) : 1;
  const had = who.energy ?? CONFIG.body.energy.max;
  // no breath comes back with no air
  if (who === g) g.body.still = false;
  else (who.body ??= {}).actedAt = g.turn;
  if (had > 0) {
    who.energy = Math.max(0, had - cost);
  } else {
    apply(g, who, { line: 'hp', does: 'takes', much: 1 }, { ev, by: 'world' });
  }
  if (who !== g) return true;
  frighten(g, CONFIG.body.mood.noAir, 'gas');
  const told = rec.told;
  if (had > 0 && who.energy <= CONFIG.body.energy.winded && !told.air) {
    if (canSay(g, TEXT.body.log.noAir)) say(g, TEXT.body.log.noAir, 'bad');
    told.air = 1;
  } else if (had <= 0 && told.air < 2) {
    makeRoom(g, TEXT.body.log.choke);
    say(g, TEXT.body.log.choke, 'bad');
    told.air = 2;
  }
  return true;
}
// A heavy chest injury makes no air cost double (F5).
const hurtsAir = (g) => hurtsOf(g, g).air ?? 1;

// Poison (H1): a dose that takes hold against will. Slight: 2 weakness for 100 turns. Plain: 1
// hp every 50 turns until it has taken 3. Polluted, will counts 2 lower (3.6).
export function poison(g, who, size = 'slight', { weight = null, source = 'venom' } = {}, ev = []) {
  const P = CONFIG.body.poison;
  // polluted, will counts 2 lower against poison (3.6)
  const w = weight != null && who === g && atGrade(g, 'tartar', 2) ? weight + CONFIG.body.residues.polluted : weight;
  if (w != null && !takesHold(g, who, w)) return false;
  if (size === 'slight') {
    apply(g, who, { line: 'weakness', does: 'adds', much: P.slightWeakness, long: { dose: P.slightTurns }, source });
    put(g, who, 'poisoned', P.slightTurns);
  } else {
    const had = recOf(g, who).conditions?.poisoned;
    put(g, who, 'poisoned', null, { takes: Math.max(had?.takes ?? 0, P.plainTakes), next: g.turn + P.plainEvery });
  }
  return true;
}
// A leech draws poison out as it feeds (H1, part 05).
export function drawPoison(g, who) {
  lift(g, who, 'poisoned');
  apply(g, who, { line: 'weakness', does: 'lifts', source: 'venom' });
}

// ---- each turn ---------------------------------------------------------------------------------------

// A body's skin and blood, a turn on: burning takes 1 hp, a burning blow on a place, and wears
// what you wear there; plain poison takes its hp on time; in ice with nothing warm on, an hp now
// and then.
function skinTurn(g, who, ev) {
  const c = recOf(g, who)?.conditions;
  if (!c) return;
  if (live(g, c.burning)) {
    if (has(g, who, 'wet')) lift(g, who, 'burning');
    else {
      if (who === g) {
        wearWorn(g, 1, null);
        frighten(g, CONFIG.body.mood.noAir, 'fire');
      }
      apply(g, who, { line: 'hp', does: 'takes', much: 1, kind: 'burning' }, { ev, by: 'world' });
    }
  }
  const p = c.poisoned;
  if (live(g, p) && p.takes > 0 && p.next != null && g.turn >= p.next) {
    p.takes--;
    p.next = g.turn + CONFIG.body.poison.plainEvery;
    apply(g, who, { line: 'hp', does: 'takes', much: 1 }, { ev, by: 'world' });
    if (p.takes <= 0) lift(g, who, 'poisoned');
  }
  if (c.cold?.ice != null && live(g, c.cold) && !warmWorn(g, who) && (g.turn - c.cold.ice) % CONFIG.body.skin.iceHp === CONFIG.body.skin.iceHp - 1) {
    apply(g, who, { line: 'hp', does: 'takes', much: 1 }, { ev, by: 'world' });
  }
}
on('turn.you', (g, ev, t) => {
  if (!g.body || t.died) return;
  skinTurn(g, g, ev);
}, { order: 22 });
on('turn.animals', (g, ev) => {
  for (const a of animalsOf(g.level)) skinTurn(g, a, ev);
}, { order: 12 });

// Slowed (3.3): a step takes two turns.
on('stepTurns', (g) => (g.body && has(g, g, 'slowed') ? 2 : 1));

// Held (3.3): you cannot step, though you can act.
on('blocks', (g, room, x, y, who) => who === g && !!g.body && has(g, g, 'held'));

// ---- what you can do about them (2.6) -------------------------------------------------------------

// Burning: smother it, a turn and 2 energy (3.3).
defineAbility({
  id: 'body.smother',
  color: 'red',
  order: 5,
  context: true,
  offered: (g) => !!g.body && has(g, g, 'burning'),
  label: () => TEXT.body.ability.smother,
  run: (g, ev) => {
    const had = g.energy;
    g.energy = Math.max(0, g.energy - CONFIG.body.skin.smother);
    g.body.still = false;
    g.body.worked += had - g.energy;
    lift(g, g, 'burning');
    say(g, TEXT.body.log.smothered, 'plain');
    endTurn(g, ev);
  },
});

// Held: break free, 2 energy and your strength against its weight (3.2).
defineAbility({
  id: 'body.free',
  color: 'light-green',
  order: 6,
  context: true,
  offered: (g) => !!g.body && has(g, g, 'held'),
  label: () => TEXT.body.ability.free,
  run: (g, ev) => {
    const c = g.body.conditions.held;
    const W = CONFIG.body.skin;
    if (g.energy < W.free) {
      say(g, TEXT.body.log.tooSpent, 'plain');
      return;
    }
    g.energy -= W.free;
    g.body.still = false;
    g.body.worked += W.free;
    const p = Math.max(0.05, Math.min(0.95, 0.5 + 0.05 * (statOf(g, g, 'strength') - (c.weight ?? 10))));
    if (float(rngOf(g, 'body.free')) < p) {
      lift(g, g, 'held');
      say(g, TEXT.body.log.freed, 'plain');
    } else say(g, TEXT.body.log.stillHeld, 'plain');
    endTurn(g, ev);
  },
});

// Confused (J8), one step in four goes to a square beside the one you chose, if you can stand
// there: from part 04's deep yellow in excess, a gas, a blow to the head.
on('stepped', (g, room, x, y) => {
  if (!g.body || !has(g, g, 'confused') || float(rngOf(g, 'body.astray')) >= 0.25) return;
  const { idx, size } = terrainGrid(room.t);
  const free = NEIGHBOURS.map(([dx, dy]) => [x + dx, y + dy]).filter(([nx, ny]) => nx > 0 && ny > 0 && nx < size - 1 && ny < size - 1
    && !(nx === x && ny === y) && walkable(room.t[idx(nx, ny)]) && !blockerAt(g, room, nx, ny) && !blockedAt(g, room, nx, ny, g));
  if (free.length) [g.x, g.y] = pick(rngOf(g, 'body.astray'), free);
}, { order: 100 });
