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
