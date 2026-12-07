// What other systems may call of the environment system (ARCHITECTURE.md 6.2). Add to it only at
// its end.

export { lanternAt, lanternOn, putOutLanterns, flameInHand } from './lanterns.js';
export { senseColor, worthSensing, projectedBy } from './sense.js';
export { waterAt, waterKindAt, isWet, setLevel, soak, youAreWet, thingWet, landingOf, sunkAt, underWater, hurt } from './water.js';
export { ignite, quench, kindle, isBurning, burningIn, fuelAt, catchFire } from './fire.js';
export { release, puffs, thick, touches, gasColor, draughtOf, flameIn, noAir, blast, ownGases, gasesFoulFor } from './gas.js';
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

// Wave B magic: you and what you carry dry at once (part 02's the inner fire: "what you wear and
// carry dries with you").
export function dryYou(g) {
  const Y = g.sys?.environment;
  if (Y) Y.wetUntil = Math.min(Y.wetUntil ?? -1, g.turn);
  for (const it of g.items ?? []) {
    if (it.sys?.environment?.wet != null) it.sys.environment.wet = Math.min(it.sys.environment.wet, g.turn);
    if (it.wet != null) it.wet = Math.min(it.wet, g.turn);
  }
}
