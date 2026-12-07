// Shared bits for the tests (not a test file itself). Every room is seven squares across, its
// ring of wall included.

import { CONFIG } from '../src/config.js';
import { makeRng, float, int, pick } from '../src/rng.js';
import { roomGrid } from '../src/grid.js';
import { DIRS, STEP, OPP, arrivalCells, terrainMasks, fxAt, fxOf, backTo } from '../src/core/world.js';
import { currentRoom, toadAt } from '../src/game.js';
import { makeAnimal, animalsIn, animalsOf } from '../src/sys/animals/api.js';
import { KINDS } from '../src/core/hooks.js';

export const S = CONFIG.esotericInteriorSize + 2;
const GRID = roomGrid(S);
export const idx = GRID.idx;
export const DOOR = GRID.doors;
export const ARRIVAL = GRID.arrivals;

// A random action, weighted toward moves and the wide button.
export function randomAction(r) {
  const roll = float(r);
  if (roll < 0.42) return { type: 'move', dir: pick(r, DIRS) };
  // tapping cells: look, travel, and going on with it
  if (roll < 0.44) return { type: 'look', x: int(r, 0, S - 1), y: int(r, 0, S - 1) };
  if (roll < 0.47) return { type: 'travel', x: int(r, 0, S - 1), y: int(r, 0, S - 1) };
  if (roll < 0.495) return { type: 'continue' };
  if (roll < 0.5) return { type: 'stop' };
  if (roll < 0.65) return { type: 'context' };
  if (roll < 0.73) return { type: 'menu', id: pick(r, ['inv', 'act', 'psy', 'sys', 'options']) };
  if (roll < 0.81) return { type: 'choose', index: int(r, 0, 4) };
  if (roll < 0.86) return { type: 'back' };
  if (roll < 0.93) return { type: 'wait' };
  if (roll < 0.96) return { type: 'observe', x: int(r, 0, S - 1), y: int(r, 0, S - 1) };
  if (roll < 0.975) return { type: 'next' };
  if (roll < 0.985) return { type: 'ability', id: pick(r, ['sense', 'wait', 'throw', 'dig', 'inspect', 'push:chest', 'pull:closet']) };
  return pick(r, [
    null,
    {},
    { type: 'move', dir: 'x' },
    { type: 'menu', id: 'nope' },
    { type: 'choose', index: 99 },
    { type: 'choose', index: -1 },
    { type: 'dance' },
    { type: 'observe', x: -1, y: 3 },
    { type: 'observe', x: 2.5, y: 3 },
    { type: 'pick', index: 99 },
    { type: 'use' },
    { type: 'look', x: -1, y: 3 },
    { type: 'travel', x: 3, y: 11 },
    { type: 'travel', x: 2.5, y: 3 },
    { type: 'gained', key: 'key' },
    { type: 'gained', key: 'sword' },
    { type: 'gained', key: 'nope' },
  ]);
}

export function randomActions(seed, n) {
  const r = makeRng(seed);
  return Array.from({ length: n }, () => randomAction(r));
}

// Every square seen as if lit, for a test about something other than light (December 2): you
// make out the whole room, as you did before there was dark.
export function inTheLight(fn) {
  const near = CONFIG.light.near;
  CONFIG.light.near = 99;
  try {
    return fn();
  } finally {
    CONFIG.light.near = near;
  }
}

// The chamber (level 0) as its file makes it: where its things stand. Nothing in it is by chance.
export const TOP_FLOOR = {
  bed: { x: 1, y: 1, wake: { x: 1, y: 2 } },
  chest: { x: 5, y: 1 },
  closet: { x: 3, y: 1 },
  hole: { x: 3, y: 4, out: { x: 2, y: 4 } },
  lanterns: [{ x: 0, y: 3, lit: true }, { x: 6, y: 3, lit: true }],
};

// Put the chest and the closet of a room on these squares, `{ chest: { x, y }, closet: { x, y } }`
// (a test's own placing; in a game they stand where the level file puts them, and move only when
// pushed or pulled): where each stood is its ground again, and each turns its back to a wall.
export function setFurniture(room, places) {
  const moving = Object.keys(places).map((what) => fxOf(room, what)).filter(Boolean);
  for (const fx of moving) {
    const i = fx.y * S + fx.x;
    room.t[i] = fx.under ?? 'floor';
    delete room.fx[i];
  }
  for (const fx of moving) {
    const { x, y } = places[fx.kind];
    const i = y * S + x;
    fx.under = room.t[i];
    room.t[i] = fx.kind;
    Object.assign(fx, { x, y });
    room.fx[i] = fx;
    backTo(room, fx);
  }
}

