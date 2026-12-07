// What other systems may call of the animals system (ARCHITECTURE.md 6.2). Add to it only at its
// end.

export {
  animalsIn, animalAt, animalsOf, isHostile, hostileIn, maxHpOf, hitChance, wakeAnimal, woundAnimal, rowOf, nameOf,
  pointsOf, roomPoints, roomFor, moveAnimal, makeAnimal, goesHome, defineBrain, defineAnimalPage, BRAINS,
} from './animal.js';
export { openToad } from './toad.js';
export { stepToward, goTo, wayTo, roomsNear, blockedSquares } from './move.js';
