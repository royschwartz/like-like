// Blunt blows stun and knock out (part 08 E7, E8, E11; Roy, December 6: "blunt weapons stun
// animals and knock them out"). A blunt blow on the head, or one that takes a quarter or more of a
// body's top hp at once, stuns it: it loses its next turn, helpless, and cannot be stunned again on
// the turn after. A blunt blow that takes its last hp knocks it out: it lies helpless at no hp for
// 50 turns, and any blow kills it; left, it comes to with 1 hp, cowed toward you for a day (it
// will not strike you first). Never a lord. You too: knocked out you lie where you fell, and
// whatever is still hostile beside you may kill you as you lie; else you come to with 1 hp, and
// nothing is paid.
//
// An animal lying helpless is marked asleep while it lies, so that its kind's brain does nothing
// on its turn (the brains are the creatures' part, wave B: they may read isHelpless and
// helplessWord instead); it is put back as it was, or calm, when it gets up. Its record keeps
// `body.out = { why, until, was }`. Yours lies through the turns as a collapse does (death.js).
// Claude's, provisional.

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { on } from '../../core/hooks.js';
import { say, sayAnyway, canSay } from '../../core/log.js';
import { animalsOf, woundAnimal, nameOf } from '../animals/api.js';
import { bleedingNow, cutBy } from './blood.js';
import { lives, calmDown } from '../life/api.js';
import { put, lift, has } from './skin.js';

const B = () => CONFIG.body.blunt;

export const isKnockedOut = (g, who) => has(g, who, 'knockedOut');
export const isCowed = (g, who) => has(g, who, 'cowed');

// Stun a body (E11): it loses its next turn. Not twice running. Returns whether it took.
export function stun(g, who, ev = []) {
  const rec = who === g ? g.body : (who.body ??= {});
  if (!rec || (rec.unstunned ?? -1) >= g.turn) return false;
  if (who === g) {
    if (rec.out || rec.collapsed) return false;
    rec.out = { why: 'stunned', due: true, turns: 1 };
    put(g, g, 'stunned', 1);
    if (canSay(g, TEXT.body.log.stunned)) say(g, TEXT.body.log.stunned, 'bad');
    return true;
  }
  lieDown(g, who, 'stunned', 1);
  const line = TEXT.body.log.itStunned(nameOf(who));
  if (canSay(g, line)) say(g, line, 'plain');
  return true;
}

// Knock a body out (E7): helpless at no hp. `by` is who did it.
export function knockOut(g, who, ev = [], by = 'g') {
  if (who === g) {
    g.body.out = { why: 'knockedOut', due: true, turns: B().out };
    put(g, g, 'knockedOut', null);
    sayAnyway(g, TEXT.body.log.knockedOut, 'bad');
    ev.push({ type: 'knockedOut', who: 'you' });
    return;
  }
  who.hp = 0;
  lieDown(g, who, 'knockedOut', B().out, by);
  const line = TEXT.body.log.itOut(nameOf(who));
  if (canSay(g, line)) say(g, line, 'good');
  ev.push({ type: 'knockedOut', x: who.x, y: who.y });
}

// An animal lies down helpless for so many turns: stunned, knocked out, fainted.
export function lieDown(g, a, why, turns, by = null) {
  const rec = (a.body ??= {});
  const was = rec.out?.was ?? { asleep: a.asleep, calm: a.calm };
  rec.out = { why, until: g.turn + turns, was, by };
  put(g, a, why, null);
  a.asleep = true;
}

// It gets up: stunned, as it was (and not stunned again on the turn after); knocked out, with 1
// hp, cowed toward you for a day, and calm: it goes about its day, or sleeps where it lay.
function getUp(g, a) {
  const rec = a.body;
  const { why, was } = rec.out;
  rec.out = null;
  lift(g, a, why);
  if (why === 'fainted') {
    // still bleeding when it would come to, it dies there (F6)
    if (bleedingNow(g, a)) {
      const room = g.level.places[a.room];
      woundAnimal(g, room, a, Math.max(1, a.hp), [], cutBy(g, a));
      return;
    }
    a.asleep = !!was.asleep;
    a.calm = !!was.calm;
    return;
  }
  if (why === 'stunned') {
    // a blow woke it before it was stunned: it gets up as it was, awake
    a.asleep = false;
    a.calm = !!was.calm;
    // its next turn is this one and the one after: not stunned again before it has had it
    rec.unstunned = g.turn + 1;
    return;
  }
  a.hp = Math.max(a.hp, B().comesTo);
  put(g, a, 'cowed', B().cowed);
  a.asleep = false;
  a.stirred = false;
  a.lastSeen = null;
  if (lives(g, a)) calmDown(a);
  else a.asleep = true;
}

// Before the animals act (their brains run at order 0): what lies helpless stays so, its hunger
// held, and what has lain its time gets up.
on('turn.animals', (g) => {
  for (const a of animalsOf(g.level)) {
    const out = a.body?.out;
    if (!out) continue;
    if (g.turn >= out.until) getUp(g, a);
    else {
      a.asleep = true;
      if (a.hungryAt != null) a.hungryAt++;
    }
  }
}, { order: -20 });

// Cowed (E8): it will not strike you first. A cowed animal that has been struck again fights; the
// brains are the creatures' to teach (wave B); the built toad, calm, does not strike.
export const strikesFirst = (g, a) => !isCowed(g, a);

// Woken from a sleep that took you where you stood, by a blow (K2).
export function wakeFromSleep(g) {
  if (g.body?.out?.why === 'asleep') g.body.out.woken = true;
}
