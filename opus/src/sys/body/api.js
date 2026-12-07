// What other systems may call of the body system (ARCHITECTURE.md 6.2). Add to it only at its
// end. F3 adds harm, breathe, gainLove, loseLove, eat, treat, apply, statOf, topHp, modifierOf,
// isHelpless and endGame.

export { playerDamage, weaponDamage, strength, attack, weaponInHand } from './combat.js';
export { afflict, energyOf, spend } from './afflictions.js';
export { tired, wakeInBed } from './sleep.js';
