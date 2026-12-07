// What lights a room by itself (December 2: "I want you to program in light sources"): the
// lanterns on its walls ("there are also lanterns that are attached to walls"), its glowing grass
// ("glowing grass is a light source, which doesn't illuminate behind obstacles"), and its
// passageways to the next room ("light also comes out passageways between rooms"), each as far as
// CONFIG.light says.

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { terrainGrid } from '../../grid.js';
import { on } from '../../core/hooks.js';
import { grassOf } from '../../core/world.js';
import { readout, one } from '../../core/observe.js';

// Is there a lantern on the wall at square i?
export function lanternAt(room, i) {
  const { size } = terrainGrid(room.t);
  return (room.lanterns ?? []).some((l) => l.y * size + l.x === i);
}

on('lights', (g, room) => {
  const L = CONFIG.light;
  const sources = (room.lanterns ?? []).filter((l) => l.lit !== false).map(({ x, y }) => ({ x, y, reach: L.lantern }));
  const { size } = terrainGrid(room.t);
  room.t.forEach((c, i) => {
    const reach = c === 'door' || c === 'opendoor' ? L.passage : c === 'grass' && grassOf(room, i) === 'glowing' ? L.grass : 0;
    if (reach) sources.push({ x: i % size, y: Math.floor(i / size), reach });
  });
  return sources;
});

// Holding on it: "lantern".
on('readout', (g, room, i) => (lanternAt(room, i) ? one('lantern', readout('readout.lantern', [TEXT.readout.who.lantern])) : null));

// Drawn on its wall.
on('cell', (g, room, i, cell) => {
  if (lanternAt(room, i)) cell.lantern = true;
});
