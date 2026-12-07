// What other systems may call of the body system (ARCHITECTURE.md 6.2). Add to it only at its
// end.
//
// The entry points F3 made for every other system (6.2 rule 3):
//   harm(g, who, blow, ev)            blow { much, kind, by, place, low, element, cover }: turned by
//                                     cover, or off hp on a place, leaving an injury; at none, death,
//                                     the kill, or (blunt) knocked out. Returns { dealt, died, ... }
//   spend(g, who, n, why)             energy spent (never below 0); returns what it had to give
//   exert(g, who, what)               spend an effort by name (CONFIG.body.effort)
//   breathe(g, who, still, hostile)   one turn of breath for a body; returns its energy
//   gainLove(g, n, why, ev), loseLove(g, n, why, ev)   the ledger (never below 0); why 'lord' for
//                                     a lord's taking (it loads the heart)
//   eat(g, food, ev)                  food { meals, color, weight, source, state, catches }
//   treat(g, place, ev)               a treatment at once: hp, bleeding, a step of pale, an injury
//   apply(g, who, effect, opts)       the one form of every effect (effects.js), { took }
//   defineLine(line, spec), defineModifier(fn), statOf(g, who, line)
//   topHp, topEnergy, energyOf, weaknessOf, modifierOf, isHelpless, isSpent, isWinded
//   endGame(g, 'lost' | 'won', ev)    the last page; a press goes to the title of a new game
//
// Wave A body (part 08 steps 6 to 23), for the environment, items, life and wave B:
//   injure(g, who, { place, kind, grade, name, by }, ev)   an injury on a place (F3: they mount)
//   injuriesOf, injuryList, injuryWord, mendInjury, mendGrade, hurtsOf, placeOf
//   bleedingNow(g, who), festerRisk(g, who, p, ev), stanch(g, who)
//   tend(g, act, place, it, ev), tendings(g, it)          bandage, set, wash, pill (G2)
//   treatment(g, place, ev), treatmentChoices(g), openTreatment(g, room, x, y, ev)   the machine
//   stun, knockOut, isKnockedOut, isCowed, strikesFirst, helplessWord   blunt blows (E7, E11)
//   soak, chill, warm, heat, ignite, breathless, hold, poison, drawPoison   the skin and air (C5, B9)
//   hasCondition(g, who, key), isCold, isHot, heatOf, frighten
//   catchSickness(g, who, key, opts, ev), cure, sickWith, showing   sicknesses (3.5)
//   load, unload, residueOf, gradeOf, residueWords, animalTaintWord, inMeasure   residues (I)
//   mindWords, carefulWork, isFool, inCrisis, isIndifferent, isNarcissistic, triumph, mourn,
//   deepen, mayStrike, barredBy, madnessOf, extraWord   the mind and madness (J, 3.7)
//   wakingPrice, graveThings, breakCrystal   love (L, M2)
//   sleepIn, noSleep, sleepWord   beds (K)
//   rider(g, who, element, ev, by)   a magic weapon's element (E12)
//   coverOf, turned   cover (E3)
//   addAura(room, aura), aurasOf(room)   rooms that work on a body ('body.aura' placements)

export { playerDamage, weaponDamage, strength, attack, weaponInHand, harm, blowKind, feebly, coverOf, turned } from './combat.js';
export { treat, treatment, treatmentChoices, openTreatment } from './treatment.js';
export {
  afflict, injure, injuriesOf, injuryList, injuryWord, mendInjury, mendGrade, hurtsOf, placeOf, GRADES, PLACES,
} from './injuries.js';
export { tired, wakeInBed, sleepIn, noSleep } from './sleep.js';
export { spend, exert, breathe, lags } from './energy.js';
export { eat, hasRoom } from './belly.js';
export { gainLove, loseLove, wakingPrice, graveThings, breakCrystal } from './love.js';
export { endGame } from './death.js';
export { apply, defineLine, defineModifier, statOf, amountOf, takesHold, shares } from './effects.js';
export {
  energyOf, topHp, topEnergy, weaknessOf, modifierOf, isHelpless, isSpent, isWinded, isExhausted, swingOf,
  hungerWord, vigourWord, tirednessWords, mindWord, isAfraid, isEnraged, helplessWord, sleepWord, statWords,
} from './sheet.js';
export { bleedingNow, festerRisk, stanch } from './blood.js';
export { tend, tendings } from './tending.js';
export { stun, knockOut, isKnockedOut, isCowed, strikesFirst } from './knock.js';
export {
  soak, chill, warm, heat, ignite, breathless, hold, poison, drawPoison, has as hasCondition, isCold, isHot, heatOf, frighten,
} from './skin.js';
export { catchSickness, cure, sickWith, showing } from './sickness.js';
export { load, unload, residueOf, gradeOf, residueWords, animalTaintWord, inMeasure } from './residues.js';
export {
  mindWords, carefulWork, isFool, inCrisis, isIndifferent, isNarcissistic, triumph, mourn, deepen, mayStrike, barredBy,
} from './mind.js';
export { madnessOf, extraWord } from './madness.js';
export { rider } from './elements.js';
export { addAura, aurasOf } from './rooms.js';

// Wave B magic: a bed made yours without a sleep in it (part 02's the house of return): you wake
// there until you next sleep in a bed.
export function claimBed(g, room, x, y) {
  g.bed = { depth: room?.depth ?? g.depth, room: room?.id ?? g.room, x, y };
}
