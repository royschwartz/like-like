// What other systems may call of the matter system (ARCHITECTURE.md 6.2). Add to it only at its
// end.
//
//   dose(g, who, { color, strength, stone, quiet, thing, fixed }, ev)   a dose lands on a body (you,
//       an animal, a lord): its own colour feeds it, its bane counts double, in measure or in
//       excess by the body's sheet; returns { face, key, color }
//   facesNow(g, who)                 the doses at work on a body: [{ color, face, strength, until, key }]
//   isLord, ownColor                  how a body stands to the colours
//   COLOURS, BANE, RAISE, LOWER, undoes, stronger, weaker, weightOf   the eleven and their rules
//   material(key), essenceOf(key, gas)   a thing of matter's row, and the essence it gives
//   letOut(g, room, color, strength, doses, ev)   essence as gas let go in a room
//   pour(g, room, x, y, liquid, ev)   a liquid poured on a square: a puddle, or a pool tainted
//   essenceLiquid(color, strength, doses, gas), partsOf(liquid), isEssence(liquid), mix(g, a, b)
//   give(g, who, liquid, ev)          what a vessel's liquid gives a body, by its stone's manner
//   doseStocks(g, room, i, color, ev) a dose on the small creatures living at a square (rule 6)
//   plantsIn(room), plantAt(room, x, y), freshOf(it)   plants where they grow; how fresh a thing is
//   learn(g, kind, key, line, value, ev), knownOf(g, kind, key)   the record (rule 37)
//   squeezes(it, gas)                 what a thing gives the squeezer, or null

export const ready = true;
export { dose, facesNow, isLord, ownColor } from './dose.js';
export { COLOURS, BANE, RAISE, LOWER, undoes, stronger, weaker, weightOf } from './colours.js';
export { material, essenceOf } from './catalogue.js';
export { letOut, gasKey } from './gas.js';
export { pour, essenceLiquid, partsOf, isEssence, mix, give, liquidOf } from './potions.js';
export { doseStocks } from './small.js';
export { plantsIn, plantAt, freshOf } from './plants.js';
export { learn, knownOf } from './record.js';
export { squeezes } from './squeezer.js';
