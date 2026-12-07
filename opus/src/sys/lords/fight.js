// Giving, taking, fighting and dying (part 06 rules 2, 5, 6, 15, 16, 20 to 28, 58, 65).
//
// - Its giving: a heavy dose of its colour, every 20 turns while you are in its reach: the first
//   leaves its colour's good face (part 04's), a second before that has faded its bad face; each a
//   taint of its colour in your residues (the body's `taint` line).
// - Its taking: love, sure when you chose it, a pull against your will when it is done to you
//   (the body's `takesHold`); a friendly animal nearer the lord is drained first, and a brave friend
//   standing between takes its hold. Each love taken mends it 1 hp, above its own top if need be,
//   and counts toward its fill. An awake lord that takes your last love kills you at once.
// - Only a magic weapon harms it: its bane's double, its own colour's or its kin's half, any other
//   plain (the items' `lordHarm`). Every other harm takes nothing. Helpless (asleep until the first
//   blow, doused, eating, bound, held by its bane's dose), every blow lands.
// - Killed: 12 love and what it took from you (half of the 12 to the Shell, while it stands, for a
//   death on its level), its crown to its slot on the great door, the others' regard, its body the
//   lower half of its sign in dim white where it fell, and what it leaves.

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { chance, float } from '../../rng.js';
import { terrainGrid } from '../../grid.js';
import { light, los } from '../../fov.js';
import { emit } from '../../core/hooks.js';
import { rngOf } from '../../core/state.js';
import { say, canSay, makeRoom, sayAnyway, sayAnswer, markBlow } from '../../core/log.js';
import { endTurn, checkDeath } from '../../core/turn.js';
import { currentRoom, masks } from '../../core/world.js';
import {
  apply, harm, exert, loseLove, gainLove, takesHold, swingOf, isSpent, weaponInHand, hasCondition, isHelpless as bodyHelpless,
  barredBy, triumph, frighten, statOf,
} from '../body/api.js';
import { lordHarm, wearOnLord, layDown } from '../items/api.js';
import { animalsIn, kindOf as animalKind, isFriend, standsBetween } from '../animals/api.js';
import { waterAt } from '../environment/api.js';
import { row, roomOf, inDomain, living, squaresOf, distTo, here, inYourRoom, callOf, atHome } from './state.js';
import { openGreatDoor, allCrowns } from './door.js';

const C = () => CONFIG.lords;
const T = () => TEXT.lords;
const rng = (g) => rngOf(g, 'lords');
const sayIf = (g, text, kind = 'plain') => (canSay(g, text) ? say(g, text, kind) : null);
// Who your blow at a lord was at, for its answer (log.js sayAnswer).
const aboutLord = (L) => `lord:${L.id ?? L.kind}`;

// ---- helpless (rule 26) --------------------------------------------------------------------------

// Why a lord is helpless now, or null: asleep (until the first blow), doused, eating, bound, held by
// its bane's dose; the Lantern with water standing on its squares.
export function helplessWhy(g, L) {
  if (L.dead) return null;
  if (L.asleep) return 'asleep';
  const h = L.helpless ?? {};
  if (h.bound) return 'bound';
  if ((h.held ?? -1) > g.turn) return 'held';
  if ((h.eating ?? -1) > g.turn) return 'eating';
  if ((h.doused ?? -1) > g.turn) return 'doused';
  if ((h.bane ?? -1) > g.turn) return 'bane';
  if (L.kind === 'awareLantern' && !L.coming) {
    const room = roomOf(g, L);
    if (room && squaresOf(L).some(([x, y]) => waterAt(room, y * 7 + x) !== 'dry')) return 'doused';
  }
  return null;
}
export const isHelpless = (g, L) => !!helplessWhy(g, L);
// Held where it is (it cannot teleport, not even home): helpless for anything but its sleep.
export const isHeld = (g, L) => {
  const why = helplessWhy(g, L);
  return !!why && why !== 'asleep';
};

// ---- its light and its reach ---------------------------------------------------------------------

