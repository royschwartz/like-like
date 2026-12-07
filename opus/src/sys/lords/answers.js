// What the lords answer for the other systems, and what they ask of them.
//
// - body: `body.lordAwake` (an awake lord in your room: the mood's floor), `body.lordInSight` (a dread
//   of a lord); the Shell's taking of half the love of every death on its level (the `kill` hook,
//   after the body's love).
// - life: `life.barren` (a level where a living lord sleeps grows nothing back).
// - animals: the solar bird's crow and the amorous beast's breath send an awake lord home for a day;
//   the eternal bird's scream wakes every sleeping lord on its level (part 06 rules 9, 46); the
//   animals' `alarm` is called as a lord's sign stands dim (turn.js); a brave friend `standsBetween`
//   (fight.js).
// - environment: the sense page's colour, a lord's in its room, the rooms joined to it, and a room it
//   is about to appear in (`projectedBy`, rule 38); each lord's own light (`lights`).
// - items: a thing thrown or shot at a lord (part 06 rule 21; rule 5: only a magic weapon harms it;
//   rule 45: a jar thrown on the Lantern douses it, its bane's colour holds it): the items' aims
//   `throw` and `shoot` are handed to the lords' own as the action begins, when the line's first
//   body is a lord, so no lord is ever struck as an animal.
// - you: put on a square a lord fills (a fall down a hole onto the Lantern), you are set beside it.

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { float } from '../../rng.js';
import { terrainGrid } from '../../grid.js';
import { chebyshev } from '../../path.js';
import { defineAim, on } from '../../core/hooks.js';
import { holeBelow } from '../../core/ways.js';
import { rngOf } from '../../core/state.js';
import { say, canSay } from '../../core/log.js';
import { endTurn } from '../../core/turn.js';
import { currentRoom, terrainKind, blockerAt, DIRS } from '../../core/world.js';
import { sightFrom } from '../../core/sight.js';
import { loseLove, exert, isSpent, strength } from '../body/api.js';
import { throwLine, removeItem, layDown, looseIn, itemRow, held, atOf, againstLord, lordHarm, nameOf as itemName, isMagic } from '../items/api.js';
import { kindOf as animalKind } from '../animals/api.js';
import { projectedBy, isBurning } from '../environment/api.js';
import { row, roomOf, living, squaresOf, lordAt, comingAt, lordById, isLord, here, inYourRoom, callOf, atHome, distTo } from './state.js';
import { rouse, hurtLord, isHelpless } from './fight.js';
import { goHome, wake, depthNow, sleepsOn } from './turn.js';

const C = () => CONFIG.lords;
const T = () => TEXT.lords;
const sayIf = (g, text, kind = 'plain') => (canSay(g, text) ? say(g, text, kind) : null);

// ---- the body --------------------------------------------------------------------------------------

on('body.lordAwake', (g) => living(g).some((L) => inYourRoom(g, L) && !L.asleep && !isHelpless(g, L)));
on('body.lordInSight', (g, kind) => {
  const room = currentRoom(g);
  const vis = sightFrom(g, room);
  const { idx } = terrainGrid(room.t);
  return living(g).some((L) => (!kind || L.kind === kind) && inYourRoom(g, L) && squaresOf(L).some(([x, y]) => vis[idx(x, y)]));
});
// Half the love of every death on the Shell's level goes to it while it stands (its record): of a
// kill of yours, half of what it gave you.
on('kill', (g, victim, by) => {
  const depth = victim.room?.depth;
  const shell = living(g).find((L) => L.kind === 'namelessShell' && L.depth === depth);
  if (!shell) return;
  const worth = CONFIG.body.love.kill[animalKind(victim.record)?.size] ?? 0;
  const half = Math.floor(worth / 2);
  if (!half) return;
  if (by === 'g' || by === g) loseLove(g, half, 'raw');
  shell.hp += half;
  shell.fed += half;
}, { order: 10 });

// ---- daily life --------------------------------------------------------------------------------------

on('life.barren', (g, level) => sleepsOn(g, level.depth));

// ---- the animals (part 03 rule 61) -----------------------------------------------------------------

