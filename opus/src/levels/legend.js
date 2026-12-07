// The legend of the level pictures (ARCHITECTURE.md 4.1, as F2 changed it in section 12): the
// characters of spec/opus-levels.md section 0, every one of them, so a level agent copies a room's
// picture from the design as it is drawn there.
//
// A character has a meaning on the ring (x or y is 0 or 6) and inside it, and the loader reads the
// one for where it stands, else the other: `#` is the cave wall on the ring and solid rock inside
// a narrow room; `F` is a wall of fire across a passage on the ring and burning water inside.
//
// Each meaning names the terrain kind it stands for (`t`). A kind no system has defined yet stands
// as its `stand` until one does: plain ground inside, wall on the ring. So a system that builds
// sand defines the terrain kind `sand`, and every `s` in every level is sand from then on, with no
// change here or in any level file. What else a character makes:
//   grass: the kind of grass on that square ('glowing', 'purple', or null for plain)
//   lantern: a lantern set in that wall square, lit
//   passage: a gap at a side's middle, of that passage kind (KINDS.passages; one not defined yet
//     lets everything through, as an open one does); `t` is the gap square's terrain
//   hole: a hole down (one a room): room.hole
//   tiled: the room is built (its floor tile, its walls the top room's)
// Fixtures (bed, chest, closet, the machines) are terrain kinds with `fixture: true`: the loader
// makes their record in room.fx.
//
// A system may add a character with defineLegend (ARCHITECTURE.md 4.1's reserved ranges still
// hold for new ones); none of these may be defined twice.

import { defineLegend } from '../core/hooks.js';

const WALL = { stand: 'wall' };
const GROUND = { stand: 'floor' };
const ring = (spec) => ({ ring: spec });
const inside = (spec) => ({ ground: spec });
const both = (spec) => ({ ring: spec, ground: spec });

// ---- on the ring ---------------------------------------------------------------------------------
defineLegend('#', { ring: { t: 'wall' }, ground: { t: 'wall' } }); // the cave wall; inside, solid rock
defineLegend('H', both({ t: 'wall', tiled: true })); //            a built wall (a tiled room)
defineLegend('W', ring({ t: 'windingWall', ...WALL })); //         the winding wall
defineLegend('T', ring({ t: 'thornyWall', ...WALL })); //          the thorny wall
defineLegend('C', { ring: { t: 'crystalWall', ...WALL }, ground: { t: 'crystalWall', ...WALL } }); // crystalline
defineLegend('L', ring({ t: 'wall', lantern: true })); //          a wall lantern, lit
defineLegend('+', ring({ t: 'door', passage: 'open' })); //        an open passage (through a T wall: thornwall)
defineLegend('n', ring({ t: 'door', passage: 'narrow' }));
defineLegend('b', ring({ t: 'door', passage: 'barred' }));
defineLegend('d', ring({ t: 'door', passage: 'door' }));
defineLegend('D', ring({ t: 'golddoor', passage: 'golden' })); //  the golden door, locked
defineLegend('t', ring({ t: 'door', passage: 'thorns' })); //      choked with thorns
defineLegend('r', ring({ t: 'door', passage: 'rubble' })); //      choked with rubble
defineLegend('f', ring({ t: 'door', passage: 'flooded' }));
defineLegend('x', ring({ t: 'door', passage: 'secret' })); //      a thin wall
defineLegend('F', { ring: { t: 'door', passage: 'fire' }, ground: { t: 'burningWater', ...GROUND } });
defineLegend('G', ring({ t: 'greatDoor', passage: 'great', ...WALL })); // the great door; shut until lords make it
defineLegend('>', ring({ t: 'stairs' })); //                        stairs down
defineLegend('<', ring({ t: 'upstairs' })); //                      stairs up
defineLegend(')', ring({ t: 'nostril', ...WALL })); //             a nostril of the draught
defineLegend('R', ring({ t: 'rift', ...WALL })); //                a breathing rift
defineLegend('S', ring({ t: 'spring', ...WALL })); //              a spring, or the falls' crack

// ---- on the open ground --------------------------------------------------------------------------
defineLegend('.', inside({ t: 'floor' })); //                      dirt
defineLegend('"', inside({ t: 'grass', grass: null })); //         grass
defineLegend('g', inside({ t: 'grass', grass: 'glowing' })); //    glowing grass
defineLegend('p', inside({ t: 'grass', grass: 'purple' })); //     purplish grass (worms under)
defineLegend('_', inside({ t: 'floor', tiled: true })); //         plain tile
const GROUNDS = {
  ':': 'straw', v: 'villi', s: 'sand', a: 'saltCrust', '^': 'thorns', '&': 'brambles', m: 'mud',
  k: 'crackedMud', ',': 'rubble', ';': 'bones', "'": 'ash', e: 'embers', '%': 'shards', i: 'ice',
  '|': 'reeds', y: 'roots', w: 'web', o: 'bareRock', h: 'hotGround', z: 'seedlings', j: 'gardenPlants',
  '-': 'shallowWater', '=': 'deepWater', '~': 'runningWater', u: 'foulWater', q: 'strongWater',
  c: 'hotWater',
};
for (const [char, t] of Object.entries(GROUNDS)) defineLegend(char, inside({ t, ...GROUND }));

// ---- fixtures and ways down, filling a square ----------------------------------------------------
defineLegend('B', inside({ t: 'bed' }));
defineLegend('Q', inside({ t: 'chest' }));
defineLegend('U', inside({ t: 'closet' }));
defineLegend('Z', inside({ t: 'refrigerator', ...GROUND }));
defineLegend('P', inside({ t: 'squeezer', ...GROUND }));
defineLegend('M', inside({ t: 'healingMachine', ...GROUND }));
defineLegend('Y', inside({ t: 'table', ...GROUND }));
defineLegend('$', inside({ t: 'computer', ...GROUND }));
defineLegend('*', inside({ t: 'crystal', ...GROUND }));
defineLegend('O', inside({ t: 'hole', hole: true })); //                 a hole down
defineLegend('0', inside({ t: 'hatch', stand: 'hole', hole: true })); //  a hole with a hatch: a bare hole until the hatch is made
defineLegend('A', inside({ t: 'abyss', ...GROUND }));
defineLegend('/', inside({ t: 'slope', ...GROUND }));
defineLegend('J', inside({ t: 'treeTrunk', ...WALL }));
defineLegend('X', inside({ t: 'hive', ...GROUND }));
defineLegend('I', inside({ t: 'antHeap', ...GROUND }));
for (const spout of ['1', '2', '3']) defineLegend(spout, inside({ t: 'spout', ...GROUND, spout: Number(spout) }));
