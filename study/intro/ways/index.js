// The ways, in the order the study steps through them: the game as it is, then the eight,
// each made by its own agent from a different starting point.
import plain from './plain.js';
import descend from './descend.js';
import lids from './lids.js';
import spell from './spell.js';
import hand from './hand.js';
import beat from './beat.js';
import dust from './dust.js';
import light from './light.js';
import machine from './machine.js';

export const WAYS = [plain, descend, lids, spell, hand, beat, dust, light, machine];
