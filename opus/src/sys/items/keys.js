// The golden door and its golden key: walking into the door with the key opens it (and that
// takes the turn); without it, nothing but a line.

import { TEXT } from '../../text.js';
import { terrainGrid } from '../../grid.js';
import { defineBump } from '../../core/hooks.js';
import { say } from '../../core/log.js';
import { endTurn } from '../../core/turn.js';
import { setTerrain } from '../../core/world.js';
import { hasItem } from './carry.js';

defineBump('golddoor', (g, room, x, y, ev) => {
  if (!hasItem(g, 'key')) return say(g, TEXT.items.log.golddoorLocked, 'plain');
  setTerrain(room, terrainGrid(room.t).idx(x, y), 'opendoor');
  say(g, TEXT.items.log.golddoorOpens, 'good');
  ev.push({ type: 'unlock', x, y });
  endTurn(g, ev);
});
