// Light and sight (December 2: "I want you to program in light sources"). What gives light is
// the `lights` hooks' (lanterns, glowing grass, the passages, a lit torch); what blocks it is the
// terrain's and the `opaque` hooks' (core/world.js masks).

import { CONFIG } from '../config.js';
import { terrainGrid } from '../grid.js';
import { frame, light, litFov } from '../fov.js';
import { OCCUPANTS, ask, emit } from './hooks.js';
import { currentRoom, masks, terrainMasks } from './world.js';

// The light sources of a room: [{ x, y, reach, tint? }]. `g` may be null (a test asking about a
// room alone): then only what lights a room by itself.
export function lightSources(room, g = null) {
  return ask('lights', g, room).flat().filter(Boolean);
}

// What is lit in a room, each square: what its sources reach, never behind what blocks light.
export function roomLight(room, extra = [], g = null) {
  const opaque = g ? masks(g, room).opaque : terrainMasks(room.t).opaque;
  return light(opaque, [...extra, ...lightSources(room, g)], terrainGrid(room.t).size);
}

// The colour of the light on each square of a room, where a coloured light reaches: its name,
// or null. For the screen only.
export function roomTint(room, g = null) {
  const tint = new Array(room.t.length).fill(null);
  const opaque = g ? masks(g, room).opaque : terrainMasks(room.t).opaque;
  for (const source of lightSources(room, g).filter((s) => s.tint)) {
    light(opaque, [source]).forEach((lit, i) => {
      if (lit) tint[i] = source.tint;
    });
  }
  return tint;
}

// What you see from where you stand: what is lit and in a straight line, and what is beside you
// in the dark.
export function sightFrom(g, room) {
  const m = masks(g, room);
  return litFov(m.opaque, g.x, g.y, light(m.opaque, lightSources(room, g), terrainGrid(room.t).size), CONFIG.light.near);
}

// Sight now: { room, vis, shown, m }. vis: true sight (what is in it is drawn); shown: sight plus
// the walls round it (each square's state).
export function sight(g) {
  const room = currentRoom(g);
  const m = masks(g, room);
  const vis = sightFrom(g, room);
  const shown = frame(m.solid, vis);
  return { room, vis, shown, m };
}

// Remember what is in sight now. What remembers what it saw (a corpse) is the `saw` hooks'.
export function see(g) {
  const { room, vis, shown } = sight(g);
  for (let i = 0; i < room.t.length; i++) if (shown[i]) room.seen[i] = true;
  emit('saw', g, room, vis);
}

// Is an occupant of the room you are in, in your true sight, one for which test(occ, rec, room)
// holds? (Occupants that list their records: animals, lords.)
export function seenOccupant(g, test) {
  const room = currentRoom(g);
  const vis = sightFrom(g, room);
  const { idx } = terrainGrid(room.t);
  for (const occ of OCCUPANTS) {
    for (const rec of occ.all?.(g, room) ?? []) if (vis[idx(rec.x, rec.y)] && test(occ, rec, room)) return true;
  }
  return false;
}

// Something awake that would come for you, in sight (a calm toad, going about its day, is not).
export const awakeInSight = (g) => seenOccupant(g, (occ, rec, room) => !!occ.hostile?.(g, room, rec));

// Something that stands in the way, in sight (an animal).
export const occupantInView = (g) => seenOccupant(g, (occ) => !!occ.blocks);
