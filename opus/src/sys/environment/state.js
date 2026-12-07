// The environment system's state and the small helpers its modules share (ARCHITECTURE.md 3).
//
// Per room, as the architecture has it: `room.height` (null: all floor), `room.water`
// ({ level, kind, warmth, running, trend } or null), `room.gas` ({ [gasKey]: puffs }), `room.fire`
// ({ [square]: turns left, -1 lasting }). The rest under `room.sys.environment`: when the water
// left a square (mud), sunk things, rifts and nostrils, springs and drains, cleared or charred
// squares and when they grow back, a sealed room's seal. Per level, `level.sys.environment`: the
// draught. Yours, `g.sys.environment`: wet, on fire, breath held, time on ice or hot ground, where
// you last stood.

import { terrainGrid } from '../../grid.js';
import { KINDS, on } from '../../core/hooks.js';
import { say, canSay } from '../../core/log.js';
import { DIRS, STEP, OPP, currentRoom } from '../../core/world.js';

export const SIZE = 7;
export const idx = (x, y) => y * SIZE + x;
export const xy = (i) => [i % SIZE, Math.floor(i / SIZE)];
export const inside = (x, y) => x > 0 && y > 0 && x < SIZE - 1 && y < SIZE - 1;
export const onGrid = (x, y) => x >= 0 && y >= 0 && x < SIZE && y < SIZE;
export const FOUR = [[0, -1], [1, 0], [0, 1], [-1, 0]];
export const EIGHT = [[0, -1], [1, 0], [0, 1], [-1, 0], [1, -1], [1, 1], [-1, 1], [-1, -1]];
export { DIRS, STEP, OPP };

// Your record: made on first use, so a game saved before this system still plays.
export function you(g) {
  g.sys ??= {};
  return (g.sys.environment ??= { wetUntil: -1, burning: false, breath: 0, onIce: 0, onHot: 0, at: null, crossed: null, turns: 1, told: {} });
}
export const roomEnv = (room) => {
  room.sys ??= {};
  return (room.sys.environment ??= { mudSince: {}, sunk: [], rifts: {}, springs: [], drains: [], regrow: {}, flash: 0 });
};
export const levelEnv = (level) => {
  level.sys ??= {};
  return (level.sys.environment ??= {});
};

// The level a room is on, from the game.
export const levelOf = (g, room) => g.levels?.[room.depth] ?? g.level;

// The band of a depth (frame 5.1): upper 1–3, middle 4–7, deep 8–10, domain 11–12.
export const bandOf = (depth) => (depth <= 3 ? 'upper' : depth <= 7 ? 'middle' : depth <= 10 ? 'deep' : 'domain');

// The room beyond a side of a room, on its level, or null.
export const beyond = (level, room, d) => (room.nb?.[d] == null ? null : level.places[room.nb[d]] ?? null);

// The room joined to `room` through each passage, with the passage and its side: [{ d, pass, other }].
export function joined(level, room) {
  const out = [];
  for (const d of DIRS) {
    const other = beyond(level, room, d);
    if (other && room.pass?.[d]) out.push({ d, pass: room.pass[d], other });
  }
  return out;
}

// A terrain's row, and a flag of it.
export const rowOf = (t) => KINDS.terrain[t] ?? null;
export const envOf = (t) => rowOf(t)?.env ?? {};

// Is square i of the room open ground (you could stand on it, were nothing there)?
export function openGround(room, i) {
  const k = rowOf(room.t[i]);
  return !!k && k.walk && !k.bump && !k.passage;
}

// Is a terrain water of any kind (its row's env.water: { depth, kind })?
export const waterOf = (t) => envOf(t).water ?? null;

// Your square's terrain.
export function hereT(g) {
  const room = currentRoom(g);
  return room.t[idx(g.x, g.y)];
}

// The gap square of a side.
export const gapOf = (d) => terrainGrid(new Array(SIZE * SIZE)).doors[d];
export const arrivalOf = (d) => terrainGrid(new Array(SIZE * SIZE)).arrivals[d];

// The squares of a room's four neighbours and its own, by place: which side of `room` is `other`?
export const sideTo = (room, other) => DIRS.find((d) => room.nb?.[d] === other.id) ?? null;

// A string hash of numbers, for scatter that is the same every time it is asked (no chance drawn).
export function hash(...ns) {
  let h = 2166136261;
  for (const n of ns) {
    h ^= n & 0xffff;
    h = Math.imul(h, 16777619);
    h ^= n >>> 16;
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967296;
}

// A line that comes by itself while the world turns (water coming, a flame going out, the air going):
// said after the turn, once what the action itself says is said, and only if it fits in the action's
// two lines (ARCHITECTURE.md 2.4, 8: turn.after is for what came by itself).
export function later(g, text, kind = 'plain') {
  const Y = you(g);
  Y.later ??= [];
  if (!Y.later.some((l) => l.text === text)) Y.later.push({ text, kind });
}
on('turn.after', (g) => {
  const Y = g.sys?.environment;
  if (!Y?.later?.length) return;
  for (const { text, kind } of Y.later) if (canSay(g, text)) say(g, text, kind);
  Y.later = [];
}, { order: 30 });
