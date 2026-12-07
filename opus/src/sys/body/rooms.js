// Rooms that work on a body (part 08 C2, section 4; the frame: "rooms where you will be hurt";
// Roy, November 27: "i want rooms to have influence on players passing through them"). A room may
// hold auras: effects in the one form (5.4) that work on you while you are in it, placed by a level
// file or by another system:
//
//   { 'body.aura': { line: 'mood', does: 'adds', much: 0.2 } }          the mood stands higher here
//   { 'body.aura': { line: 'perception', does: 'takes', much: 2 } }     a stat lower while here
//   { 'body.aura': { line: 'hp', does: 'takes', much: 1, kind: 'sharp', every: 20 } }   hurt now and then
//   { 'body.aura': { line: 'cold', does: 'adds', long: { dose: 60 } } } cold while here and 60 after
//   { 'body.aura': { sickness: 'cough', hold: 8, every: 10 } }          a sickness caught, against will
//   { 'body.aura': { air: false } }                                     no air: breath, then hp (B9)
//   { 'body.aura': { soak: true } } / { warm: true } / { festers: 0.5, every: 20 }   wet; warm; foul
//
// A level line (a stat, weakness, the top of hp) or the mood with no `every` holds while you are
// in the room, read live; anything else lands each turn you are there, or every `every` turns.
// `place`: an injury's place (a thorn wall scratches an arm or a leg: `low: true`). `animals: true`:
// the animals of the room take it too. The environment's own rooms (water, gas, fire, thorns) call
// the body's api directly (soak, breathless, ignite, harm, catchSickness); this is for a room the
// level designer wants to hurt you in a way of its own. Claude's, provisional.

import { definePlacer, on } from '../../core/hooks.js';
import { currentRoom } from '../../core/world.js';
import { animalsIn } from '../animals/api.js';
import { apply, defineModifier, LINES } from './effects.js';
import { catchSickness } from './sickness.js';
import { soak, warm, breathless } from './skin.js';
import { festerRisk } from './blood.js';

// A room's auras (room.sys.body.auras).
export const aurasOf = (room) => room?.sys?.body?.auras ?? [];

// Give a room an aura (a level file's placement, or another system).
export function addAura(room, aura) {
  room.sys ??= {};
  room.sys.body ??= {};
  (room.sys.body.auras ??= []).push(structuredClone(aura));
}
definePlacer('body.aura', (level, room, put) => addAura(room, put['body.aura']));

// Held while there: a level line, or the mood, with no `every`.
const held = (a) => a.line && a.every == null && (LINES[a.line]?.level || a.line === 'mood');

defineModifier((g, who) => {
  if (!g.level) return [];
  if (who === g) return aurasOf(currentRoom(g)).filter(held);
  if (who?.depth !== g.depth) return [];
  return aurasOf(g.level.places[who.room]).filter((a) => a.animals && held(a));
});

// What lands each turn, or every so many: on you, and on the room's animals where it says.
function land(g, who, a, ev) {
  if (a.sickness) return catchSickness(g, who, a.sickness, { weight: a.hold ?? null }, ev);
  if (a.air === false) return breathless(g, who, ev);
  if (a.soak) return soak(g, who, ev);
  if (a.warm) return warm(g, who);
  if (a.festers) return festerRisk(g, who, a.festers, ev);
  if (a.line) return apply(g, who, { ...a, source: a.source ?? 'aura' }, { ev, by: 'world' });
  return null;
}
on('turn.you', (g, ev, t) => {
  if (!g.body || t.died) return;
  const room = currentRoom(g);
  for (const a of aurasOf(room)) {
    if (held(a)) continue;
    if (a.every != null && g.turn % a.every !== 0) continue;
    land(g, g, a, ev);
    if (a.animals) for (const an of animalsIn(room).slice()) land(g, an, a, ev);
  }
}, { order: 21 });
