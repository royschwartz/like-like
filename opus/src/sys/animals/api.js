// What other systems may call of the animals system (ARCHITECTURE.md 6.2). Add to it only at its
// end.

export {
  animalsIn, animalAt, animalsOf, isHostile, hostileIn, maxHpOf, hitChance, wakeAnimal, woundAnimal, rowOf, nameOf,
  pointsOf, roomPoints, roomFor, moveAnimal, makeAnimal, goesHome, defineBrain, defineAnimalPage, BRAINS, placeAt,
} from './animal.js';
export { openToad } from './toad.js';
export { stepToward, goTo, wayTo, roomsNear, blockedSquares } from './move.js';
// Wave B creatures (part 03): the animals' own state and what other systems may ask of them.
export { st as animalState, gs as animalsOfGame, rs as animalsOfRoom, NATURES, defineNature } from './state.js';
export { SERPENTS, BESIDE_LORDS } from './kinds.js';
export { row as kindOf, fright, isFriend, isWronged, stanceOf, nerveOf, trustMore, wrong, HOSTILE } from './mind.js';
export { strikeYou, strikeAnimal, shownName, makeNoise, coverOf } from './blows.js';
export { doingOf, wordsOf, groundAt, isWater, isDeep } from './animal.js';
export { alarm, standsBetween, strikeStones, stoneTaken, voiceIn, crow } from './natures.js';
export { openAnimal } from './page.js';
export { ANIMAL_FOODS, defineAnimalFood, foodOf, liveDay } from './day.js';
export { smallIn, smallHeard, onYou } from './small.js';
// Is your voice gone (the dark dog's look)? Part 02's spoken acts ask it.
export const isMute = (g) => (g.sys?.animals?.mute ?? 0) > g.turn;
// The signs animals leave (part 03 rule 23).
export { signsIn, signAt, leaveSign } from './signs.js';
// A trap holds an animal (part 07's snare, jaw trap, pit call it).
export { catchAnimal } from './brain.js';
// How a kind moves, always a list ('walks', 'climbs', 'flies', 'swims', 'burrows', 'crawls',
// 'rooted'): the wave B creatures merge, for life's habitats and tracks and the body's injuries.
export { movesOf } from './animal.js';
// Let go of what held it (the items' traps, the wave B creatures merge).
export { freeCaught } from './brain.js';

// Wave B magic (part 02), one function by `what`. 'soothe': the voice of peace eases an animal's
// push toward you for `turns` (as the amorous beast's breath does), and one you had wronged leaves
// off as long. 'playDead': the dead face, you lie as dead at once (as lying still long enough does),
// and the animals listed in `a` (your room's) lose you.
export function bySpell(g, what, a = null, turns = 0) {
  if (what === 'soothe' && a) {
    a.sys ??= {};
    const s = (a.sys.animals ??= {});
    s.breathed = Math.max(s.breathed ?? 0, g.turn + turns);
    if (s.wronged != null) s.cowed = Math.max(s.cowed ?? 0, g.turn + turns);
    return true;
  }
  // 'rile': the voice of peace's slip, its push a step up for `turns`; 'sure': the gaze of
  // justice's slip, its blows on you landing without fail for `turns` (the wave B merge)
  if ((what === 'rile' || what === 'sure') && a) {
    a.sys ??= {};
    const s = (a.sys.animals ??= {});
    const key = what === 'rile' ? 'riled' : 'sure';
    s[key] = Math.max(s[key] ?? 0, g.turn + turns);
    return true;
  }
  if (what === 'playDead') {
    g.sys ??= {};
    const G = (g.sys.animals ??= {});
    G.still = true;
    G.stillSince = g.turn - Math.max(1, turns) - 1;
    for (const b of a ?? []) {
      const s = b.sys?.animals;
      if (!s) continue;
      s.noticed = null;
      if (s.seenAt != null) s.seenAt = Math.min(s.seenAt, G.stillSince);
    }
    return true;
  }
  return false;
}
