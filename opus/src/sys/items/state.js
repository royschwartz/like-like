// The items system's own state on the game (ARCHITECTURE.md 3.1): g.sys.items, made when a game
// begins: whether a trap holds you, a rope parting under you, the powers of the magic weapons seen.

import { on } from '../../core/hooks.js';

on('newGame', (g) => {
  g.sys.items = { held: null, parting: null, powers: {} };
}, { order: -90 });
