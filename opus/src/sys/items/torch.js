// The torch (November 28; December 2: "yes torch lights", "you can light it on lanterns"). Held
// in your hands and lit at a lantern beside you, it lights round you, and burns down while it is
// lit (December 3: "[half-gone/almost used up]"): `burnt` is the turns it has burned. At the end
// it goes out, and can't be lit again. Claude's rule; the numbers are CONFIG.items.torch.

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { terrainGrid } from '../../grid.js';
import { defineAbility, on } from '../../core/hooks.js';
import { say, canSay } from '../../core/log.js';
import { endTurn } from '../../core/turn.js';
import { currentRoom, around } from '../../core/world.js';
import { lanternAt } from '../environment/api.js';
import { atOf } from './carry.js';
import { gone } from './condition.js';

// The torch in your hands, lit or not, or null.
export const heldTorch = (g) => g.items.find((it) => it.key === 'torch' && atOf(it) === 'hand') ?? null;

// Turns of light left.
const burnLeft = (torch) => CONFIG.items.torch.burns - (torch.burnt ?? 0);

// How far it has burned, in his words, or null while more than half is left.
export function burnWord(torch) {
  const left = burnLeft(torch);
  const { burns, low } = CONFIG.items.torch;
  const B = TEXT.items.burn;
  return left <= 0 ? B.out : left <= Math.round(burns * low) ? B.low : left <= burns / 2 ? B.half : null;
}

// You can light the torch in your hands at a lantern beside you.
function canLightTorch(g) {
  const torch = heldTorch(g);
  if (!torch || torch.lit || burnLeft(torch) <= 0 || gone(torch)) return false;
  const room = currentRoom(g);
  const { idx } = terrainGrid(room.t);
  return around(room, g.x, g.y).some((c) => lanternAt(room, idx(c.x, c.y)));
}

defineAbility({
  id: 'light',
  color: 'light-yellow', // active intelligence, awareness: the lantern's
  order: 50,
  offered: canLightTorch,
  label: () => TEXT.items.ability.light,
  run: (g, ev) => {
    heldTorch(g).lit = true;
    endTurn(g, ev);
  },
});

// Lit in your hands, it lights round you.
on('lights', (g, room) => (g && room === currentRoom(g) && heldTorch(g)?.lit ? [{ x: g.x, y: g.y, reach: CONFIG.light.torch }] : []));

// Each turn it burns.
on('turn.you', (g) => {
  const torch = heldTorch(g);
  if (!torch?.lit) return;
  torch.burnt = (torch.burnt ?? 0) + 1;
  if (burnLeft(torch) > 0) return;
  delete torch.lit;
  if (canSay(g, TEXT.items.log.torchOut)) say(g, TEXT.items.log.torchOut, 'plain');
}, { order: 30 });
