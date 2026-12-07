// What other systems may call of the body system (ARCHITECTURE.md 6.2). Add to it only at its
// end.
//
// The entry points F3 made for every other system (6.2 rule 3):
//   harm(g, who, blow, ev)            blow { much, kind, by }: off hp; at none, death or the kill
//   spend(g, who, n, why)             energy spent (never below 0); returns what it had to give
//   exert(g, who, what)               spend an effort by name (CONFIG.body.effort)
//   breathe(g, who, still, hostile)   one turn of breath for a body; returns its energy
//   gainLove(g, n, why, ev), loseLove(g, n, why, ev)   the ledger (never below 0)
//   eat(g, food, ev)                  food { meals, color, weight, source }: returns meals eaten
//   treat(g, choice, ev)              a treatment: hp refilled, one affliction mended
//   apply(g, who, effect, opts)       the one form of every effect (effects.js), { took }
//   defineLine(line, spec), defineModifier(fn), statOf(g, who, line)
//   topHp, topEnergy, energyOf, weaknessOf, modifierOf, isHelpless, isSpent, isWinded
//   endGame(g, 'lost' | 'won', ev)    the last page; a press goes to the title of a new game

export { playerDamage, weaponDamage, strength, attack, weaponInHand, harm, treat, blowKind, feebly } from './combat.js';
export { afflict } from './afflictions.js';
export { tired, wakeInBed } from './sleep.js';
export { spend, exert, breathe, lags } from './energy.js';
export { eat, hasRoom } from './belly.js';
export { gainLove, loseLove, wakingPrice } from './love.js';
export { endGame } from './death.js';
export { apply, defineLine, defineModifier, statOf, amountOf, takesHold, shares } from './effects.js';
export {
  energyOf, topHp, topEnergy, weaknessOf, modifierOf, isHelpless, isSpent, isWinded, isExhausted, swingOf,
  hungerWord, vigourWord, tirednessWords, mindWord, isAfraid,
} from './sheet.js';
