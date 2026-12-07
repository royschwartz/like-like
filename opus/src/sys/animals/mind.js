// What an animal knows and feels (part 03 rules 13 to 21, 37): its senses, noticing you, fear
// against nerve, its push (part 05 rule 43), and the table of temper against push (rule 16), which
// gives its stance toward you each turn. Nothing here moves an animal: brain.js does, by the stance.

import { CONFIG } from '../../config.js';
import { KINDS } from '../../core/hooks.js';
import { chebyshev } from '../../path.js';
import { los } from '../../fov.js';
import { currentRoom } from '../../core/world.js';
import { heldTorch, held, kindOf as itemKind } from '../items/api.js';
import { statOf, isCowed, hasCondition } from '../body/api.js';
import { st, gs, seeing } from './state.js';

const C = () => CONFIG.animals;
export const row = (a) => KINDS.creatures[a?.kind] ?? KINDS.creatures.goldenToad;
const SIZES = ['tiny', 'small', 'medium', 'large'];
export const sizeRank = (size) => SIZES.indexOf(size);

// ---- senses (rule 13) ----------------------------------------------------------------------------

// Can it see square (x, y) of its room now: lit or dark, near or far, by its sight; through walls
// for the jealous cat (it sees you through a wall, always).
export function seesSquare(g, room, a, x, y) {
  const R = row(a);
  const sight = R.senses?.sight ?? 'plain';
  if (sight === 'none') return false;
  const { m, lit, idx } = seeing(g, room);
  const d = chebyshev(a.x, a.y, x, y);
  if (!R.wallSight && !los(m.opaque, a.x, a.y, x, y)) return false;
  const [inLight, inDark] = C().sight[sight] ?? C().sight.plain;
  const dark = R.darkSight ? 99 : inDark;
  return d <= (lit[idx(x, y)] ? inLight : dark);
}

// Does it perceive you this turn: by sight, by your step, by smell; unwary (eating, playing,
// grooming) only within 2; you lying in wait (not moved for a while) only within 2.
export function perceives(g, room, a) {
  if (room !== currentRoom(g)) return false;
  const R = row(a);
  const s = st(a);
  const G = gs(g);
  const d = chebyshev(a.x, a.y, g.x, g.y);
  const unwary = !R.neverUnwary && (a.eating || s.comp || s.unwaryUntil > g.turn);
  const waiting = g.turn - (G.moved ?? 0) >= C().ambush;
  if ((unwary || waiting) && d > C().unwary) return false;
  if (seesSquare(g, room, a, g.x, g.y)) return true;
  const hearing = R.senses?.hearing ?? 'plain';
  // your step this turn (bare feet make none worth hearing, part 03 rule 14: left to body)
  if (G.lastStep?.turn >= g.turn - 1 && d <= C().hearStep[hearing]) return true;
  const smell = R.senses?.smell ?? 'plain';
  return d <= C().smell[smell];
}

// Does it see another animal (a prey, a thing it fears)?
export const seesAnimal = (g, room, a, b) => seesSquare(g, room, a, b.x, b.y) || chebyshev(a.x, a.y, b.x, b.y) <= C().smell[row(a).senses?.smell ?? 'plain'];

// ---- fear against nerve (rule 17) ----------------------------------------------------------------

// Its nerve: by temper; one more with two or more of its own in the room; one more at its den.
export function nerveOf(g, room, a) {
  const R = row(a);
  let n = C().nerve[R.temper] ?? 1;
  const own = (room.animals ?? []).filter((b) => b !== a && b.kind === a.kind).length;
  if (own >= 2) n++;
  if (room.id === a.home?.room && chebyshev(a.x, a.y, a.home.x, a.home.y) <= 1) n++;
  return n;
}

// A fright: its fear goes up (to 5 at most), and it remembers where from.
export function fright(g, a, n = C().fear.fright, from = null) {
  if (row(a).neverFlees) return;
  const s = st(a);
  s.fear = Math.min(C().fear.top, (s.fear ?? 0) + n);
  s.fearAt = g.turn;
  if (from) s.frightFrom = { x: from.x, y: from.y };
}