function sendHome(g, room, ev) {
  for (const L of living(g)) {
    if (L.asleep || L.roused || L.depth !== room.depth || atHome(L)) continue;
    const near = L.room === room.id || DIRS.some((d) => room.nb[d] === L.room);
    if (!near) continue;
    L.staysUntil = g.turn + C().staysHome;
    goHome(g, L, ev);
  }
}
on('animals.crow', (g, room, a, ev) => sendHome(g, room, ev));
const fishPart = (it) => ['heart', 'liver'].includes(it?.key) && it.of === 'greatFish';
on('matter.burnt', (g, { room, thing }, ev) => {
  if (fishPart(thing)) sendHome(g, room, ev);
});
// The great fish's heart or liver burnt on a fire (part 03's record 54, part 06 rule 46): it burns
// away, and an awake lord in the room (or the next) goes home and stays the day. Thrown or laid on
// a burning square of the level you are on.
on('turn.world', (g, ev) => {
  for (const room of g.level?.rooms ?? []) {
    if (!room.fire || !room.loose?.length) continue;
    const { idx } = terrainGrid(room.t);
    const burnt = looseIn(room).filter((it) => fishPart(it) && isBurning(room, idx(it.x, it.y)));
    if (!burnt.length) continue;
    room.loose = room.loose.filter((it) => !burnt.includes(it));
    sendHome(g, room, ev);
  }
});
on('animals.breath', (g, room, a, ev) => sendHome(g, room, ev));
on('animals.scream', (g, room, a, ev) => {
  for (const L of living(g)) {
    if (!L.asleep || L.depth !== room.depth) continue;
    L.regard = Math.max(L.regard, Math.ceil(depthNow(g, L)));
    wake(g, L, ev);
  }
});

// ---- magic (part 02; the wave B merge) ---------------------------------------------------------------

// The eternal moment holds a lord where it stands, helpless (rule 26), a few turns.
on('magic.holdLord', (g, L, turns) => {
  if (!isLord(g, L) || L.dead) return null;
  L.helpless ??= {};
  L.helpless.held = Math.max(L.helpless.held ?? -1, g.turn + turns);
  return true;
});
// The return of the shadow: its force emptied, it goes home (held, it stays, its force gone).
on('magic.sendHome', (g, L, ev) => {
  if (!isLord(g, L) || L.dead) return null;
  L.force = 0;
  goHome(g, L, ev);
  return true;
});
// A slip, or the truth's look felt in its sleep: it wakes roused.
on('magic.rouse', (g, L, ev) => {
  if (isLord(g, L)) rouse(g, L, ev);
});
// The truth of the shadow: its proper name through any feint, its colour, its bane's colour, its
// force in a word (part 02's words). Its feint is seen through from then.
on('magic.readLord', (g, L) => {
  if (!isLord(g, L)) return null;
  const R = row(L);
  L.seenThrough = true;
  const colour = TEXT.magic?.sees?.color ?? {};
  const f = R.force ? L.force / R.force : 0;
  const force = f >= 0.75 ? 'full' : f >= 0.4 ? 'waning' : f > 0 ? 'low' : 'gone';
  return [TEXT.lords.name[L.kind], colour[R.color], colour[R.bane], T().force[force]].filter(Boolean);
});
// The gaze of justice: your blows on it land without fail and a magic weapon's does 1 more
// (strikeLord reads `marked`).
on('magic.markLord', (g, L, turns) => {
  if (!isLord(g, L) || L.dead) return null;
  L.marked = Math.max(L.marked ?? -1, g.turn + turns);
  return true;
});

// ---- the environment: colour and light --------------------------------------------------------------

// Each room of the level you are on is told whose colour it takes (kept on the room, which the sense
// page reads): a lord in it, about to appear in it, or in a room joined to it.
export function project(g) {
  for (const room of g.level?.rooms ?? []) {
    let color = null;
    for (const L of living(g)) {
      const at = L.coming ?? L;
      if (at.depth !== room.depth) continue;
      const near = at.room === room.id || (!L.coming && DIRS.some((d) => room.nb[d] === at.room));
      if (near) color = row(L).color;
      if (at.room === room.id) break;
    }
    (room.sys.lords ??= {}).color = color;
  }
}
projectedBy((room) => room?.sys?.lords?.color ?? null);
on('turn.after', (g) => project(g), { order: 90 });
on('enterLevel', (g) => project(g), { order: 90 });

