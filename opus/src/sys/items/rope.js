// The rope as a thing you carry: its length, and cutting it. A rope can be cut once, with a dagger
// or the sword, into two pieces, each of them a rope (December 3: "you can use the dagger or sword
// to cut off a piece of rope. then you can use it twice"). Only a whole one is cut. The piece goes
// where you can carry it, or at your feet. Tying it at the hole is core/ways.js's.

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { say } from '../../core/log.js';
import { endTurn } from '../../core/turn.js';
import { currentRoom } from '../../core/world.js';
import { canCarry, gain } from './carry.js';
import { layDown } from './ground.js';

// How long a rope is, in yards: a whole one, or a piece cut from it.
export const yardsOf = (it) => it?.yards ?? CONFIG.items.rope.yards;

const BLADES = new Set(['dagger', 'sword']);
export const canCut = (g, it) => it?.key === 'rope' && it.yards == null && g.items.some((b) => BLADES.has(b.key));

export function cutRope(g, i, ev) {
  const rope = g.items[i];
  if (!canCut(g, rope)) return;
  const half = CONFIG.items.rope.yards / 2;
  rope.yards = half;
  g.event = null;
  if (canCarry(g, 'rope')) gain(g, { key: 'rope', yards: half }, TEXT.items.log.cut);
  else {
    layDown(currentRoom(g), { key: 'rope', yards: half }, g.x, g.y);
    say(g, TEXT.items.log.cut, 'plain');
  }
  endTurn(g, ev);
}