// Its fear falls a point a beat (10 of its turns) by itself.
export function settle(g, a) {
  const s = st(a);
  if (!(s.fear > 0)) return;
  s.fearAt ??= g.turn;
  const beats = Math.floor((g.turn - s.fearAt) / C().fear.fallsEvery);
  if (beats > 0) {
    s.fear = Math.max(0, s.fear - beats);
    s.fearAt += beats * C().fear.fallsEvery;
  }
}

export const isAfraid = (g, room, a) => (st(a).fear ?? 0) > nerveOf(g, room, a);
export const isPanicked = (g, room, a) => (st(a).fear ?? 0) >= nerveOf(g, room, a) + 2;

// ---- you and it ----------------------------------------------------------------------------------

// Is it your friend: trust enough for its temper, of a kind that can be one (rule 36)?
export function isFriend(a) {
  const R = row(a);
  const s = st(a);
  if (R.friend === 'always') return s.wronged == null || s.trust >= 0;
  if (!R.friend) return false;
  return !!s.friend;
}

// Is it wronged by you still (rule 19)? Until it has not noticed you for 200 turns (four days for
// bold and fierce kinds); the beast of the tower never forgets.
export function isWronged(g, a) {
  const s = st(a);
  if (s.wronged == null) return false;
  if (row(a).nature === 'beastOfTower') return true;
  const long = ['bold', 'fierce'].includes(row(a).temper) ? C().wrongedLong : C().wrongedFor;
  if (g.turn - Math.max(s.wronged, s.seenAt ?? s.wronged) >= long) {
    s.wronged = null;
    return false;
  }
  return true;
}

// A wrong done it (a blow, a knock-out spared, a stone of its taken): trust down, wronged now.
export function wrong(g, a) {
  const s = st(a);
  s.wronged = g.turn;
  s.trust = (s.trust ?? 0) - C().wrong;
  if (row(a).friend !== 'always' && s.trust < (C().trust[row(a).temper] ?? 3)) s.friend = false;
}

// Trust given (a meal from you, freeing it): enough for its temper, and of a kind that can be,
// it is your friend. The beast of the tower is a friend for good after one meal.
export function trustMore(g, a, n) {
  const R = row(a);
  const s = st(a);
  s.trust = (s.trust ?? 0) + n;
  if (R.nature === 'beastOfTower' && n > 0 && s.wronged == null) s.friend = true;
  if (R.friend && s.trust >= (C().trust[R.temper] ?? 3)) s.friend = true;
}

// ---- push (part 05 rule 43, part 03 rule 16) -----------------------------------------------------

// How hungry it is: 0 fed, 1 hungry, 2 starved or stray.
export function hungerOf(a) {
  if ((a.vigour ?? 0) <= -1 || st(a).stray) return 2;
  if (a.doing === 'feeding' || (a.hungryAt != null && a.age >= a.hungryAt)) return 1;
  return 0;
}

// Does it eat things your size (a hunter by size: medium or larger prey)?
const eatsYourSize = (a) => (row(a).prey ?? []).some((p) => p === 'medium' || p === 'large');

// Its push toward you: its hunger, one more if it eats bodies your size, a step for its pack and
// its den, a step down for your feeding it today and for fire in your hand if it fears fire; less a
// step for each point of fear. 0 to 3.
export function pushOf(g, room, a) {
  const R = row(a);
  const s = st(a);
  let p = hungerOf(a);
  if (eatsYourSize(a)) p++;
  const pack = (room.animals ?? []).filter((b) => b !== a && b.kind === a.kind && !b.asleep).length;
  if (['bold', 'fierce'].includes(R.temper) && pack >= 1) p++;
  if (s.fedAt != null && g.turn - s.fedAt < C().fedFor) p--;
  if (R.fire !== false && heldTorch(g)?.lit) p--;
  if (s.breathed > g.turn) p = 0; // the amorous beast's breath
  if (s.riled > g.turn) p++; // the voice of peace's slip (part 02; the wave B merge)
  p -= s.fear ?? 0;
  return Math.max(0, Math.min(3, p));
}

