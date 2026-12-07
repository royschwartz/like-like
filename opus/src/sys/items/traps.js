// Hunting traps (part 07 rules 68, 69; join ruling 6): a snare, a jaw trap and a pit dug with a
// shovel hold what steps in until you come to kill it; nothing is taken alive. A trap is set on
// the square you stand on (a snare in 3 turns; a jaw trap in 5 and 1 energy; a pit dug in 20 and 3
// energy, on dirt or sand), and is armed once you step off it. Set, it lies on the ground as "^"
// and is not picked up by stepping on it: "take up the trap" takes it back. Its `hold`: a snare 8
// (small bodies), a pit 12 (anything that walks in, you too), a jaw trap 14 (medium and large
// bodies, and you, with 3 sharp on the leg). The held cannot step (the `blocks` hook); each try a
// body breaks free half the time when its strength equals the hold, 5 in a hundred more or less a
// point between; you pay 2 energy a try ("break free", on the row), an animal tries every 5 turns.
// Each time something breaks free the trap wears a step, and stands sprung until it is set again.
// A magic weapon's power may hold the struck through its next turn the same way (`holdAnimal`).
// What walks into which trap is the creatures' (wave B): any animal on the level you are on that
// stands on an armed trap fit for its size is caught as the animals' turn ends.

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { terrainGrid } from '../../grid.js';
import { float } from '../../rng.js';
import { KINDS, defineAbility, defineAttribute, defineKinds, defineRun, on } from '../../core/hooks.js';
import { rngOf } from '../../core/state.js';
import { say, canSay } from '../../core/log.js';
import { endTurn } from '../../core/turn.js';
import { currentRoom, around } from '../../core/world.js';
import { sightFrom } from '../../core/sight.js';
import { energyOf, harm, spend, strength } from '../body/api.js';
import { animalsIn, nameOf as animalName, catchAnimal, freeCaught } from '../animals/api.js';
import { canCarry, gain, nameOf, removeItem, rowOf } from './carry.js';
import { gone, wearStep } from './condition.js';
import { looseIn } from './ground.js';
import { addItemChoices } from './registry.js';

const T = () => CONFIG.items.traps;
const trapRow = (key) => rowOf(key)?.trap ?? null;

// A pit dug in the ground: never carried, drawn as a set trap.
defineKinds('items', [{ key: 'pit', kind: 'none', generic: true, size: 'extra large', trap: { hold: 12, takes: ['tiny', 'small', 'medium', 'large'], you: true, setTurns: 0, setEnergy: 0 }, glyph: { char: '^', ink: 'steel' } }]);

// The set trap on a square of a room, or null.
export const trapAt = (room, x, y) => looseIn(room).find((it) => it.set && it.x === x && it.y === y) ?? null;

// ---- holding ----------------------------------------------------------------------------------

const S = (g) => (g.sys.items ??= {});
export const youHeld = (g) => S(g).held ?? null;
const heldRec = (a) => a?.sys?.items?.held ?? null;
// Is an animal held now: in a trap, or by a power for its turns?
export function isHeld(g, a) {
  const h = heldRec(a);
  return !!h && (h.until == null || h.until > g.turn);
}
// Hold an animal `turns` turns (a magic weapon's power): it cannot step.
export function holdAnimal(g, a, turns) {
  ((a.sys ??= {}).items ??= {}).held = { until: g.turn + turns + 1 };
}
// Let it go: the hold, its trap's record of it (the trap stays sprung, empty), and the animals' own
// `caught` (the wave B creatures merge).
export function freeAnimal(a, room = null) {
  const h = heldRec(a);
  if (h?.trap && room) {
    const t = trapAt(room, h.x, h.y);
    if (t?.holding === a.id) t.holding = null;
  }
  if (a?.sys?.items) delete a.sys.items.held;
  freeCaught(a);
}
// The held step nowhere.
on('blocks', (g, room, x, y, who) => {
  if (who === g) return !!youHeld(g);
  return !!who && isHeld(g, who);
});