// The squares of its room its own light reaches (the Lantern's light; any lord's glow), each a bool.
export function litBy(g, L) {
  const room = roomOf(g, L);
  const R = row(L);
  const reach = L.asleep ? R.light.asleep : R.light.awake;
  if (!room || !reach) return new Array(room?.t.length ?? 49).fill(false);
  const m = masks(g, room);
  const [x, y] = squaresOf(L)[squaresOf(L).length - 1];
  return light(m.opaque, [{ x, y, reach }], terrainGrid(room.t).size);
}
// Are you in its light (in its room, lit by it)?
export function inItsLight(g, L) {
  if (!inYourRoom(g, L) || L.dead) return false;
  return !!litBy(g, L)[g.y * terrainGrid(currentRoom(g).t).size + g.x];
}
// Can it reach you with its blow now: in its room, within its reach, and (for a reach of more than
// a square) in a straight line of sight.
export function reaches(g, L) {
  if (!inYourRoom(g, L)) return false;
  const R = row(L);
  const d = distTo(L, g.x, g.y);
  if (d > R.blow.reach) return false;
  if (d <= 1) return true;
  if (L.kind === 'awareLantern') return inItsLight(g, L);
  const room = currentRoom(g);
  const m = masks(g, room);
  return squaresOf(L).some(([x, y]) => los(m.opaque, x, y, g.x, g.y));
}

// ---- its giving (rule 2) --------------------------------------------------------------------------

// A heavy dose of its colour, if 20 turns have passed since the last: its good face, or its bad
// face if the first has not faded. The Lantern's good face sharpens your sight (perception).
export function giveDose(g, L, ev) {
  if (L.gaveAt != null && g.turn - L.gaveAt < C().dose.every) return null;
  L.gaveAt = g.turn;
  const R = row(L);
  const second = (L.faceUntil ?? -1) > g.turn;
  const face = second ? R.faces.bad : R.faces.good;
  const source = `lords.${L.kind}`;
  if (face === 'sharp') apply(g, g, { line: 'perception', does: 'adds', much: 3, long: { dose: C().dose.faceFor }, source }, { ev });
  else if (face) apply(g, g, { line: face, does: 'sets', much: second ? 'heavy' : 'plain', long: { dose: C().dose.faceFor }, source }, { ev });
  apply(g, g, { line: 'taint', color: R.color, much: 'heavy', source }, { ev });
  if (!second) L.faceUntil = g.turn + C().dose.faceFor;
  return face;
}

// ---- its taking (rules 15, 16, 20, 65) -------------------------------------------------------------

// The friendly animal nearer the lord than you are, still holding love, or null (it is drained
// first).
function friendFirst(g, L) {
  if (!here(g, L)) return null;
  const room = roomOf(g, L);
  const you = L.room === g.room ? distTo(L, g.x, g.y) : 99;
  return animalsIn(room).filter((a) => isFriend(a) && !a.empty && distTo(L, a.x, a.y) <= Math.max(1, you)).sort((a, b) => distTo(L, a.x, a.y) - distTo(L, b.x, b.y))[0] ?? null;
}
// Love from an animal (rule 16): it holds what its kill is worth; drained, it is empty.
export function drain(g, L, a, n, ev) {
  const s = (a.sys.lords ??= {});
  s.holds ??= C().animalHolds[animalKind(a)?.size] ?? 1;
  const took = Math.min(n, s.holds);
  s.holds -= took;
  if (s.holds <= 0) a.empty = true;
  L.hp += took;
  L.fed += took;
  return took;
}

// The lord takes n love from you: sure, or a pull of its weight against your will. Returns what
// it took. An awake lord that takes your last love kills you at once (rule 20).
export function takeLove(g, L, n, ev, { pull = null, sure = false } = {}) {
  if (L.dead || n <= 0) return 0;
  const friend = friendFirst(g, L);
  if (friend) {
    const took = drain(g, L, friend, n, ev);
    if (took) sayIf(g, T().log.takesFrom(callOf(L), animalKind(friend) ? TEXT.animals.name[friend.kind] ?? '' : ''));
    sated(g, L, ev);
    return 0;
  }
  // knocked out or collapsed beside it, it takes at its own rate with no test (rule 15)
  const down = bodyHelpless(g, g);
  if (!sure && !down) {
    if (hasCondition(g, g, 'pure')) return 0;
    if (pull != null) {
      if (standsBetween(g)) return 0;
      if (!takesHold(g, g, pull)) return 0;
    }
  }
  const took = loseLove(g, n, 'lord', ev);
  L.took += took;
  L.fed += took;
  L.hp += took;
  L.tookAt = g.turn;
  if (took) sayIf(g, T().log.takes(callOf(L)), 'bad');
  if (g.love <= 0 && !L.asleep) {
    loveGone(g, L, ev);
    return took;
  }
  sated(g, L, ev);
  return took;
}
// Your last love taken by an awake lord: you die at once, no blow, no test (rule 20); with no love
// that death ends the game.
export function loveGone(g, L, ev) {
  // its words, where they fit with "you die" (which must be said): the two lines hold (review fixes)
  const line = T().log.loveGone(callOf(L));
  makeRoom(g, line);
  say(g, line, 'slot');
  g.hp = 0;
  checkDeath(g, ev);
}

