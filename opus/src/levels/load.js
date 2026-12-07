// Making the levels from their files (ARCHITECTURE.md 4.1): a picture and placements in, a level
// object out (3.2). Nothing here draws on chance: a level is the same in every game.
//
// A room's picture is read square by square through the legend (legend.js). The loader then joins
// the rooms of a level by their passages (one passage object shared by the two rooms, 2.9), runs the
// placements (each `put` names one placer type, definePlacer), and finishes what follows from the
// rest: which way a chest or closet faces, where you wake by a bed, where you come out beside a
// hole. buildDungeon makes all thirteen and hangs the ropes that come down from a hole above.

import { terrainGrid, roomGrid } from '../grid.js';
import { KINDS, LEGEND, PLACERS } from '../core/hooks.js';
import { DIRS, STEP, OPP, backTo, terrainKind, setTerrain, ringSide } from '../core/world.js';

export { ringSide };
import { definePlacer } from '../core/hooks.js';
import { LEVELS } from './index.js';
import './legend.js';

export const SIZE = 7;
// place = gy * 3 + gx: nw n ne / w c e / sw s se
export const PLACES = ['nw', 'n', 'ne', 'w', 'c', 'e', 'sw', 's', 'se'];
export const placeOf = (name) => (Number.isInteger(name) ? name : PLACES.indexOf(name));

const GRID = roomGrid(SIZE);
const onRing = (x, y) => x === 0 || y === 0 || x === SIZE - 1 || y === SIZE - 1;

// The meaning of a character where it stands: its ring meaning on the ring, else its inside one,
// each falling back on the other.
export function meaningOf(char, ring) {
  const entry = LEGEND[char];
  if (!entry) return null;
  return ring ? entry.ring ?? entry.ground : entry.ground ?? entry.ring;
}

// The terrain a meaning stands as now: its own kind once a system has defined it, else its stand-in.
export const terrainOf = (m) => (KINDS.terrain[m.t] ? m.t : m.stand ?? m.t);

// A fresh fixture record for a terrain kind with `fixture: true`: its template (`fx`) copied.
function fixtureFor(t, x, y) {
  const kind = KINDS.terrain[t];
  return { kind: t, x, y, under: 'floor', ...structuredClone(kind.fx ?? {}) };
}

// One room from its file: { kind, map, style, grass, sense, put, ... }, at place p of level `depth`.
function buildRoom(depth, p, spec) {
  const gx = p % 3;
  const gy = Math.floor(p / 3);
  if (!Array.isArray(spec.map) || spec.map.length !== SIZE || spec.map.some((row) => [...row].length !== SIZE)) {
    throw new Error(`level ${depth} ${PLACES[p]}: the picture is not ${SIZE} rows of ${SIZE}`);
  }
  const chars = spec.map.flatMap((row) => [...row]);
  const meanings = chars.map((c, i) => {
    const m = meaningOf(c, onRing(i % SIZE, Math.floor(i / SIZE)));
    if (!m) throw new Error(`level ${depth} ${PLACES[p]}: "${c}" is not in the legend`);
    return m;
  });
  const t = meanings.map(terrainOf);
  const room = {
    id: p,
    gx,
    gy,
    depth,
    key: depth * 16 + p,
    kind: spec.kind ?? null,
    style: spec.style ?? (meanings.some((m) => m.tiled) ? 'tiled' : null),
    t,
    fx: {},
    nb: { n: null, e: null, s: null, w: null },
    pass: { n: null, e: null, s: null, w: null },
    grass: null,
    grassAt: {},
    lanterns: [],
    hole: null,
    holesAbove: [],
    ropeUp: null,
    loose: [],
    corpses: [],
    animals: [],
    stocks: [],
    seen: new Array(t.length).fill(false),
    memCorpse: new Array(t.length).fill(false),
    sense: spec.sense ? { ...spec.sense } : { id: KINDS.rooms[spec.kind]?.sense ?? null },
    picture: spec.map.slice(),
    rev: 0,
    sys: {},
  };
  if (spec.heights) room.height = spec.heights.flatMap((row) => [...row].map((c) => (c === '_' ? 'low' : c === '^' ? 'high' : 'floor')));
  if (spec.water) room.water = { ...spec.water };
  const kinds = {};
  meanings.forEach((m, i) => {
    const [x, y] = [i % SIZE, Math.floor(i / SIZE)];
    if (t[i] === 'grass') {
      room.grassAt[i] = m.grass ?? null;
      if (m.grass) kinds[m.grass] = (kinds[m.grass] ?? 0) + 1;
    }
    if (m.lantern) room.lanterns.push({ x, y, lit: true });
    if (KINDS.terrain[t[i]]?.fixture) room.fx[i] = fixtureFor(t[i], x, y);
    if (m.hole) {
      if (room.hole) throw new Error(`level ${depth} ${PLACES[p]}: one hole a room`);
      room.hole = { x, y, out: null, rope: null, tiedTo: null, under: null, below: { depth: depth + 1, room: p, x, y } };
    }
  });
  // the room's grass, for what asks of the room as a whole: the kind most of its grass is
  room.grass = spec.grass !== undefined ? spec.grass : Object.entries(kinds).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  // rock inside, beside no open ground, is the rock outside a room: void, as the built shaped rooms
  const isWall = (i) => room.t[i] === 'wall' || room.t[i] === 'void';
  for (let i = 0; i < t.length; i++) {
    if (room.t[i] !== 'wall' || room.lanterns.some((l) => l.y * SIZE + l.x === i)) continue;
    const [x, y] = [i % SIZE, Math.floor(i / SIZE)];
    let open = false;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const [nx, ny] = [x + dx, y + dy];
      if ((dx || dy) && nx >= 0 && ny >= 0 && nx < SIZE && ny < SIZE && !isWall(ny * SIZE + nx)) open = true;
    }
    if (!open) setTerrain(room, i, 'void');
  }
  return { room, meanings, chars };
}