// Does a body of `strength` break free of a hold now? (rule 68)
function breaks(g, str, hold) {
  const p = Math.max(T().least, Math.min(T().most, 0.5 + T().per * (str - hold)));
  return float(rngOf(g, 'items.traps')) < p;
}
// The trap a body was held in breaks free: it wears a step and stands sprung, empty.
function sprungFree(trap) {
  if (!trap) return;
  trap.holding = null;
  if (rowOf(trap.key)?.wears) wearStep(null, trap, 1, true);
}

// ---- setting and taking up -----------------------------------------------------------------------

// A trap you carry, set on the square you stand on (part of its page: "set the trap").
addItemChoices(70, (g, e, it) => {
  const tr = trapRow(it.key);
  if (!tr || gone(it) || trapAt(currentRoom(g), g.x, g.y) || looseIn(currentRoom(g)).some((l) => l.x === g.x && l.y === g.y)) return [];
  return [{ label: TEXT.items.item.setTrap, kind: 'action', run: 'setTrap' }];
});
defineRun('setTrap', (g, e, o, ev) => {
  const it = g.items[e.item];
  const tr = trapRow(it?.key);
  if (!tr) return;
  if (tr.setEnergy && energyOf(g, g) < tr.setEnergy) return say(g, TEXT.items.log.spent, 'plain');
  g.event = null;
  if (tr.setEnergy) spend(g, g, tr.setEnergy, 'trap');
  removeItem(g, it);
  const { at, inHand, lit, ...rest } = it;
  looseIn(currentRoom(g)).push({ ...rest, x: g.x, y: g.y, set: true, armed: false });
  say(g, TEXT.items.log.trapSet, 'plain');
  for (let k = 0; k < tr.setTurns; k++) if (endTurn(g, ev).died) break;
});

// Dig a pit on the dirt or sand you stand on, with a shovel you carry (rule 61).
const DIGGABLE = new Set(['floor', 'sand']);
const shovel = (g) => g.items.find((it) => rowOf(it.key)?.work?.includes('pit') && !gone(it)) ?? null;
const canDigPit = (g) => {
  const room = currentRoom(g);
  const t = room.t[terrainGrid(room.t).idx(g.x, g.y)];
  return !!shovel(g) && DIGGABLE.has(t) && room.style !== 'tiled' && !looseIn(room).some((l) => l.x === g.x && l.y === g.y);
};
defineAbility({
  id: 'digPit',
  color: 'deep-green', // as dig is
  order: 72,
  row: false,
  offered: canDigPit,
  label: () => TEXT.items.ability.digPit,
  run: (g, ev) => {
    if (!canDigPit(g)) return;
    if (energyOf(g, g) < T().pitEnergy) return say(g, TEXT.items.log.spent, 'plain');
    spend(g, g, T().pitEnergy, 'pit');
    looseIn(currentRoom(g)).push({ key: 'pit', x: g.x, y: g.y, set: true, armed: false });
    say(g, TEXT.items.log.pitDug, 'plain');
    for (let k = 0; k < T().pitTurns; k++) if (endTurn(g, ev).died) break;
  },
});

// A set trap on your square or straight beside it, not a pit, holding nothing: taken up.
function trapNear(g) {
  const room = currentRoom(g);
  const spots = [{ x: g.x, y: g.y }, ...around(room, g.x, g.y).filter((c) => c.straight)];
  for (const c of spots) {
    const t = trapAt(room, c.x, c.y);
    if (t && t.key !== 'pit' && !t.holding && canCarry(g, t.key)) return t;
  }
  return null;
}
defineAbility({
  id: 'takeTrap',
  color: 'deep-green',
  order: 73,
  offered: (g) => !!trapNear(g) && !youHeld(g),
  label: () => TEXT.items.ability.takeTrap,
  run: (g, ev) => {
    const t = trapNear(g);
    if (!t) return;
    const room = currentRoom(g);
    room.loose.splice(room.loose.indexOf(t), 1);
    const { x, y, set, armed, sprung, holding, ...rest } = t;
    gain(g, rest, TEXT.items.log.trapTaken(nameOf(rest)));
    endTurn(g, ev);
  },
});

