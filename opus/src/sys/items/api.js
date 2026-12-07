// What other systems (and core/ways.js, core/act.js) may call of the items system
// (ARCHITECTURE.md 6.2). Add to it only at its end.

export { nameOf, gain, canCarry, placeFor, removeItem, hasItem, held, ropeCarried, atOf, isWeapon, isClothing, worn, sizeOf, kindOf } from './carry.js';
export { gone, brokenWord, hasCondition, wearWorn, LAST } from './condition.js';
export { layDown, looseIn, looseAt, pickUp } from './ground.js';
export { openInventory, openItem, openGained } from './pages.js';
export { heldTorch } from './torch.js';
export { throwLine } from './throw.js';
export { batteryOf, drawCharge } from './fixtures.js';
export { variation } from './variety.js';

// A thing lit or put out (wave A environment: water and dead air put a flame out; a fire or embers
// light a torch).
export function setLit(it, on) {
  if (!it) return;
  if (on) it.lit = true;
  else delete it.lit;
}
