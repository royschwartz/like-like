// What other systems may call of the lords system (ARCHITECTURE.md 6.2). Add to it only at its end.
//
//   lordAt(g, room, x, y), comingAt(g, room, x, y)   the lord standing (or dead) on a square, or about
//                                                     to appear there
//   isLord(g, rec), lordById(g, id), living(g)        the game's lords (g.lords, ARCHITECTURE.md 3.7)
//   nameOf(L)                                         its name as you know it
//   helplessWhy(g, L), isHelpless(g, L)               asleep, doused, eating, bound, held by its bane
//   strikeLord(g, L, ev)                              your blow (a turn); only a magic weapon harms it
//   hurtLord(g, L, n, ev), killLord(g, L, ev)         harm by a magic weapon's power; its death
//   rouse(g, L, ev), wake(g, L, ev), raise(g, L, n)   roused; awake; its regard
//   takeLove(g, L, n, ev, { pull, sure })             its taking
//   goHome(g, L, ev), comeToYou(g, L, ev, opts)       its jumps
//   doorOpen(g), allCrowns(g), openGreatDoor(g, ev), openDoor(g, ev)   the great door and the win
//   LORD_ROWS                                         the eleven kinds' rows (KINDS.lords)

export const ready = true;
export { lordAt, comingAt, isLord, lordById, living, nameOf, row as lordRow, squaresOf, placesIn, placeNearYou } from './state.js';
export { helplessWhy, isHelpless, strikeLord, hurtLord, killLord, rouse, takeLove, giveDose, lordStrikes } from './fight.js';
export { wake, raise, depthNow, goHome, comeToYou, jump, jumpCost, deadIn } from './turn.js';
export { openLord, goodsOf, secretsOf, doingOf, viewOf } from './page.js';
export { doorOpen, allCrowns, openGreatDoor, openDoor, doorLines } from './door.js';
export { project } from './answers.js';
export { LORD_ROWS } from './kinds.js';
