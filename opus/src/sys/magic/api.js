// What other systems may call of the magic system (ARCHITECTURE.md 6.2). Add to it only at its end.
//
// Knowing:   knownOf(g, act) 'dim' | 'clear' | null, isClear, byHeart, degreeOf(g, school), unreadyOf,
//            actsIn(it) (what a book still teaches), isBook(it), bookRowOf(it), BOOKS, ACTS, SCHOOLS, GODS
// Doing:     canDo(g, act), riskOf(g, act, { how, target }), perform(g, act, opts, target, ev),
//            begin(g, act, opts, ev), openAct(g, act, ev), openPlan(g, ev)
// Luck:      luckOf(g), addLuck(g, n), spendLuck(g)
// For the lords (wave B): hidden(g) (the dead face: no love is felt on you, a lord passes you by),
//            heldUntil(rec) and markedUntil(rec) (the eternal moment and the gaze of justice on a
//            record), the hooks the lords answer: `magic.holdLord` (g, lord, turns, ev) => true,
//            `magic.sendHome` (g, lord, ev) => true, `magic.rouse` (g, lord, ev), `magic.readLord`
//            (g, lord) => [word], `magic.markLord` (g, lord, turns, ev) => true; and the one they
//            emit: `lords.coming` (g, { lord, depth, place, turns }, ev) a few turns before a lord
//            comes onto a level (the vertical gaze's warning).
// Emitted:   `magic.done` (g, { act, target, slipped }, ev) after every act.

export { knownOf, isClear, byHeart, degreeOf, unreadyOf, actsIn, isBook, bookRowOf } from './know.js';
export { ACTS, BOOKS, SCHOOLS, GODS } from './acts.js';
export { canDo, perform, begin, openAct } from './cast.js';
export { riskOf } from './risk.js';
export { openPlan } from './divine.js';
export { luckOf, addLuck, spendLuck } from './luck.js';
import { standing } from './state.js';

export const ready = true;
// Is the dead face on you: you lie as dead, and no love is felt on you?
export const hidden = (g) => !!standing(g, 'deadFace');
export const heldUntil = (rec) => rec?.sys?.magic?.held ?? null;
export const markedUntil = (rec) => rec?.sys?.magic?.marked ?? null;
