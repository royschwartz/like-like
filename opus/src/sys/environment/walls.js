// The five makes of wall (part 01 rule 15, 79, 80, table 3.7): the cave wall and the built wall
// (as built), the winding wall (soft: a pickaxe opens it in half the time, springs and rifts open in
// it), the thorny wall (it scratches all along it as thorns do from beside, burns, and grows back),
// and the crystalline wall (hard: nothing breaks it; every sound in its room carries one reach
// further, any light one square further; nothing hangs on it).
//
// They are the core's `wall` terrain, so the levels' rings are walls as the levels test has them;
// what each wall square is made of is read from the room's picture (`W`, `T`, `C`) when the level is
// made and kept in room.sys.environment.walls by square. Drawn: `cell.wall` names the make and
// `cell.wallGlyph` gives his drawing for it (17 thorny, deep green; 37 crystalline, white; 6 winding),
// for art to draw over the built wall; holding on one says its name.

import { TEXT } from '../../text.js';
import { on } from '../../core/hooks.js';
import { roomEnv } from './state.js';
import { plain } from './terrain.js';

const MAKES = { W: 'winding', T: 'thorny', C: 'crystal' };
const GLYPHS = {
  winding: { char: '#', drawing: 6, ink: 'chalk' },
  thorny: { char: '#', drawing: 17, color: 'deep-green' },
  crystal: { char: '#', drawing: 37, color: 'white' },
};
const WORDS = { winding: 'windingWall', thorny: 'thornyWall', crystal: 'crystalWall' };

on('levelBuilt', (g, level) => {
  for (const room of level.rooms) {
    const chars = (room.picture ?? []).flatMap((row) => [...row]);
    const walls = (roomEnv(room).walls = {});
    chars.forEach((c, i) => {
      if (MAKES[c] && room.t[i] === 'wall') walls[i] = MAKES[c];
    });
  }
}, { order: -30 });

// What the wall on square i is made of: 'winding', 'thorny', 'crystal', or null (a plain wall, or no
// wall there).
export const wallOf = (room, i) => (room?.t?.[i] === 'wall' ? room.sys?.environment?.walls?.[i] ?? null : null);
export const hasWallOf = (room, make) => Object.entries(room?.sys?.environment?.walls ?? {}).some(([i, m]) => m === make && room.t[i] === 'wall');
// A wall's make changed: a thorny wall burnt is a charred cave wall, and grows its thorns back.
export function setWall(room, i, make) {
  const walls = (roomEnv(room).walls ??= {});
  if (make) walls[i] = make;
  else delete walls[i];
}

on('readout', (g, room, i) => {
  const make = wallOf(room, i);
  return make ? plain(WORDS[make], [TEXT.environment.wall[WORDS[make]]]) : null;
}, { order: 8 });
on('cell', (g, room, i, cell) => {
  const make = wallOf(room, i);
  if (!make) return;
  cell.wall = make;
  cell.wallGlyph = GLYPHS[make];
});