// ---- catching -------------------------------------------------------------------------------------

// Stepping off a trap you set arms it; stepping onto an armed one that takes you holds you (a jaw
// trap bites the leg).
on('stepped', (g, room, x, y, ev) => {
  for (const t of looseIn(room)) if (t.set && !t.armed && !(t.x === x && t.y === y)) t.armed = true;
  const t = trapAt(room, x, y);
  const tr = t && trapRow(t.key);
  if (!t?.armed || t.sprung || !tr?.you) return;
  t.sprung = true;
  t.holding = 'g';
  S(g).held = { room: room.id, x, y, hold: tr.hold };
  say(g, TEXT.items.log.youCaught, 'bad');
  if (tr.harm) harm(g, g, { much: tr.harm, kind: 'sharp', by: 'world' }, ev);
}, { order: 15 });

// You, held: break free (2 energy a try, a turn).
defineAbility({
  id: 'breakFree',
  color: 'red',
  order: 5,
  offered: (g) => !!youHeld(g),
  label: () => TEXT.items.ability.breakFree,
  run: (g, ev) => {
    const h = youHeld(g);
    if (!h) return;
    if (energyOf(g, g) < T().tryEnergy) {
      say(g, TEXT.items.log.spent, 'plain');
      return endTurn(g, ev);
    }
    spend(g, g, T().tryEnergy, 'free');
    if (breaks(g, strength(g), h.hold)) {
      const room = g.level.places[h.room];
      sprungFree(room ? trapAt(room, h.x, h.y) : null);
      S(g).held = null;
      say(g, TEXT.items.log.youFree, 'good');
    } else say(g, TEXT.items.log.strain, 'plain');
    endTurn(g, ev);
  },
});
// Dying, or waking, lets you go.
on('woke', (g) => {
  if (S(g).held) S(g).held = null;
});

// Animals on the level you are on: one on an armed trap that takes its size is caught; one held
// tries to break free every 5 turns.
on('turn.animals', (g, ev) => {
  const here = currentRoom(g);
  for (const room of g.level.rooms) {
    for (const a of animalsIn(room)) {
      if (a.hp <= 0) continue;
      const h = heldRec(a);
      if (h?.trap) {
        if (g.turn % T().animalEvery !== 0) continue;
        const str = a.body?.stats?.strength ?? KINDS.creatures[a.kind]?.stats?.strength ?? 10;
        if (!breaks(g, str, h.hold)) continue;
        sprungFree(trapAt(room, h.x, h.y));
        freeAnimal(a);
        if (room === here && canSay(g, TEXT.items.log.breaksFree)) say(g, TEXT.items.log.breaksFree, 'plain');
        continue;
      }
      const t = trapAt(room, a.x, a.y);
      const tr = t && trapRow(t.key);
      const size = KINDS.creatures[a.kind]?.size ?? 'medium';
      if (!t?.armed || t.sprung || !tr?.takes.includes(size)) continue;
      t.sprung = true;
      t.holding = a.id;
      ((a.sys ??= {}).items ??= {}).held = { trap: true, x: a.x, y: a.y, hold: tr.hold };
      // the creatures' brain knows it is caught: it cries, and does nothing else (wave B merge)
      catchAnimal(g, a, tr.hold, { trap: true });
      const vis = room === here ? sightFrom(g, room) : null;
      const line = TEXT.items.log.caught(animalName(a));
      if (vis?.[terrainGrid(room.t).idx(a.x, a.y)] && canSay(g, line)) say(g, line, 'plain');
    }
  }
}, { order: 50 });

// A held animal's trap lets go when it dies; its record in the trap is cleared.
on('kill', (g, victim) => {
  const room = victim?.room;
  const t = room ? trapAt(room, victim.x, victim.y) : null;
  if (t && t.holding === victim.record?.id) t.holding = null;
});

// "held" on the attributes page while a trap holds you.
defineAttribute({ order: 84, lines: (g) => (youHeld(g) ? [{ text: TEXT.items.state.held }] : []) });