// A lord's own light: its glow (the Lantern low asleep, its whole room awake), in its colour. The
// Shell gives none.
on('lights', (g, room) => {
  if (!g?.lords || !room) return [];
  const out = [];
  for (const L of g.lords) {
    if (L.dead || L.coming || L.depth !== room.depth || L.room !== room.id) continue;
    const R = row(L);
    const reach = L.asleep ? R.light.asleep : R.light.awake;
    if (!reach) continue;
    const [x, y] = squaresOf(L)[squaresOf(L).length - 1];
    out.push({ x, y, reach, tint: R.color });
  }
  return out;
});

// ---- you, put on its square -------------------------------------------------------------------------

on('placed', (g) => {
  const room = currentRoom(g);
  if (!lordAt(g, room, g.x, g.y)) return;
  const { size, idx } = terrainGrid(room.t);
  let best = null;
  for (let y = 1; y < size - 1; y++) {
    for (let x = 1; x < size - 1; x++) {
      const k = terrainKind(room.t[idx(x, y)]);
      if (!k.walk || k.bump || k.passage || lordAt(g, room, x, y) || blockerAt(g, room, x, y)) continue;
      const d = chebyshev(x, y, g.x, g.y) * 10 + (y >= g.y ? 0 : 1);
      if (!best || d < best.d) best = { x, y, d };
    }
  }
  if (best) [g.x, g.y] = [best.x, best.y];
}, { order: 20 });

// ---- things thrown and shot at a lord (rules 5, 21, 45) ------------------------------------------------

// As an action begins: an aim at a square whose line meets a lord first is the lords' own.
on('beforeAct', (g, a) => {
  if (!g.aiming || g.event || a?.type !== 'travel' || !['throw', 'shoot'].includes(g.aiming.by)) return null;
  const size = terrainGrid(currentRoom(g).t).size;
  const on = (n) => Number.isInteger(n) && n >= 0 && n < size;
  if (!on(a.x) || !on(a.y) || (a.x === g.x && a.y === g.y)) return null;
  const line = throwLine(g, a.x, a.y);
  if (line.animal && isLord(g, line.animal)) g.aiming = { ...g.aiming, by: `lords.${g.aiming.by}`, lord: line.animal.id };
  return null;
}, { id: 'lords.aim' });

// A throw down a hole onto a lord below (opus-levels: level 10's two holes lie over the Lantern and
// over the Guide at home): the lord on the square it comes down on, or on one beside it (the
// Lantern stands a row lower than designed, the Guide beside the landing; NOTES.md, level 11).
on('beforeAct', (g, a) => {
  if (!g.aiming || g.event || a?.type !== 'travel' || g.aiming.by !== 'throw') return null;
  const room = currentRoom(g);
  if (!room.hole?.below || !Number.isInteger(a.x) || !Number.isInteger(a.y)) return null;
  if (!throwLine(g, a.x, a.y).down) return null;
  const L = lordBelow(g, room.hole);
  if (L) g.aiming = { ...g.aiming, by: 'lords.throwDown', lord: L.id };
  return null;
}, { id: 'lords.aimDown' });
function lordBelow(g, hole) {
  const b = holeBelow(g, hole);
  if (!b) return null;
  const { x, y } = hole.below;
  return living(g).find((L) => !L.coming && roomOf(g, L) === b.room && distTo(L, x, y) <= 1) ?? null;
}

// What a thing lands on a lord with: a magic weapon its harm (rule 58); a liquid douses the Lantern,
// and two doses of its bane's colour hold any lord (rule 45); anything else nothing. It is roused.
// From above (`quiet`), nothing is said of it: you find out when you get there.
function struck(g, L, it, n, ev, { quiet = false } = {}) {
  const R = row(L);
  const liquid = it.liquid?.doses > 0 ? it.liquid : null;
  if (liquid) {
    if (L.kind === 'awareLantern') {
      L.helpless.doused = g.turn + C().doused;
      if (!quiet) sayIf(g, T().log.doused(callOf(L)));
    }
    if (liquid.color === R.bane && liquid.doses >= 2) L.helpless.bane = g.turn + C().baneFor;
  }
  rouse(g, L, ev);
  if (n > 0) hurtLord(g, L, n, ev);
}
const lieBeside = (g, L, it) => {
  const room = roomOf(g, L);
  const [x, y] = squaresOf(L)[squaresOf(L).length - 1];
  layDown(room, it, x, y);
};