// ---- the stance (rule 16, with 17's size, fear and nerve) ----------------------------------------
// 'flee', 'keepOff', 'goOn', 'watch', 'come', 'forFood', 'follow', 'play', 'stand', 'drive',
// 'hunt1', 'hunt2', 'huntLevel', 'fight' (wronged, in its room), 'friend' (a friend's push 0).
const TABLE = {
  shy: ['flee', 'flee', 'keepOff', 'forFood'],
  calm: ['goOn', 'goOn', 'forFood', 'follow'],
  curious: ['watch', 'come', 'forFood', 'follow'],
  playful: ['play', 'come', 'forFood', 'follow'],
  bold: ['stand', 'drive', 'hunt1', 'hunt2'],
  fierce: ['drive', 'hunt2', 'huntLevel', 'huntLevel'],
};
const WRONGED = { shy: 'flee', calm: 'fight', curious: 'flee', playful: 'fight', bold: 'hunt2', fierce: 'huntLevel' };
export const HOSTILE = new Set(['drive', 'hunt1', 'hunt2', 'huntLevel', 'fight']);

// Enraged (the wild heart, red's bad face: parts 02 and 04): one with a blow goes for the nearest
// thing it can fight, which may be you. The wave B merge.
export function isEnraged(g, a) {
  const R = row(a);
  if (!(R.blow?.much > 0) || R.never?.includes('enraged')) return false;
  return (st(a).enragedUntil ?? -1) > g.turn || (!!a.body && hasCondition(g, a, 'enraged'));
}
// The nearest thing an enraged animal would fight in its room: you ('you') or another animal awake
// or asleep that it can see, or null.
export function nearestFoe(g, room, a) {
  let best = null;
  if (room === currentRoom(g) && perceives(g, room, a)) best = { foe: 'you', d: chebyshev(a.x, a.y, g.x, g.y) };
  for (const b of room.animals ?? []) {
    if (b === a || b.sys?.animals?.below || b.hp <= 0) continue;
    const d = chebyshev(a.x, a.y, b.x, b.y);
    if ((!best || d < best.d) && seesAnimal(g, room, a, b)) best = { foe: b, d };
  }
  return best?.foe ?? null;
}

// Its stance toward you now, if it has noticed you; null if it has not (it goes on with its day).
export function stanceOf(g, room, a) {
  const R = row(a);
  const s = st(a);
  if (isEnraged(g, a)) {
    const foe = nearestFoe(g, room, a);
    if (foe === 'you') {
      s.noticed ??= g.turn;
      return 'fight';
    }
    if (foe) return 'goOn';
  }
  // afraid, it flees whatever frightened it, whether or not it has noticed you
  if (isAfraid(g, room, a) && !R.neverFlees) return isPanicked(g, room, a) ? 'panic' : 'flee';
  if (s.noticed == null) return null;
  if (s.cowed > g.turn || isCowed(g, a)) return 'keepOff';
  if (isFriend(a) && !isWronged(g, a)) return 'friend';
  let stance;
  if (isWronged(g, a)) {
    stance = WRONGED[R.temper] ?? 'flee';
    // a playful animal fights a while, then keeps off
    if (R.temper === 'playful' && g.turn - s.wronged > C().playfulFights) stance = 'keepOff';
    // the flesh animal neither fights nor flees
    if (R.neverFlees && !R.blow?.much) stance = 'goOn';
  } else stance = (TABLE[R.temper] ?? TABLE.calm)[pushOf(g, room, a)];
  // a small animal never drives or hunts you alone: it stands its ground (rule 17a); three of its
  // own together may hunt
  if (HOSTILE.has(stance) && stance !== 'fight' && sizeRank(R.size) < sizeRank('medium')) {
    const own = (room.animals ?? []).filter((b) => b.kind === a.kind && !b.asleep).length;
    if (own < 3) stance = 'stand';
  }
  // a blow that cannot harm (no blow at all) never makes it a hunter: it keeps off instead
  if (HOSTILE.has(stance) && !(R.blow?.much > 0)) stance = 'keepOff';
  return stance;
}

// What your hands hold that an animal would read: a weapon, fire.
export const armed = (g) => {
  const h = held(g);
  return !!h && (itemKind(h.key) === 'weapon' || h.key === 'torch');
};

// Your perception (part 08's line), for seeing through the fox and the beast of the voice.
export const perception = (g) => (g.body ? statOf(g, g, 'perception') : 10);