// It has had its fill (rule 12): abroad it goes home; at home it sleeps at twice its depth, 50 turns
// for each point of its fill; hunger comes again in five days.
export function sated(g, L, ev) {
  const R = row(L);
  if (!R.fill || L.fed < R.fill || L.roused) return false;
  L.fed = 0;
  L.hungryAt = g.turn + C().hungerEvery;
  L.deepUntil = g.turn + C().fedSleep * R.fill;
  if (!atHome(L)) emit('lords.goHome', g, L, ev);
  else sleep(g, L);
  return true;
}
export function sleep(g, L) {
  if (row(L).depth == null) return;
  L.asleep = true;
  L.roused = false;
  L.regard = 0;
}

// ---- roused (rules 21, 22) ------------------------------------------------------------------------

// Struck, or something thrown at it: it wakes roused and fights to kill. Its feint drops (rule 8),
// and its first line is said if you see it.
export function rouse(g, L, ev) {
  if (L.dead || L.roused) return;
  L.asleep = false;
  L.roused = true;
  L.seenThrough = true;
  L.known = true;
  L.rousedAt = g.turn;
  // the Guide, once it has turned on you, sells you nothing more (its record)
  if (row(L).round) L.noTrade = true;
  if (inYourRoom(g, L)) {
    sayIf(g, T().log.turns(callOf(L)), 'slot');
    frighten(g, C().fright.wakes, `lord:${L.kind}`);
  }
  emit('lords.roused', g, L, ev);
}

// ---- your blow (rule 5, 58) ----------------------------------------------------------------------

// You strike a lord (walking into it roused, or `strike` on its page): your swing, always landing
// on it helpless; only a magic weapon harms it. It takes the turn.
export function strikeLord(g, L, ev) {
  if (L.dead) return;
  if (g.body && barredBy(g, `lord:${L.kind}`)) {
    say(g, T().log.cannot, 'plain');
    return;
  }
  const feeble = isSpent(g, g);
  if (!feeble) exert(g, g, 'blow');
  // helpless, or marked by the gaze of justice (part 02): the blow lands without fail
  const marked = (L.marked ?? -1) > g.turn;
  const sure = isHelpless(g, L) || marked;
  const lands = sure || chance(g.rng, swingOf(g));
  const [x, y] = squaresOf(L)[squaresOf(L).length - 1];
  const w = weaponInHand(g);
  let n = lands && w ? lordHarm(g, w, row(L).color, row(L).resists) : 0;
  if (n && marked) n += 1;
  if (feeble && n) n = Math.min(n, CONFIG.body.swing.spentHarm);
  ev.push({ type: 'attack', by: 'player', x, y, hit: lands, dmg: n, done: true, lord: L.id });
  // your blow at the lord: its answer in the same action calls it "it" (log.js sayAnswer)
  if (!lands) markBlow(say(g, T().log.youMiss(callOf(L)), 'plain'), aboutLord(L));
  else if (!n) markBlow(say(g, T().log.noHarm(callOf(L)), 'plain'), aboutLord(L));
  else {
    markBlow(say(g, T().log.youHit(callOf(L), n), 'plain'), aboutLord(L));
    wearOnLord(g, w);
  }
  rouse(g, L, ev);
  if (n) hurtLord(g, L, n, ev);
  endTurn(g, ev);
}

// A magic weapon's harm to a lord: off its hp; at none it is killed; above the domain, at half or
// less it goes home (rule 63), unless helpless.
export function hurtLord(g, L, n, ev) {
  if (L.dead || n <= 0) return;
  L.hp -= n;
  if (L.hp <= 0) return killLord(g, L, ev);
  if (!inDomain(L.depth) && L.hp <= L.top * C().homeAtHalf && !isHeld(g, L)) emit('lords.goHome', g, L, ev);
}

// ---- its blow (rules 22, 23, 27, 65) ----------------------------------------------------------------

