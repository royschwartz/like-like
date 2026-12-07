// The golden door and its golden key: walking into the door with the key opens it (and that
// takes the turn); without it, nothing but a line. The door stands in the passage between two
// rooms (level 1's tower and worm ground), drawn in both: opened, it is a gap in both, and the
// passage between them is open.

import { TEXT } from '../../text.js';
import { terrainGrid } from '../../grid.js';
import { defineBump } from '../../core/hooks.js';
import { say } from '../../core/log.js';
import { endTurn } from '../../core/turn.js';
import { setTerrain, DIRS, OPP, ringSide } from '../../core/world.js';
import { hasItem } from './carry.js';

defineBump('golddoor', (g, room, x, y, ev) => {
  if (!hasItem(g, 'key')) return say(g, TEXT.items.log.golddoorLocked, 'plain');
  const { idx, size, doors } = terrainGrid(room.t);
  setTerrain(room, idx(x, y), 'opendoor');
  // the other side of it, in the room beyond
  const side = ringSide(x, y, size);
  const other = DIRS.includes(side) && room.nb?.[side] != null ? g.level.places[room.nb[side]] : null;
  if (other) {
    const [ox, oy] = doors[OPP[side]];
    if (other.t[idx(ox, oy)] === 'golddoor') setTerrain(other, idx(ox, oy), 'opendoor');
  }
  if (room.pass?.[side]) room.pass[side].kind = 'open';
  say(g, TEXT.items.log.golddoorOpens, 'good');
  ev.push({ type: 'unlock', x, y });
  endTurn(g, ev);
});