// The passage kind of a gap: its legend's, but an open gap in a thorny wall is a way through thorns.
function passageKind(m, chars, x, y) {
  if (m.passage !== 'open') return m.passage;
  const side = ringSide(x, y);
  const along = side === 'n' || side === 's' ? [[-1, 0], [1, 0]] : [[0, -1], [0, 1]];
  return along.every(([dx, dy]) => chars[(y + dy) * SIZE + x + dx] === 'T') ? 'thornwall' : 'open';
}

// Join the rooms of a level: a gap at a side's middle, with a room beyond whose facing side is a
// gap of the same kind, is one passage shared by the two. A gap with nothing beyond is an error.
function joinRooms(level, built) {
  for (const { room, meanings, chars } of built) {
    for (const d of DIRS) {
      const [x, y] = GRID.doors[d];
      const m = meanings[y * SIZE + x];
      if (!m.passage || room.t[y * SIZE + x] === 'wall') continue; // a gap whose kind is not built yet stands as wall
      const [nx, ny] = [room.gx + STEP[d][0], room.gy + STEP[d][1]];
      const other = nx >= 0 && ny >= 0 && nx < 3 && ny < 3 ? level.places[ny * 3 + nx] : null;
      if (!other) throw new Error(`level ${level.depth} ${PLACES[room.id]}: a passage ${d} to no room`);
      room.nb[d] = other.id;
      if (room.pass[d]) continue;
      const pass = { kind: passageKind(m, chars, x, y), a: room.id, b: other.id, side: d };
      room.pass[d] = pass;
      other.pass[OPP[d]] = pass;
      level.passages.push(pass);
    }
  }
  for (const room of level.rooms) {
    for (const d of DIRS) {
      if (room.nb[d] === null) continue;
      const other = level.places[room.nb[d]];
      if (other.nb[OPP[d]] !== room.id) throw new Error(`level ${level.depth}: the passage ${PLACES[room.id]} ${d} is not drawn on the other side`);
    }
  }
}

// The stairs of a level, from its pictures: [{ place, x, y, side, way }]; `side` is the way from
// the square just inside them into them.
function findStairs(level) {
  for (const room of level.rooms) {
    room.t.forEach((t, i) => {
      if (t !== 'stairs' && t !== 'upstairs') return;
      const [x, y] = [i % SIZE, Math.floor(i / SIZE)];
      level.stairs.push({ place: room.id, x, y, side: ringSide(x, y), way: t === 'stairs' ? 'down' : 'up' });
    });
  }
}

