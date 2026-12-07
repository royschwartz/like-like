// What other systems may call of the environment system (ARCHITECTURE.md 6.2). Add to it only at
// its end.

export { lanternAt, lanternOn, putOutLanterns, flameInHand } from './lanterns.js';
export { senseColor, worthSensing, projectedBy } from './sense.js';
export { waterAt, waterKindAt, isWet, setLevel, soak, youAreWet, thingWet, landingOf, sunkAt, underWater, hurt } from './water.js';
export { ignite, quench, kindle, isBurning, burningIn, fuelAt, catchFire } from './fire.js';
export { release, puffs, thick, touches, gasColor, draughtOf, flameIn, noAir, blast } from './gas.js';
export { lets, openDoor, changePassage, passOfGap } from './passages.js';
export { roomsHearing, reachOf } from './noise.js';
export { lightBonus, roomLit } from './light.js';
export { breakCrystal } from './crystals.js';
export { explode } from './dynamite.js';
export { waterTerrain, WATERS } from './terrain.js';
export { tendencyOf, leans, changesOf } from './rooms.js';
export { bandOf } from './state.js';
// The wave B creatures merge: thorns cut down on a square (the playful beast's sawing).
export { cutThorns } from './dig.js';
