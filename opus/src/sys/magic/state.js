// The magic system's state (ARCHITECTURE.md 3): yours on g.sys.magic, an animal's or a lord's on
// its own sys.magic, a room's on room.sys.magic, a thing's on it.sys.magic.
//
// g.sys.magic = {
//   known:    { [act]: 'dim' | 'clear' }   every act you have read (rule 13)
//   heart:    [act]                        what you hold by heart, five at most (rule 14)
//   progress: { [what]: turns }            reading broken off, taken up with nothing lost (rule 12)
//   prayed:   { [god]: true }              the gods you have prayed to: their shares are known (rule 35)
//   luck:     [turn]                       a point of luck each, until that turn (rule 22)
//   on:       { [act]: { until, ... } }    acts standing on you (rule 5)
//   missed:   { [act]: [kind] }            what a dim act found nothing in (rule 17)
//   seen:     { [thing id]: n }            words the aware gaze has shown of a thing
//   named:    { [book key]: true }         books whose acts' names you have seen (the meaning of the letter)
//   plans:    { [depth]: turn }            what the plan shows of a level, as of that turn
//   coming:   [{ depth, place, at }]       lords foreseen by the vertical gaze
// }

import { on } from '../../core/hooks.js';

export function ms(g) {
  g.sys ??= {};
  return (g.sys.magic ??= {
    known: {}, heart: [], progress: {}, prayed: {}, luck: [], on: {}, missed: {}, seen: {}, named: {}, plans: {}, coming: [],
  });
}

// A record's own magic state: an animal's, a lord's, a room's, a thing's.
export function own(rec) {
  rec.sys ??= {};
  return (rec.sys.magic ??= {});
}

// Is an act standing on you now? Its record, or null.
export function standing(g, act) {
  const s = ms(g).on[act];
  if (!s) return null;
  if (s.until != null && s.until <= g.turn) {
    delete ms(g).on[act];
    return null;
  }
  return s;
}
export function setOn(g, act, rec) {
  ms(g).on[act] = rec;
  return rec;
}
export function liftOn(g, act) {
  delete ms(g).on[act];
}

on('newGame', (g) => {
  ms(g);
}, { order: -50 });
