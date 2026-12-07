// How far a sound carries (part 01 rule 57, table 3.10; the join's ruling 40): a soft sound
// (loudness 2) is heard in its own room; a loud one (3) in its room and every room joined to it by a
// passage of any kind but a flooded one; a great noise (4) through the whole level. In a room with
// crystalline walls every sound carries one reach further; on villi every sound made is one reach
// less, and a soft one is not heard at all; the falls drown every sound in their own room and the
// rooms beside it. A shut door or a flooded passage carries a sound one reach less. The levels
// above and below are frozen and hear nothing.
//
// `roomsHearing(g, noise)` is what creatures (part 03, wave B) ask: the rooms of the level that hear
// a noise { room, x, y, loud }. The core's `noise` hands every noise to the `heard` hooks.

import { CONFIG } from '../../config.js';
import { KINDS } from '../../core/hooks.js';
import { idx, joined } from './state.js';
import { lets } from './passages.js';
import { hasWallOf } from './walls.js';

const N = () => CONFIG.environment.noise;

// The reach of a noise made in a room: 0 none, 1 its room, 2 the rooms joined to it, 3 the level.
export function reachOf(room, noise) {
  const n = noise.loud ?? 1;
  let reach = n >= N().great ? 3 : n >= N().loud ? 2 : n >= N().soft ? 1 : 0;
  if (hasWallOf(room, 'crystal')) reach += 1;
  if (room && noise.x != null && room.t[idx(noise.x, noise.y)] === 'villi') reach -= 1;
  return Math.max(0, Math.min(3, reach));
}

// Do the falls drown sound in a room (their own, and those beside them)?
export function drowned(level, room) {
  if (KINDS.rooms[room.kind]?.drowns) return true;
  return joined(level, room).some(({ other }) => KINDS.rooms[other.kind]?.drowns);
}

// The rooms of the level you are on that hear a noise: their ids, the noise's own first.
export function roomsHearing(g, noise) {
  const level = g.level;
  const room = level.places[noise.room];
  if (!room) return [];
  const reach = reachOf(room, noise);
  if (reach <= 0) return [];
  if (reach >= 3) return [room.id, ...level.rooms.filter((r) => r !== room).map((r) => r.id)];
  const out = [room.id];
  if (reach >= 2) {
    for (const { pass, other } of joined(level, room)) {
      if (pass.kind === 'flooded' || lets(pass, 'sound') === false) continue;
      if (lets(pass, 'sound') === -1 && reach < 3) continue;
      if (drowned(level, other)) continue;
      out.push(other.id);
    }
  }
  return out;
}
