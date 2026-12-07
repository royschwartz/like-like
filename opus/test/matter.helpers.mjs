// Shared bits for the matter tests (not a test file itself).

import { newGame, act, view } from '../src/game.js';
import { currentRoom, setTerrain } from '../src/core/world.js';
import { KINDS } from '../src/core/hooks.js';
import { openItem } from '../src/sys/items/api.js';

// A game on level 1, where you land, fed and rested, holding nothing, wearing pants with pockets.
export function start(seed = 1) {
  const g = newGame({ seed });
  g.items.push({ key: 'pants', at: 'worn', inHand: false, pockets: 3 });
  return g;
}
// Keep you fed and awake through long waits.
export function fedWait(g, n = 1) {
  for (let k = 0; k < n; k++) {
    Object.assign(g.body, { belly: 1, vigour: 0 });
    g.wokeAt = g.turn;
    act(g, { type: 'wait' });
  }
}
// Open a thing's page and choose a choice by its label.
export function choose(g, label) {
  const k = view(g).event.options.findIndex((o) => o.label.replace(/^> /, '') === label);
  if (k < 0) throw new Error(`no choice "${label}" in ${view(g).event.options.map((o) => o.label)}`);
  return act(g, { type: 'choose', index: k });
}
export function page(g, it) {
  const ev = [];
  openItem(g, g.items.indexOf(it), ev);
  return view(g).event.options.map((o) => o.label.replace(/^> /, ''));
}
// A fixture of a kind on square (x, y) of the room you are in.
export function fixture(g, kind, x, y, more = {}) {
  const room = currentRoom(g);
  const i = y * 7 + x;
  setTerrain(room, i, kind);
  room.fx[i] = { kind, x, y, under: 'floor', ...structuredClone(KINDS.terrain[kind].fx ?? {}), ...more };
  return room.fx[i];
}
export const abilities = (g) => {
  act(g, { type: 'menu', id: 'act' });
  const ids = view(g).event.options.map((o) => o.label);
  act(g, { type: 'back' });
  return ids;
};