// A room made dark and shut: floor inside, wall all round (its gaps walled up), no lantern, nothing
// in it. For a test about the dark.
export function darkRoom(g) {
  const room = openRoom(g);
  room.t = room.t.map((c, i) => (i % S === 0 || i < S || i % S === S - 1 || i >= S * (S - 1) ? 'wall' : 'floor'));
  room.nb = { n: null, e: null, s: null, w: null };
  room.lanterns = [];
  room.seen.fill(false);
  return room;
}

// The golden toad's row (KINDS.creatures.goldenToad): its hp, its blow, its day.
export const TOAD = () => KINDS.creatures.goldenToad;

// Put a toad in the current room, wherever a test wants to meet it: one with no day of its own (its
// home has no room), carrying the golden key, the only animal in the room.
export function putToad(g, x, y, asleep = false) {
  const room = currentRoom(g);
  const toad = makeAnimal('goldenToad', room, x, y, { id: 'a99', asleep, carries: [{ key: 'key' }] });
  toad.home = { x, y };
  room.animals = [toad];
  return toad;
}

// The first toad in a room, or on the level you are on, or null.
export const toadIn = (room) => animalsIn(room).find((a) => a.kind === 'goldenToad') ?? null;
export const toadOn = (g) => animalsOf(g.level).find((a) => a.kind === 'goldenToad') ?? null;
// The room an animal is in.
export const roomOfAnimal = (g, a) => (a ? g.level.places[a.room] : null);

// Is the room's toad on a cell it may legally stand on?
export function isLegalToadCell(g, room) {
  const t = toadIn(room);
  if (!['floor', 'grass', 'entrance', 'rope'].includes(room.t[idx(t.x, t.y)])) return false;
  if (arrivalCells(room).some(([x, y]) => x === t.x && y === t.y)) return false;
  return !(room === currentRoom(g) && t.x === g.x && t.y === g.y);
}

// A spot in the current room for which pred(x, y, room) holds.
export function findSpot(g, pred) {
  const room = currentRoom(g);
  for (let y = 1; y < S - 1; y++) {
    for (let x = 1; x < S - 1; x++) if (pred(x, y, room)) return [x, y];
  }
  return null;
}

export const plainFloor = (room, x, y) =>
  x > 0 &&
  y > 0 &&
  x < S - 1 &&
  y < S - 1 &&
  (room.t[idx(x, y)] === 'floor' || room.t[idx(x, y)] === 'grass') &&
  !arrivalCells(room).some(([ax, ay]) => ax === x && ay === y) &&
  !toadAt(room, x, y);

// An open room: floor inside, the ring as it was (gaps kept, and walls where there was void),
// nothing else in it.
export function openRoom(g) {
  const room = currentRoom(g);
  room.t = room.t.map((c, i) => {
    const x = i % S;
    const y = Math.floor(i / S);
    return x === 0 || y === 0 || x === S - 1 || y === S - 1 ? (c === 'void' ? 'wall' : c) : 'floor';
  });
  room.corpses = [];
  room.animals = [];
  room.loose = [];
  room.fx = {};
  room.grassAt = {};
  room.hole = null;
  room.stocks = [];
  return room;
}

// How many lines of the log a status takes: words wrap at spaces, as the page wraps them,
// and a word longer than a line is broken; its words as the screen shows them (a slot's brackets
// gone).
export function logLines(text, width = CONFIG.logWidth) {
  let lines = 1;
  let used = 0;
  for (const word of String(text).replace(/[[\]]/g, '').split(' ')) {
    let w = word.length;
    if (used > 0 && used + 1 + w <= width) {
      used += 1 + w;
      continue;
    }
    if (used > 0) lines++;
    while (w > width) {
      lines++;
      w -= width;
    }
    used = w;
  }
  return lines;
}

// The texts of the lines said since log id `from`.
export const saidSince = (g, from) => g.log.filter((l) => l.id >= from).map((l) => l.text);

// What blocks what in a terrain array (fov.js and path.js take these).
export const masksOf = (t) => terrainMasks(t);

export { STEP, DIRS, OPP, arrivalCells, fxAt, fxOf };

// Level 1 as the system tests were written on, before the level agents filled it (December 7):
// the golden toad alone on its worm ground, and nothing lying in the room you land in. A test of a
// system that uses level 1 as a quiet bed calls it; a test of the level itself does not.
// Its whole is then the toad's alone, so the level is as healthy as it was.
export function bareLevelOne(g) {
  const level = g.levels[1];
  for (const room of level.rooms) room.animals = animalsIn(room).filter((a) => a.kind === 'goldenToad');
  level.places[4].loose = [];
  level.whole = animalsOf(level).reduce((n, a) => n + (CONFIG.animals.points[KINDS.creatures[a.kind].size] ?? 2), 0);
  return g;
}
