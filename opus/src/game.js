// The simulation's front (ARCHITECTURE.md 1.2). The screen only calls newGame, act and view; the
// tests import the helpers below. The engine is in core/, the game's systems in sys/, which
// register themselves with the engine when they are imported, here, first.
// The game object is plain data; everything random comes from g.rng or rngOf(g, name).

import './sys/index.js';

export { newGame, restart, rngOf } from './core/state.js';
export { act } from './core/act.js';
export { view } from './core/view.js';
export { currentRoom, mayStand } from './core/world.js';
export { roomLight, roomTint } from './core/sight.js';
export { playerDamage } from './sys/body/api.js';
export { senseColor } from './sys/environment/api.js';
export { nameOf } from './sys/items/api.js';
export { animalAt as toadAt, animalAt, animalsIn } from './sys/animals/api.js';