// Where you come out beside a hole, climbing up its rope: the first open square straight beside it,
// west, east, south, north (the chamber's is west of it, as built).
function holeOut(room) {
  const { x, y } = room.hole;
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, 1], [0, -1], [-1, 1], [1, 1], [-1, -1], [1, -1]]) {
    const k = terrainKind(room.t[(y + dy) * SIZE + x + dx]);
    if (k.walk && !k.bump && !k.passage) return { x: x + dx, y: y + dy };
  }
  return { x, y };
}

// Where you wake by a bed: the square below it if you can stand there, else the first straight
// beside it, else any beside it.
function bedWake(room, fx) {
  for (const [dx, dy] of [[0, 1], [1, 0], [-1, 0], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    const [x, y] = [fx.x + dx, fx.y + dy];
    if (x < 1 || y < 1 || x > SIZE - 2 || y > SIZE - 2) continue;
    const k = terrainKind(room.t[y * SIZE + x]);
    if (k.walk && !k.bump && !k.passage) return { x, y };
  }
  return null;
}

// ---- the core placers (4.1): fixtures' state, holes, beds ---------------------------------------

const square = (room, [x, y], what) => {
  const i = y * SIZE + x;
  if (x < 0 || y < 0 || x >= SIZE || y >= SIZE) throw new Error(`level ${room.depth} ${PLACES[room.id]}: ${what} off the room at ${x}, ${y}`);
  return i;
};

// { fx: [x, y], ...state }: state merged into the record of the fixture on that square.
definePlacer('fx', (level, room, put) => {
  const i = square(room, put.fx, 'fx');
  if (!room.fx[i]) throw new Error(`level ${level.depth} ${PLACES[room.id]}: no fixture at ${put.fx}`);
  const { fx, ...state } = put;
  Object.assign(room.fx[i], structuredClone(state));
});

// { hole: [x, y], out: [x, y], rope: { yards, ruin } | { root: true } }: where you come out beside
// the hole, and a rope already hanging down it (tied to nothing you can see; a root cannot be taken).
definePlacer('hole', (level, room, put) => {
  const [x, y] = put.hole;
  square(room, put.hole, 'hole');
  if (!room.hole || room.hole.x !== x || room.hole.y !== y) throw new Error(`level ${level.depth} ${PLACES[room.id]}: no hole at ${put.hole}`);
  if (put.out) room.hole.out = { x: put.out[0], y: put.out[1] };
  if (put.rope) {
    room.hole.rope = 'down';
    room.hole.tiedTo = put.rope.root ? { what: 'root', fixed: true } : { what: null, ...put.rope };
  }
});

// { bed: [x, y], wake: [x, y] }: where you wake beside that bed.
definePlacer('bed', (level, room, put) => {
  const i = square(room, put.bed, 'bed');
  if (room.fx[i]?.kind !== 'bed') throw new Error(`level ${level.depth} ${PLACES[room.id]}: no bed at ${put.bed}`);
  if (put.wake) room.fx[i].wake = { x: put.wake[0], y: put.wake[1] };
});

// The placer type of a `put`: the first of its keys that is one.
export const putType = (put) => Object.keys(put).find((k) => PLACERS[k]) ?? null;

// A level from its file. `ctx`: what building the whole dungeon shares (the next animal's number).
export function buildLevel(file, ctx = { next: 1 }) {
  const level = {
    depth: file.depth,
    tendency: (file.tendency ?? []).slice(),
    places: new Array(9).fill(null),
    rooms: [],
    passages: [],
    stairs: [],
    arrive: null,
    clock: 0,
    whole: 0,
    sys: {},
  };
  const built = [];
  for (const [name, spec] of Object.entries(file.rooms)) {
    const p = placeOf(name);
    if (p < 0) throw new Error(`level ${file.depth}: no place "${name}"`);
    const b = buildRoom(file.depth, p, spec);
    level.places[p] = b.room;
    built.push({ ...b, spec });
  }
  level.rooms = level.places.filter(Boolean);
  joinRooms(level, built);
  findStairs(level);
  for (const { room, spec } of built) {
    for (const put of spec.put ?? []) {
      const type = putType(put);
      if (!type) throw new Error(`level ${file.depth} ${PLACES[room.id]}: a placement of no known type: ${JSON.stringify(put)}`);
      PLACERS[type](level, room, put, ctx);
    }
  }
  for (const room of level.rooms) {
    for (const fx of Object.values(room.fx)) {
      if (fx.kind === 'chest' || fx.kind === 'closet') backTo(room, fx);
      if (fx.kind === 'bed' && !fx.wake) fx.wake = bedWake(room, fx);
    }
    if (room.hole && !room.hole.out) room.hole.out = holeOut(room);
  }
  if (file.arrive) {
    const [x, y] = file.arrive.at;
    level.arrive = { place: placeOf(file.arrive.place), x, y };
  }
  return level;
}

// The rope already hanging down a hole (a `hole` placement's rope): the square under it on the
// level below is the rope, and leads back up beside the hole.
function hangRope(levels, level, room) {
  const below = levels[room.hole.below.depth]?.places[room.id];
  if (!below) return;
  const { x, y } = room.hole.below;
  // the ground under the rope's foot, for when the rope is taken up (core/ways.js)
  room.hole.under = below.t[y * SIZE + x];
  setTerrain(below, y * SIZE + x, 'rope');
  below.ropeUp = { depth: level.depth, room: room.id, x: room.hole.out.x, y: room.hole.out.y };
}

// All thirteen levels, from the files in order: [L0 .. L12].
export function buildDungeon() {
  const ctx = { next: 1 };
  const levels = LEVELS.map((file) => buildLevel(file, ctx));
  for (const level of levels) for (const room of level.rooms) if (room.hole?.rope === 'down') hangRope(levels, level, room);
  return levels;
}

// ---- walking a level, as the player does ---------------------------------------------------------

// Steps from (place, x, y) to every square of every room of a level, walking as you do: a gap
// takes you to the square just inside the next room's. The golden door is walked through as if you
// had its key unless `locked`. Returns { [place]: distances by square, -1 where unreached }.
export function levelDistances(level, from, { locked = false } = {}) {
  const { idx, arrivals, size } = terrainGrid(level.rooms[0].t);
  const dist = {};
  for (const room of level.rooms) dist[room.id] = new Array(size * size).fill(-1);
  const start = placeOf(from.place ?? from.room);
  dist[start][idx(from.x, from.y)] = 0;
  const queue = [[start, from.x, from.y]];
  for (let q = 0; q < queue.length; q++) {
    const [r, x, y] = queue[q];
    const here = dist[r][idx(x, y)];
    const room = level.places[r];
    for (const d of DIRS) {
      let nr = r;
      let nx = x + STEP[d][0];
      let ny = y + STEP[d][1];
      if (nx < 0 || ny < 0 || nx >= size || ny >= size) continue;
      const c = room.t[idx(nx, ny)];
      const k = terrainKind(c);
      const gold = c === 'golddoor' && !locked;
      if ((!k.walk || k.bump) && !gold) continue;
      if (k.passage || gold) {
        if (room.nb[d] === null) continue;
        nr = room.nb[d];
        [nx, ny] = arrivals[OPP[d]];
      }
      if (dist[nr][idx(nx, ny)] >= 0) continue;
      dist[nr][idx(nx, ny)] = here + 1;
      queue.push([nr, nx, ny]);
    }
  }
  return dist;
}

// Can you reach square (x, y) of place p from `from`, walking? (A fixture, a hole or stairs is
// reached when you can stand beside it.)
export function reaches(level, from, p, x, y, opts) {
  const dist = levelDistances(level, from, opts)[placeOf(p)];
  if (!dist) return false;
  const i = y * SIZE + x;
  if (dist[i] >= 0) return true;
  return [[0, -1], [1, 0], [0, 1], [-1, 0]].some(([dx, dy]) => {
    const [nx, ny] = [x + dx, y + dy];
    return nx >= 0 && ny >= 0 && nx < SIZE && ny < SIZE && dist[ny * SIZE + nx] >= 0;
  });
}