defineAim('lords.throw', {
  path: (g, x, y) => throwLine(g, x, y).path,
  at: (g, x, y, ev) => {
    const { item, lord } = g.aiming;
    g.aiming = null;
    const it = g.items[item];
    const L = lordById(g, lord);
    if (!it || !L || L.dead) return;
    if (!isSpent(g, g)) exert(g, g, 'throw');
    removeItem(g, it);
    const { inHand, at, lit, ...rest } = it;
    const n = isMagic(it) ? lordHarm(g, it, row(L).color, row(L).resists) : 0;
    const landed = rest.liquid?.doses > 0 ? { ...rest, liquid: null } : rest;
    lieBeside(g, L, landed);
    const [lx, ly] = squaresOf(L)[squaresOf(L).length - 1];
    ev.push({ type: 'attack', by: 'player', x: lx, y: ly, hit: true, dmg: n, thrown: true, lord: L.id });
    say(g, n ? T().log.youHit(callOf(L), n) : T().log.thrown(itemName(it), callOf(L)), 'plain');
    struck(g, L, it, n, ev);
    ev.push({ type: 'throw', x: lx, y: ly });
    endTurn(g, ev);
  },
});
defineAim('lords.throwDown', {
  path: (g, x, y) => throwLine(g, x, y).path,
  at: (g, x, y, ev) => {
    const { item, lord } = g.aiming;
    g.aiming = null;
    const it = g.items[item];
    const L = lordById(g, lord);
    if (!it || !L || L.dead) return;
    if (!isSpent(g, g)) exert(g, g, 'throw');
    removeItem(g, it);
    const { inHand, at, lit, ...rest } = it;
    const n = isMagic(it) ? lordHarm(g, it, row(L).color, row(L).resists) : 0;
    lieBeside(g, L, rest.liquid?.doses > 0 ? { ...rest, liquid: null } : rest);
    say(g, TEXT.items.log.throwsDown(itemName(it)), 'plain');
    struck(g, L, it, n, ev, { quiet: true });
    ev.push({ type: 'throw', x, y });
    endTurn(g, ev);
  },
});

// A shot from a bow or a sling: one arrow or stone, landing as its launcher's row says; the light
// blue bow is a magic weapon, and its shot harms a lord by its colour.
function missileFor(g, w) {
  const kind = itemRow(w.key)?.shot?.missile;
  return g.items.find((it) => it !== w && atOf(it) !== 'pack' && atOf(it) !== 'worn' && (itemRow(it.key)?.missile === kind || (kind === 'stone' && itemRow(it.key)?.stone))) ?? null;
}
defineAim('lords.shoot', {
  path: (g, x, y) => throwLine(g, x, y).path,
  at: (g, x, y, ev) => {
    const { lord } = g.aiming;
    g.aiming = null;
    const L = lordById(g, lord);
    const w = held(g);
    const shot = w && itemRow(w.key)?.shot;
    const m = shot && missileFor(g, w);
    if (!L || L.dead || !m) return;
    if (!isSpent(g, g)) exert(g, g, 'throw');
    let one;
    if (itemRow(m.key).count) {
      m.count = (m.count ?? itemRow(m.key).count) - 1;
      one = { key: m.key, count: 1 };
      if (m.count <= 0) removeItem(g, m);
    } else {
      removeItem(g, m);
      const { inHand, at, lit, ...rest } = m;
      one = rest;
    }
    lieBeside(g, L, one);
    const lands = isHelpless(g, L) || float(rngOf(g, 'lords.shot')) < shot.lands;
    const k = againstLord(w, row(L).color, row(L).resists);
    const n = lands && k ? Math.max(1, Math.floor(Math.max(1, Math.round(strength(g) * shot.per)) * k)) : 0;
    const [lx, ly] = squaresOf(L)[squaresOf(L).length - 1];
    ev.push({ type: 'attack', by: 'player', x: lx, y: ly, hit: lands, dmg: n, shot: true, lord: L.id });
    say(g, !lands ? T().log.youMiss(callOf(L)) : n ? T().log.youHit(callOf(L), n) : T().log.noHarm(callOf(L)), 'plain');
    struck(g, L, one, n, ev);
    endTurn(g, ev);
  },
});

