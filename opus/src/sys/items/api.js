// What other systems (and core/ways.js, core/act.js) may call of the items system
// (ARCHITECTURE.md 6.2). Add to it only at its end.

export { nameOf, gain, canCarry, placeFor, removeItem, hasItem, held, ropeCarried, atOf, isWeapon, isClothing, worn, sizeOf, kindOf } from './carry.js';
export { gone, brokenWord, hasCondition, wearWorn, LAST } from './condition.js';
export { layDown, looseIn, looseAt, pickUp } from './ground.js';
export { openInventory, openItem, openGained } from './pages.js';
export { heldTorch } from './light.js';
export { throwLine } from './throw.js';
export { batteryOf, drawCharge } from './machines.js';
export { variation } from './variety.js';
// Wave A items (part 07): what the other systems read and call.
export { everything, loadOf, isBurdened, isStuck, hasTag, tagsOf, rowOf as itemRow, weightOf, packWorn, isWearable } from './carry.js';
export { wearStep, conditionOf } from './condition.js';
export { coverOf, turnBlow, loudness, guards, breatheGas } from './armour.js';
export { magicOf, isMagic, againstLord, lordHarm, wearOnLord, landPower, POWERS, BANE, KIN } from './magic.js';
export { heldLight, isLight, standingLight, flameNear, isWater, wetAt } from './light.js';
export { isCold, squeezeCharge, chargesOf, openMachine } from './machines.js';
export { fillVessel, liquidIn, isVessel } from './vessels.js';
export { trapAt, isHeld, holdAnimal, freeAnimal, youHeld } from './traps.js';
export { blast, soak } from './dynamite.js';
export { keyFor } from './keys.js';
export { ladderAt } from './ladders.js';
export { climbsOf, holeOverhead, yardsOf } from './rope.js';
export { crawlOut } from './live.js';
export { wearByUse, reachTarget } from './weapons.js';
// Wave A merge: another system's word in a thing's brackets (life's rotten and spoiled, rule 55).
export { addStateWords, addGroundWord } from './registry.js';

// A thing lit or put out (wave A environment: water and dead air put a flame out; a fire or embers
// light a torch).
export function setLit(it, on) {
  if (!it) return;
  if (on) it.lit = true;
  else delete it.lit;
}
// Wave B magic: another system's choices on an item's page, before throw and drop (a book's read,
// study and take by heart).
export { addItemChoices } from './registry.js';
