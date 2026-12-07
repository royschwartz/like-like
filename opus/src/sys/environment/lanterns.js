// Lanterns on walls (December 2: "there are also lanterns that are attached to walls"; part 01
// rule 20): lit or cold. A lit one gives light; a cold one is lit from any flame in a turn; a lit
// one is put out by hand, by thick dead air, by a blast, or by water to the roof, and stays as it
// was left. Standing beside one, `light the lantern` (with a flame in your hands) or `put out the
// lantern` is offered.

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { defineAbility, on } from '../../core/hooks.js';
import { say } from '../../core/log.js';
import { endTurn } from '../../core/turn.js';
import { currentRoom } from '../../core/world.js';
import { readout, one } from '../../core/observe.js';
import { held } from '../items/api.js';
import { idx, xy, EIGHT } from './state.js';

// The lantern set in the wall at square i of a room, lit or cold, or null.
export const lanternOn = (room, i) => (room?.lanterns ?? []).find((l) => idx(l.x, l.y) === i) ?? null;
// Is there a lit lantern on the wall at square i? (What a torch is lit at: items' `light`.)
export function lanternAt(room, i) {
  const l = lanternOn(room, i);
  return !!l && l.lit !== false;
}

// Every lantern of a room put out (a blast, thick dead air, water to the roof).
export function putOutLanterns(room) {
  let n = 0;
  for (const l of room.lanterns ?? []) if (l.lit !== false) {
    l.lit = false;
    n++;
  }
  return n;
}

// Holding on it: "lantern", and "cold" when it is out (rule 77: "lantern, cold").
on('readout', (g, room, i) => {
  const l = lanternOn(room, i);
  if (!l) return null;
  const parts = [TEXT.readout.who.lantern];
  if (l.lit === false) parts.push(TEXT.environment.state.cold);
  return one('lantern', readout(l.lit === false ? 'readout.lantern.cold' : 'readout.lantern', parts));
});

// Drawn on its wall; a cold one is drawn dim (art reads `lanternCold`).
on('cell', (g, room, i, cell) => {
  const l = lanternOn(room, i);
  if (!l) return;
  cell.lantern = true;
  if (l.lit === false) cell.lanternCold = true;
});

// A flame in your hands: a lit thing held (the torch; part 07's candle and lantern).
export const flameInHand = (g) => !!held(g)?.lit;

// The first lantern beside you, the eight ways, that you could light or put out now.
function lanternBeside(g) {
  const room = currentRoom(g);
  for (const [dx, dy] of EIGHT) {
    const l = lanternOn(room, idx(g.x + dx, g.y + dy));
    if (!l) continue;
    if (l.lit !== false || flameInHand(g)) return l;
  }
  return null;
}

defineAbility({
  id: 'environment.lantern',
  color: 'light-yellow', // active intelligence, awareness: the lantern's
  order: 55,
  row: false,
  offered: (g) => !!lanternBeside(g),
  label: (g) => (lanternBeside(g)?.lit === false ? TEXT.environment.ability.lightLantern : TEXT.environment.ability.putOut),
  run: (g, ev) => {
    const l = lanternBeside(g);
    if (!l) return;
    l.lit = l.lit === false;
    say(g, l.lit ? TEXT.environment.log.lanternLit : TEXT.environment.log.lanternOut, 'plain');
    endTurn(g, ev);
  },
});

export { CONFIG, xy };