// A roused lord strikes you if it can reach you: its blow, landing as often as its row says (10 in
// a hundred more in the domain; always on you helpless). Before the blow that would kill you it
// takes 3 love. A brave friend standing between takes the blow.
export function lordStrikes(g, L, ev) {
  if (L.dead || isHelpless(g, L) || !reaches(g, L)) return false;
  const R = row(L);
  const b = R.blow;
  const p = b.lands >= 1 ? 1 : b.lands + (inDomain(L.depth) ? C().domainLands : 0);
  const lands = bodyHelpless(g, g) || float(rng(g)) < p;
  const [x, y] = squaresOf(L)[0];
  if (!lands) {
    ev.push({ type: 'attack', by: L.id, x, y, hit: false, dmg: 0 });
    sayAnswer(g, aboutLord(L), T().log.misses(callOf(L)), T().log.itMisses, 'plain');
    return true;
  }
  const friend = standsBetween(g);
  if (friend) {
    harm(g, friend, { much: b.much, kind: b.kind, by: 'world' }, ev);
    return true;
  }
  if (g.hp - b.much <= 0) {
    const took = loseLove(g, C().killBlowTakes, 'lord', ev);
    L.took += took;
    L.hp += took;
  }
  ev.push({ type: 'attack', by: L.id, x, y, hit: true, dmg: b.much });
  sayAnswer(g, aboutLord(L), T().log.hits(callOf(L), b.much), T().log.itHits(b.much), 'bad', true);
  const r = harm(g, g, { much: b.much, kind: b.kind, by: L }, ev);
  if (r.died || r.turned || g.hp <= 0) return true;
  const source = `lords.${L.kind}`;
  // what its blow leaves: the Shell's wound is sick; the Guide's touch takes your highest stat for
  // good, and a second too soon leaves you poisoned
  if (L.kind === 'namelessShell') apply(g, g, { line: 'sick', does: 'sets', long: { dose: C().dose.faceFor }, source }, { ev });
  if (L.kind === 'impersonalGuide') {
    const stats = ['strength', 'will', 'speed', 'perception'];
    const top = stats.sort((a, c) => (statOf(g, g, c) ?? 0) - (statOf(g, g, a) ?? 0))[0];
    apply(g, g, { line: top, does: 'takes', much: 1, long: 'good', source: `${source}.${g.turn}` }, { ev });
    if ((L.touchedAt ?? -999) > g.turn - C().dose.faceFor) apply(g, g, { line: 'poisoned', does: 'sets', much: 'heavy', long: { dose: C().dose.faceFor }, source }, { ev });
    L.touchedAt = g.turn;
  }
  return true;
}

// ---- killed (rules 28, 32, 33) ---------------------------------------------------------------------

// What each leaves where it falls, of what the items' catalogue has (part 06 3.9; the rest of what
// it leaves waits for part 07 to make those things).
function leaves(g, L) {
  const room = roomOf(g, L);
  if (!room) return;
  const [x, y] = squaresOf(L)[squaresOf(L).length - 1];
  if (L.kind === 'impersonalGuide') {
    for (const it of L.goods ?? []) layDown(room, { ...it }, x, y);
    L.goods = [];
  }
}

export function killLord(g, L, ev) {
  if (L.dead) return;
  L.dead = true;
  L.hp = 0;
  L.asleep = false;
  L.roused = false;
  L.coming = null;
  L.fading = null;
  L.helpless = {};
  L.diedAt = g.turn;
  // love: 12 and what it took from you; half of the 12 to the Shell, while it stands, for a death
  // on its level (rule 28)
  const shell = living(g).find((o) => o.kind === 'namelessShell' && o.depth === L.depth);
  let love = C().killLove;
  if (shell) {
    const half = Math.floor(love / 2);
    love -= half;
    shell.hp += half;
    shell.fed += half;
  }
  gainLove(g, love + L.took, 'lord', ev);
  if (g.body) triumph(g);
  // its crown to its slot on the great door, at once, wherever it died (rule 32)
  g.crowns[L.slot] = true;
  if (canSay(g, T().log.dies(callOf(L)))) say(g, T().log.dies(callOf(L)), 'slot');
  sayAnyway(g, T().log.crown, 'slot');
  ev.push({ type: 'lordDies', id: L.id });
  leaves(g, L);
  // its death is felt: every other lord gains 10 regard, its kin wakes roused (rule 28)
  for (const o of living(g)) {
    o.regard += C().regard.called;
    o.raisedAt = g.turn;
    if (o.kind === row(L).kin) rouse(g, o, ev);
  }
  emit('lords.killed', g, L, ev);
  // the third crown: the great door opens by itself, wherever you are (rule 33)
  if (allCrowns(g)) openGreatDoor(g, ev);
}
