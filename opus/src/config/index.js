// Every number in the game, gathered (ARCHITECTURE.md 1.1): the engine's in core.js, and each
// system's in its own file, under its name. This file lists every system from the start and is
// not edited after F1: a system adds numbers to its own file only.

import core from './core.js';
import waking from './waking.js';
import items from './items.js';
import body from './body.js';
import environment from './environment.js';
import life from './life.js';
import animals from './animals.js';
import matter from './matter.js';
import lords from './lords.js';
import magic from './magic.js';

export const SYSTEMS = { waking, items, body, environment, life, animals, matter, lords, magic };

export const CONFIG = { ...core, ...SYSTEMS };
